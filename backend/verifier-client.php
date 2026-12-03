<?php
// Authentification client par adresse e-mail et mot de passe.
require_once __DIR__ . '/config/security.php';
ctmStartSecureSession();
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
require_once __DIR__ . '/config/login-rate-limit.php';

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

        $rateLimitKeys = ctmLoginRateLimitKeys($email);
        ctmAssertLoginAllowed($pdo, $rateLimitKeys);

        $statement = $pdo->prepare(
            'SELECT id_prosp, email, password_hash FROM prospect WHERE LOWER(email) = LOWER(?) LIMIT 1'
        );
        $statement->execute([$email]);
        $prospect = $statement->fetch();
        if ($prospect && (!is_string($prospect['password_hash']) || $prospect['password_hash'] === '')) {
            repondreConnexion(
                false,
                'Ce compte ne possède pas encore de mot de passe. Contactez CT Motors pour activer votre accès.',
                409
            );
        }
        if (!$prospect || !is_string($prospect['password_hash'])
            || !password_verify($password, $prospect['password_hash'])) {
            ctmRecordLoginFailure($pdo, $rateLimitKeys);
            repondreConnexion(false, 'Adresse e-mail ou mot de passe incorrect.', 401);
        }

        foreach ($rateLimitKeys as $rateLimitKey) {
            ctmClearLoginFailure($pdo, $rateLimitKey);
        }
        connecterProspect($pdo, (int)$prospect['id_prosp']);
    }

    repondreConnexion(false, 'Action non reconnue.', 400);
} catch (ClientAuthRateLimitException $e) {
    repondreConnexion(false, $e->getMessage(), 429);
} catch (ClientAuthRateLimitConfigurationException $e) {
    error_log('Configuration de limitation de débit invalide.');
    repondreConnexion(false, 'Authentification temporairement indisponible.', 503);
} catch (PDOException $e) {
    error_log('Échec de l’authentification client : ' . $e->getMessage());
    repondreConnexion(false, 'Impossible de vérifier le compte pour le moment.', 500);
}
