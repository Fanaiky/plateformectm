<?php
// ==========================================
// CHARGEMENT DU FORMULAIRE CT MOTORS
// ==========================================

$page = __DIR__ . '/frontend/formulaire.html';

if (!is_file($page)) {
    http_response_code(500);
    exit('Erreur : formulaire CT MOTORS introuvable.');
}

$html = file_get_contents($page);

if ($html === false) {
    http_response_code(500);
    exit('Impossible de charger le formulaire.');
}

// ==========================================
// CONFIGURATION DES RESSOURCES FRONTEND
// ==========================================

// Supprimer une éventuelle ancienne balise BASE
$html = preg_replace('/<base\b[^>]*>/i', '', $html);

// Utiliser la racine du site pour garder les URL des pages frontend propres.
$base = '<base href="/">';

if (!preg_match('/<head\b[^>]*>/i', $html)) {
    http_response_code(500);
    exit('Erreur : balise HEAD introuvable.');
}

$html = preg_replace('/(<head\b[^>]*>)/i', '${1}' . "\n" . $base, $html, 1);

// ==========================================
// EN-TÊTES HTTP
// ==========================================

header('Content-Type: text/html; charset=UTF-8');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('Pragma: no-cache');

echo $html;