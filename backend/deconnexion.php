<?php
// Termine la session puis retourne au formulaire.
// (Le compteur de téléchargements est dans la base : se reconnecter avec le même e-mail le retrouve.)
require_once __DIR__ . '/config/security.php';
ctmStartSecureSession();
$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $p = session_get_cookie_params();
    setcookie(session_name(), '', [
        'expires' => time() - 42000,
        'path' => $p['path'],
        'domain' => $p['domain'],
        'secure' => $p['secure'],
        'httponly' => $p['httponly'],
        'samesite' => $p['samesite'] ?? 'Lax',
    ]);
}
session_destroy();
header('Location: ../frontend/formulaire.html');
exit;
