<?php
// Enregistre une demande de test drive dans la table `test_drives` (base myctmotors).
// Reçoit du JSON en POST (depuis frontend/test-drive.html) et répond en JSON.
require_once __DIR__ . '/config/security.php';
ctmStartSecureSession();
require_once __DIR__ . '/config/db.php';   // fournit $pdo

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function reponse(int $code, array $data): void {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    reponse(405, ['ok' => false, 'erreur' => 'Méthode non autorisée.']);
}
if (!ctmRequestHasSameOrigin()) {
    reponse(403, ['ok' => false, 'erreur' => 'Origine de la requête non autorisée.']);
}

// ---------- Lecture du JSON ----------
$brut = file_get_contents('php://input');
if (strlen($brut) > 20000) {
    reponse(413, ['ok' => false, 'erreur' => 'Requête trop volumineuse.']);
}
$in = json_decode($brut, true);
if (!is_array($in)) {
    reponse(400, ['ok' => false, 'erreur' => 'Données invalides.']);
}

function texte($valeur, int $max): string {
    $v = is_scalar($valeur) ? trim((string)$valeur) : '';
    return mb_substr($v, 0, $max);
}

$prenom          = texte($in['prenom'] ?? '', 100);
$nom             = texte($in['nom'] ?? '', 100);
$telephone       = texte($in['tel'] ?? '', 30);
$email           = mb_strtolower(texte($in['mail'] ?? '', 150));
$marqueActuelle  = texte($in['marqueActuelle'] ?? '', 100);
$modeleActuel    = texte($in['modeleActuel'] ?? '', 100);
$marqueSouhaitee = texte($in['marqueSouhaitee'] ?? '', 100);
$modeleSouhaite  = texte($in['vehiculeSouhaite'] ?? '', 150);
$date            = texte($in['date'] ?? '', 10);
$creneau         = texte($in['creneau'] ?? '', 20);
$commentaire     = texte($in['commentaire'] ?? '', 2000);

// ---------- Validation côté serveur ----------
$erreurs = [];
if ($prenom === '' || $nom === '') $erreurs[] = 'Nom et prénom requis.';
if (!preg_match('/^[0-9+\s().-]{6,30}$/', $telephone)) $erreurs[] = 'Téléphone invalide.';
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $erreurs[] = 'E-mail invalide.';
if (!in_array($creneau, ['matin', 'apres-midi', 'journee'], true)) $erreurs[] = 'Créneau invalide.';
if (strtoupper($marqueSouhaitee) === 'BOSCH') $erreurs[] = 'Test drive indisponible pour cette marque.';

$tz = new DateTimeZone('Indian/Antananarivo');
$d = DateTime::createFromFormat('!Y-m-d', $date, $tz);
if (!$d || $d->format('Y-m-d') !== $date) {
    $erreurs[] = 'Date invalide.';
} elseif ($d < new DateTime('today', $tz)) {
    $erreurs[] = 'La date ne peut pas être passée.';
}
if ($erreurs) {
    reponse(422, ['ok' => false, 'erreur' => implode(' ', $erreurs)]);
}

// Rattache la demande au prospect connecté (si session ouverte)
$idProsp = isset($_SESSION['id_prosp']) ? (int)$_SESSION['id_prosp'] : null;

// ---------- Enregistrement ----------
try {
    $stmt = $pdo->prepare(
        'INSERT INTO test_drives
           (id_prosp, prenom, nom, telephone, email,
            marque_actuelle, vehicule_actuel,
            marque_souhaitee, vehicule_souhaite,
            date_souhaitee, creneau, commentaire, ip_address)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $idProsp ?: null,
        $prenom, $nom, $telephone, $email,
        $marqueActuelle ?: null, $modeleActuel ?: null,
        $marqueSouhaitee ?: null, $modeleSouhaite ?: null,
        $date, $creneau, $commentaire ?: null,
        $_SERVER['REMOTE_ADDR'] ?? null,
    ]);

    reponse(201, [
        'ok' => true,
        'id' => (int)$pdo->lastInsertId(),
    ]);
} catch (Throwable $e) {
    error_log('[test-drive] ' . $e->getMessage());
    // En développement local uniquement : renvoie la vraie cause pour faciliter le diagnostic
    $detail = (!$isProduction && $isLocalRequest) ? ' [' . $e->getMessage() . ']' : '';
    reponse(500, ['ok' => false, 'erreur' => 'Erreur serveur, veuillez réessayer.' . $detail]);
}
