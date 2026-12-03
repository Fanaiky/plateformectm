<?php
// Seul accès aux PDF du dossier pdf/ (protégé par pdf/.htaccess).
//   pdf.php?mode=view&f=nom.pdf      -> affichage dans le lecteur (illimité, connexion requise)
//   pdf.php?mode=download&f=nom.pdf  -> téléchargement, limité à LIMITE_TELECHARGEMENTS par personne
require_once __DIR__ . '/config/security.php';
ctmStartSecureSession();
require_once __DIR__ . '/config/db.php';

$mode = (($_GET['mode'] ?? 'view') === 'download') ? 'download' : 'view';
$json = str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json');

function erreur(string $msg, int $code, bool $json): void {
    http_response_code($code);
    if ($json) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['success' => false, 'message' => $msg], JSON_UNESCAPED_UNICODE);
    } else {
        header('Content-Type: text/html; charset=utf-8');
        echo '<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><title>CT Motors</title></head>'
           . '<body style="font-family:Arial,sans-serif;max-width:480px;margin:80px auto;padding:0 20px;text-align:center">'
           . '<p>' . htmlspecialchars($msg) . '</p><p><a href="../frontend/liste-pole.html">Retour aux catalogues</a></p></body></html>';
    }
    exit;
}

// 1) La personne doit être inscrite (passée par le formulaire)
$idProsp = (int)($_SESSION['id_prosp'] ?? 0);
session_write_close();   // libère la session pour ne pas bloquer les autres requêtes pendant l'envoi du PDF
if ($idProsp === 0) {
    erreur('Veuillez vous connecter pour accéder aux catalogues.', 401, $json);
}

// 2) Le fichier doit exister dans le dossier pdf/ (aucun chemin fourni par l'utilisateur n'est utilisé tel quel)
$nomFichier = basename(str_replace('\\', '/', (string)($_GET['f'] ?? '')));
if (strtolower(pathinfo($nomFichier, PATHINFO_EXTENSION)) !== 'pdf') {
    erreur('Catalogue introuvable.', 404, $json);
}
$dossier = realpath(__DIR__ . '/pdf');
$chemin  = $dossier ? realpath($dossier . DIRECTORY_SEPARATOR . $nomFichier) : false;
if ($chemin === false || dirname($chemin) !== $dossier || !is_file($chemin)) {
    erreur('Catalogue introuvable.', 404, $json);
}

// 3) Téléchargement : incrément atomique, qui ne réussit que si le quota n'est pas atteint
$restant = null;
if ($mode === 'download') {
    try {
        $pdo->beginTransaction();

        $st = $pdo->prepare(
            'UPDATE prospect SET nb_telechargements = nb_telechargements + 1
             WHERE id_prosp = ? AND nb_telechargements < ?'
        );
        $st->execute([$idProsp, LIMITE_TELECHARGEMENTS]);

        if ($st->rowCount() === 0) {
            $pdo->rollBack();
            $st = $pdo->prepare('SELECT COUNT(*) FROM prospect WHERE id_prosp = ?');
            $st->execute([$idProsp]);
            if ((int)$st->fetchColumn() === 0) {
                erreur('Session invalide, veuillez vous reconnecter.', 401, $json);
            }
            erreur(
                'Vous avez atteint la limite de ' . LIMITE_TELECHARGEMENTS
                . ' téléchargements tous catalogues confondus. '
                . 'Vous pouvez toujours consulter les catalogues en ligne.',
                403,
                $json
            );
        }

        $pdo->prepare('INSERT INTO telechargement (id_prosp, catalogue, ip) VALUES (?, ?, ?)')
            ->execute([$idProsp, mb_substr($nomFichier, 0, 100), $_SERVER['REMOTE_ADDR'] ?? null]);

        $st = $pdo->prepare('SELECT nb_telechargements FROM prospect WHERE id_prosp = ?');
        $st->execute([$idProsp]);
        $restant = max(0, LIMITE_TELECHARGEMENTS - (int)$st->fetchColumn());

        $pdo->commit();
    } catch (PDOException $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        erreur('Une erreur est survenue, veuillez réessayer.', 500, $json);
    }
}

// 4) Envoi du PDF
while (ob_get_level() > 0) ob_end_clean();
$taille = filesize($chemin);
$debut = 0;
$longueur = $taille;
$code = 200;

// PDF.js demande des portions du document pour éviter de charger les gros
// catalogues en mémoire. Le mode téléchargement reste un envoi complet.
if ($mode === 'view') {
    header('Accept-Ranges: bytes');
    if (isset($_SERVER['HTTP_RANGE'])
        && preg_match('/^bytes=(\d*)-(\d*)$/', trim($_SERVER['HTTP_RANGE']), $plage)) {
        if ($plage[1] === '' && $plage[2] !== '') {
            $suffixe = (int)$plage[2];
            $debut = max(0, $taille - $suffixe);
        } else {
            $debut = (int)$plage[1];
        }

        $fin = $plage[2] === '' ? $taille - 1 : min((int)$plage[2], $taille - 1);
        if ($debut >= $taille || $debut > $fin) {
            header('Content-Range: bytes */' . $taille);
            http_response_code(416);
            exit;
        }

        $longueur = $fin - $debut + 1;
        $code = 206;
        http_response_code($code);
        header('Content-Range: bytes ' . $debut . '-' . $fin . '/' . $taille);
    }
}

header('Content-Type: application/pdf');
header('Content-Length: ' . $longueur);
header('Content-Disposition: ' . ($mode === 'download' ? 'attachment' : 'inline')
     . "; filename*=UTF-8''" . rawurlencode($nomFichier));
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
if ($restant !== null) header('X-Telechargements-Restants: ' . $restant);
if ($code === 200) {
    readfile($chemin);
} else {
    $fichier = fopen($chemin, 'rb');
    if ($fichier === false || fseek($fichier, $debut) !== 0) {
        if (is_resource($fichier)) fclose($fichier);
        http_response_code(500);
        exit;
    }
    while ($longueur > 0 && !feof($fichier)) {
        $bloc = fread($fichier, min(1024 * 1024, $longueur));
        if ($bloc === false || $bloc === '') break;
        echo $bloc;
        $longueur -= strlen($bloc);
    }
    fclose($fichier);
}
exit;
