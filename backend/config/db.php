<?php
require_once __DIR__ . '/env.php';
// En local, l'accès root sans mot de passe n'est permis que depuis localhost.
$host = getenv('CTMOTORS_DB_HOST') ?: 'localhost';
$port = (int)(getenv('CTMOTORS_DB_PORT') ?: 3306);
$db = getenv('CTMOTORS_DB_NAME') ?: 'myct_db';

$userEnv = getenv('CTMOTORS_DB_USER') ?: 'myct_user';
$passEnv = getenv('CTMOTORS_DB_PASSWORD') ?: 'jryjO!zp6EE*ofk%';
$requestHost = trim((string)parse_url('http://' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST), '[]');
$localHostsEnv = getenv('CTMOTORS_LOCAL_HOSTS');
$localHosts = array_map(
    'strtolower',
    array_filter(array_map('trim', explode(
        ',',
        is_string($localHostsEnv) ? $localHostsEnv : 'localhost,127.0.0.1,::1,myctmotors'
    )))
);
$isLocalRequest = in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)
    && in_array(strtolower($requestHost), $localHosts, true);
$isProduction = strtolower((string)(getenv('CTMOTORS_ENV') ?: '')) === 'production';

if ($userEnv === false && $passEnv === false && $isLocalRequest && !$isProduction) {
    $user = 'root';
    $pass = '';
} elseif (is_string($userEnv) && $userEnv !== '' && is_string($passEnv) && $passEnv !== '') {
    if (($isProduction || !$isLocalRequest) && strtolower($userEnv) === 'root') {
        error_log('CT Motors refuse le compte MySQL root hors développement local.');
        http_response_code(500);
        exit('Configuration de base de données invalide.');
    }
    $user = $userEnv;
    $pass = $passEnv;
} else {
    error_log('CT Motors requiert CTMOTORS_DB_USER et CTMOTORS_DB_PASSWORD hors localhost.');
    http_response_code(500);
    exit('Configuration de base de données invalide.');
}

try {
    $pdo = new PDO(
        "mysql:host=$host;port=$port;dbname=$db;charset=utf8mb4",
        $user,
        $pass,
        [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]
    );
} catch (PDOException $e) {
    error_log('Échec de connexion à la base CT Motors : ' . $e->getMessage());
    http_response_code(500);
    exit('Service temporairement indisponible.');
}

// Nombre maximum de catalogues PDF téléchargeables par personne inscrite
const LIMITE_TELECHARGEMENTS = 2;
