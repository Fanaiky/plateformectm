<?php
// Authentification par mot de passe puis code e-mail, et activation des anciens comptes.
require_once __DIR__ . '/config/security.php';
ctmStartSecureSession();
require_once __DIR__ . '/config/client-auth.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function repondreConnexion(bool $success, string $message, int $status = 200, array $extra = []): void {
    http_response_code($status);
    echo json_encode(
        ['success' => $success, 'message' => $message] + $extra,
        JSON_UNESCAPED_UNICODE
    );
    exit;
}

function connecterProspect(PDO $pdo, int $idProsp): void {
    session_regenerate_id(true);
    unset($_SESSION['pending_client_auth_id'], $_SESSION['pending_client_activation_id']);
    $_SESSION['id_prosp'] = $idProsp;

    $statement = $pdo->prepare(
        'SELECT nom_pros, prenom_pros, email, tel, secteur, nb_telechargements
         FROM prospect WHERE id_prosp = ? LIMIT 1'
    );
    $statement->execute([$idProsp]);
    $prospect = $statement->fetch();
    if (!$prospect) {
        unset($_SESSION['id_prosp']);
        repondreConnexion(false, 'Compte introuvable.', 404);
    }

    repondreConnexion(true, 'Connexion réussie.', 200, [
        'restant' => max(0, LIMITE_TELECHARGEMENTS - (int)$prospect['nb_telechargements']),
        'nom' => $prospect['nom_pros'],
        'prenom' => $prospect['prenom_pros'],
        'email' => $prospect['email'],
        'tel' => $prospect['tel'],
        'secteur' => $prospect['secteur'],
    ]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    repondreConnexion(false, 'Méthode non autorisée.', 405);
}
if (!ctmRequestHasSameOrigin()) {
    repondreConnexion(false, 'Origine de la requête non autorisée.', 403);
}

require_once __DIR__ . '/config/db.php';

$emailInput = $_POST['mail'] ?? $_POST['email'] ?? '';
$email = is_string($emailInput) ? trim($emailInput) : '';
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 100) {
    repondreConnexion(false, 'Adresse e-mail invalide.', 422);
}

try {
    $action = $_POST['action'] ?? '';

    if ($action === 'login') {
        $password = $_POST['password'] ?? '';
        if (!is_string($password) || $password === '' || strlen($password) > 72) {
            repondreConnexion(false, 'Adresse e-mail ou mot de passe incorrect.', 401);
        }

        $statement = $pdo->prepare(
            'SELECT id_prosp, email, password_hash FROM prospect WHERE LOWER(email) = LOWER(?) LIMIT 1'
        );
        $statement->execute([$email]);
        $prospect = $statement->fetch();
        if ($prospect && (!is_string($prospect['password_hash']) || $prospect['password_hash'] === '')) {
            repondreConnexion(
                false,
                'Ce compte doit être activé. Utilisez « Première connexion ou mot de passe oublié ? » pour définir votre mot de passe.',
                409
            );
        }
        if (!$prospect || !is_string($prospect['password_hash'])
            || !password_verify($password, $prospect['password_hash'])) {
            repondreConnexion(false, 'Adresse e-mail ou mot de passe incorrect.', 401);
        }

        // Code de vérification e-mail à la connexion : DÉSACTIVÉ, le mot de passe suffit.
        // Pour le réactiver (envoi du code par SMTP), mettre $codeConnexionRequis à true.
        $codeConnexionRequis = false;
        if (!$codeConnexionRequis || ($isLocalRequest && !$isProduction)) {
            connecterProspect($pdo, (int)$prospect['id_prosp']);
        }

        ctmCreateClientAuthCode($pdo, (int)$prospect['id_prosp'], $prospect['email'], 'login');
        unset($_SESSION['pending_client_activation_id']);
        $_SESSION['pending_client_auth_id'] = (int)$prospect['id_prosp'];
        repondreConnexion(true, 'Un code de vérification vous a été envoyé par e-mail.', 200, [
            'code_required' => true,
        ]);
    }

    if ($action === 'send_activation_code') {
        $statement = $pdo->prepare(
            'SELECT id_prosp, email FROM prospect WHERE LOWER(email) = LOWER(?) LIMIT 1'
        );
        $statement->execute([$email]);
        $account = $statement->fetch();
        unset($_SESSION['pending_client_auth_id']);

        if ($account) {
            $idProsp = (int)$account['id_prosp'];
            ctmCreateClientAuthCode($pdo, $idProsp, $account['email'], 'activation');
            $_SESSION['pending_client_activation_id'] = $idProsp;
        } else {
            unset($_SESSION['pending_client_activation_id']);
        }

        repondreConnexion(true, 'Si cette adresse est associée à un compte, un code vient de lui être envoyé.', 200, [
            'code_required' => true,
        ]);
    }

    if ($action === 'resend_code') {
        $idProsp = (int)($_SESSION['pending_client_auth_id']
            ?? $_SESSION['pending_client_activation_id']
            ?? 0);
        $purpose = isset($_SESSION['pending_client_auth_id']) ? 'login' : 'activation';
        if ($idProsp <= 0) {
            repondreConnexion(false, 'Veuillez recommencer la vérification.', 400);
        }
        $statement = $pdo->prepare('SELECT email FROM prospect WHERE id_prosp = ?');
        $statement->execute([$idProsp]);
        $savedEmail = $statement->fetchColumn();
        if (!is_string($savedEmail)) {
            repondreConnexion(false, 'Compte introuvable.', 404);
        }
        ctmCreateClientAuthCode($pdo, $idProsp, $savedEmail, $purpose);
        repondreConnexion(true, 'Un nouveau code vous a été envoyé par e-mail.');
    }

    if ($action === 'verify_code' || $action === 'activate_account') {
        $isActivation = $action === 'activate_account';
        $purpose = $isActivation ? 'activation' : 'login';
        $sessionKey = $isActivation ? 'pending_client_activation_id' : 'pending_client_auth_id';
        $idProsp = (int)($_SESSION[$sessionKey] ?? 0);
        $codeInput = $_POST['code'] ?? '';
        $code = is_string($codeInput) ? trim($codeInput) : '';
        if ($idProsp <= 0 || !preg_match('/^\d{6}$/', $code)) {
            repondreConnexion(false, 'Code invalide ou expiré. Recommencez la vérification.', 422);
        }

        if ($isActivation) {
            $newPassword = $_POST['password'] ?? '';
            if (!is_string($newPassword) || mb_strlen($newPassword) < 10 || strlen($newPassword) > 72) {
                repondreConnexion(false, 'Le mot de passe doit contenir au moins 10 caractères.', 422);
            }
        }

        if (!ctmVerifyClientAuthCode($pdo, $idProsp, $purpose, $code)) {
            repondreConnexion(false, 'Code invalide ou expiré.', 401);
        }

        if ($isActivation) {
            $statement = $pdo->prepare(
                'UPDATE prospect SET password_hash = ? WHERE id_prosp = ?'
            );
            $statement->execute([password_hash($newPassword, PASSWORD_DEFAULT), $idProsp]);
        }

        connecterProspect($pdo, $idProsp);
    }

    repondreConnexion(false, 'Action non reconnue.', 400);
} catch (ClientAuthRateLimitException $e) {
    repondreConnexion(false, $e->getMessage(), 429);
} catch (PDOException $e) {
    error_log('Échec de l’authentification client : ' . $e->getMessage());
    repondreConnexion(false, 'Impossible de vérifier le compte pour le moment.', 500);
} catch (RuntimeException $e) {
    repondreConnexion(false, $e->getMessage(), 503);
}