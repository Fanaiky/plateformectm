<?php
// Renvoie en JSON l'état de la personne connectée et son quota de téléchargements.
require_once __DIR__ . '/config/security.php';
ctmStartSecureSession();
require_once __DIR__ . '/config/db.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$idProsp = (int)($_SESSION['id_prosp'] ?? 0);
session_write_close();

$utilises = null;
if ($idProsp > 0) {
    $st = $pdo->prepare('SELECT nb_telechargements FROM prospect WHERE id_prosp = ?');
    $st->execute([$idProsp]);
    $v = $st->fetchColumn();
    if ($v !== false) $utilises = (int)$v;
}

if ($utilises === null) {
    http_response_code(401);
    echo json_encode(['success' => false, 'connecte' => false, 'message' => 'Non connecté.'], JSON_UNESCAPED_UNICODE);
    exit;
}

echo json_encode([
    'success'  => true,
    'connecte' => true,
    'limite'   => LIMITE_TELECHARGEMENTS,
    'utilises' => $utilises,
    'restant'  => max(0, LIMITE_TELECHARGEMENTS - $utilises),
]);
