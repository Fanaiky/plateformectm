<?php
// Reçoit le formulaire (formulaire.html) : crée un prospect dans la table `prospect`
// et le mémorise en session pour limiter ses téléchargements de catalogues.
require_once __DIR__ . '/config/security.php';
ctmStartSecureSession();
require_once __DIR__ . '/config/db.php';
header('Cache-Control: no-store');

$estAjax = (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') === 'XMLHttpRequest')
        || str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json');

function reponse(bool $ok, string $msg, bool $estAjax, int $code = 200, array $extra = []): void {
    if ($estAjax) {
        http_response_code($code);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['success' => $ok, 'message' => $msg] + $extra, JSON_UNESCAPED_UNICODE);
    } elseif ($ok) {
        header('Location: ../frontend/liste-pole.html');
    } else {
        http_response_code($code);
        echo '<p>' . htmlspecialchars($msg) . '</p><p><a href="../frontend/formulaire.html">Retour au formulaire</a></p>';
    }
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    reponse(false, 'Méthode non autorisée.', $estAjax, 405);
}
if (!ctmRequestHasSameOrigin()) {
    reponse(false, 'Origine de la requête non autorisée.', $estAjax, 403);
}

// Champs du formulaire -> colonnes de la table prospect
$nomInput = $_POST['nom_pros'] ?? $_POST['nom'] ?? '';
$prenomInput = $_POST['prenom_pros'] ?? $_POST['prenom'] ?? '';
$emailInput = $_POST['email'] ?? $_POST['mail'] ?? '';
$secteurInput = $_POST['secteur'] ?? '';
$telInput = $_POST['tel'] ?? '';
$nom = is_string($nomInput) ? trim($nomInput) : '';
$prenom = is_string($prenomInput) ? trim($prenomInput) : '';
$email = is_string($emailInput) ? mb_strtolower(trim($emailInput)) : '';
$secteur = is_string($secteurInput) ? trim($secteurInput) : '';
$tel = is_string($telInput) ? preg_replace('/[^\d+]/', '', $telInput) : ''; // chiffres et "+" uniquement (varchar(16))
$password = $_POST['password'] ?? '';

if ($nom === '' || mb_strlen($nom) > 100) {
    reponse(false, 'Nom invalide.', $estAjax, 422);
}
if ($prenom === '' || mb_strlen($prenom) > 100) {
    reponse(false, 'Prénom invalide.', $estAjax, 422);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 100) {
    reponse(false, 'Adresse e-mail invalide.', $estAjax, 422);
}
if (mb_strlen($secteur) > 100) {
    reponse(false, "Secteur d'activité trop long.", $estAjax, 422);
}
if ($tel === '' || strlen($tel) > 16) {
    reponse(false, 'Numéro de téléphone invalide.', $estAjax, 422);
}
if (!is_string($password) || mb_strlen($password) < 10 || strlen($password) > 72) {
    reponse(false, 'Le mot de passe doit contenir au moins 10 caractères.', $estAjax, 422);
}
$secteur = ($secteur === '') ? null : $secteur;   // colonne nullable

try {
    try {
        $pdo->prepare(
            'INSERT INTO prospect (
                nom_pros, prenom_pros, email, secteur, tel, password_hash
             ) VALUES (?, ?, ?, ?, ?, ?)'
        )->execute([
            $nom, $prenom, $email, $secteur, $tel,
            password_hash($password, PASSWORD_DEFAULT),
        ]);
        $idProsp = (int)$pdo->lastInsertId();
    } catch (PDOException $e) {
        if ($e->getCode() !== '23000') throw $e;
        $st = $pdo->prepare('SELECT id_prosp FROM prospect WHERE LOWER(email) = LOWER(?) LIMIT 1');
        $st->execute([$email]);
        if ($st->fetchColumn() !== false) {
            reponse(
                false,
                'Cette adresse e-mail est déjà inscrite. Connectez-vous ou activez votre compte.',
                $estAjax,
                409,
                ['existingClient' => true]
            );
        }
        throw $e;
    }

    $st = $pdo->prepare('SELECT nb_telechargements FROM prospect WHERE id_prosp = ?');
    $st->execute([$idProsp]);
    $restant = max(0, LIMITE_TELECHARGEMENTS - (int)$st->fetchColumn());
} catch (PDOException $e) {
    error_log('Échec de l’enregistrement du client : ' . $e->getMessage());
    reponse(false, "Erreur lors de l'enregistrement.", $estAjax, 500);
}

$welcomeEmailSent = false;
try {
    require_once __DIR__ . '/config/mailer.php';
    $fullName = trim($prenom . ' ' . $nom);
    $welcomeEmail = ctmWelcomeEmail($fullName);
    $welcomeEmailSent = ctmSendEmail(
        $email,
        'Bienvenue chez MyCT Motors',
        $welcomeEmail['html'],
        $welcomeEmail['text']
    );
} catch (Throwable $e) {
    error_log('[mail] Welcome email could not be prepared.');
}

// La session mémorise qui est connecté
session_regenerate_id(true);
$_SESSION['id_prosp'] = $idProsp;

reponse(true, 'Enregistré avec succès.', $estAjax, 200, [
    'restant' => $restant,
    'welcomeEmailSent' => $welcomeEmailSent,
]);
