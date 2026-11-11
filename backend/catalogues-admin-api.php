<?php
declare(strict_types=1);

require_once __DIR__ . '/config/security.php';
ctmStartSecureSession();
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function repondre(array $donnees, int $statut = 200): void
{
    http_response_code($statut);
    echo json_encode($donnees, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function decoderTypesCatalogue(?string $typesJson): array
{
    if ($typesJson === null) {
        return [];
    }

    $types = json_decode($typesJson, false, 512, JSON_THROW_ON_ERROR);
    if (!is_array($types)) {
        throw new UnexpectedValueException('Les types enregistrés pour un catalogue sont invalides.');
    }

    $normalises = [];
    foreach ($types as $type) {
        if (is_string($type)) {
            $normalises[] = ['nom' => $type, 'description' => '', 'image' => null];
            continue;
        }
        if (!is_object($type)) {
            throw new UnexpectedValueException('Les types enregistrés pour un catalogue sont invalides.');
        }

        $nom = $type->nom ?? null;
        $description = $type->description ?? '';
        $image = $type->image ?? null;
        if (
            !is_string($nom) || !is_string($description)
            || ($image !== null && !is_string($image))
        ) {
            throw new UnexpectedValueException('Les types enregistrés pour un catalogue sont invalides.');
        }
        $normalises[] = ['nom' => $nom, 'description' => $description, 'image' => $image];
    }

    return $normalises;
}

if (($_SESSION['dashboard_admin'] ?? false) !== true) {
    repondre(['error' => 'Authentification administrateur requise.'], 401);
}

require_once __DIR__ . '/config/db.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'POST' && !ctmRequestHasSameOrigin()) {
    repondre(['error' => 'Origine de la requête non autorisée.'], 403);
}

if ($method === 'POST') {
    $contentLength = filter_var($_SERVER['CONTENT_LENGTH'] ?? null, FILTER_VALIDATE_INT);
    $postMaxSize = trim((string)ini_get('post_max_size'));
    $postMaxBytes = (int)$postMaxSize;
    $unite = strtolower(substr($postMaxSize, -1));
    if ($unite === 'k') {
        $postMaxBytes *= 1024;
    } elseif ($unite === 'm') {
        $postMaxBytes *= 1024 * 1024;
    } elseif ($unite === 'g') {
        $postMaxBytes *= 1024 * 1024 * 1024;
    }

    if (
        $contentLength !== false && $contentLength > 0
        && $postMaxBytes > 0 && $contentLength > $postMaxBytes
    ) {
        repondre(
            ['error' => 'Le transfert dépasse la limite PHP du serveur. Réduisez la taille des fichiers ou augmentez post_max_size.'],
            413
        );
    }
}

function televerserFichier(
    string $champ,
    string $dossierRelatif,
    array $typesAutorises,
    int $tailleMax,
    ?string $cheminPublic = null
): ?string
{
    if (!isset($_FILES[$champ]) || $_FILES[$champ]['error'] === UPLOAD_ERR_NO_FILE) {
        return null;
    }

    $fichier = $_FILES[$champ];
    if ($fichier['error'] === UPLOAD_ERR_INI_SIZE || $fichier['size'] > $tailleMax) {
        throw new InvalidArgumentException(
            'Le fichier dépasse la taille maximale autorisée de ' . (int)($tailleMax / 1024 / 1024) . ' Mo.'
        );
    }
    if ($fichier['error'] !== UPLOAD_ERR_OK) {
        throw new InvalidArgumentException('Échec de l’envoi du fichier ou taille maximale dépassée.');
    }

    $tmp = $fichier['tmp_name'];
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $type = $finfo->file($tmp);
    if (!isset($typesAutorises[$type])) {
        throw new InvalidArgumentException('Le type du fichier envoyé n’est pas autorisé.');
    }

    if ($type === 'application/pdf' && file_get_contents($tmp, false, null, 0, 5) !== '%PDF-') {
        throw new InvalidArgumentException('Le fichier envoyé n’est pas un PDF valide.');
    }

    if (str_starts_with($type, 'image/') && @getimagesize($tmp) === false) {
        throw new InvalidArgumentException('Le fichier envoyé n’est pas une image valide.');
    }

    $dossier = __DIR__ . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $dossierRelatif);
    if (!is_dir($dossier) && !mkdir($dossier, 0755, true) && !is_dir($dossier)) {
        throw new RuntimeException('Impossible de créer le dossier de destination.');
    }
    if (!is_writable($dossier)) {
        throw new RuntimeException('Le dossier de destination n’est pas accessible en écriture.');
    }

    $nomOriginal = (string)($fichier['name'] ?? '');
    $nomFichier = basename(str_replace('\\', '/', $nomOriginal));
    $extension = strtolower(pathinfo($nomFichier, PATHINFO_EXTENSION));
    $extensionsAutorisees = [
        'application/pdf' => ['pdf'],
        'image/webp' => ['webp'],
        'image/jpeg' => ['jpg', 'jpeg'],
        'image/png' => ['png'],
    ];

    if (
        $nomFichier === '' || $nomFichier === '.' || $nomFichier === '..'
        || strlen($nomFichier) > 240
        || preg_match('/[\x00-\x1F\x7F<>:"\/\\\\|?*]/', $nomFichier)
        || preg_match('/[ .]$/', $nomFichier)
        || preg_match('/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i', $nomFichier)
        || !in_array($extension, $extensionsAutorisees[$type], true)
    ) {
        throw new InvalidArgumentException('Le nom du fichier est invalide ou son extension ne correspond pas à son format.');
    }

    $cheminFichier = $dossier . DIRECTORY_SEPARATOR . $nomFichier;
    if (file_exists($cheminFichier)) {
        if (hash_file('sha256', $tmp) === hash_file('sha256', $cheminFichier)) {
            return trim($cheminPublic ?? $dossierRelatif, '/') . '/' . $nomFichier;
        }
        throw new InvalidArgumentException(
            'Un fichier portant déjà ce nom existe. Choisissez un nom de fichier unique pour éviter de remplacer un autre catalogue.'
        );
    }

    if (!move_uploaded_file($tmp, $cheminFichier)) {
        throw new RuntimeException('Impossible d’enregistrer le fichier téléversé.');
    }

    return trim($cheminPublic ?? $dossierRelatif, '/') . '/' . $nomFichier;
}

function televerserPdf(): ?string
{
    return televerserFichier(
        'pdf',
        'pdf',
        ['application/pdf' => 'pdf'],
        50 * 1024 * 1024
    );
}

function televerserLogo(string $champ): ?string
{
    return televerserFichier(
        $champ,
        '../frontend/assets/images',
        [
            'image/webp' => 'webp',
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
        ],
        5 * 1024 * 1024,
        'assets/images'
    );
}

function televerserImageReference(): ?string
{
    return televerserFichier(
        'image_reference',
        '../frontend/assets/images',
        [
            'image/webp' => 'webp',
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
        ],
        10 * 1024 * 1024,
        'assets/images'
    );
}

function televerserImageType(string $champ): ?string
{
    return televerserFichier(
        $champ,
        '../frontend/assets/images',
        [
            'image/webp' => 'webp',
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
        ],
        10 * 1024 * 1024,
        'assets/images'
    );
}

function typesDuCatalogue(string $valeur): array
{
    if (strlen($valeur) > 60000) {
        throw new InvalidArgumentException('Les types et modèles dépassent la taille maximale autorisée.');
    }

    if (trim($valeur) === '') {
        return [];
    }

    $types = json_decode($valeur, false, 512, JSON_THROW_ON_ERROR);
    if (!is_array($types) || count($types) > 30) {
        throw new InvalidArgumentException('Une marque ne peut pas avoir plus de 30 types ou modèles.');
    }

    $normalises = [];
    $dejaVus = [];
    foreach ($types as $type) {
        if (!is_object($type)) {
            throw new InvalidArgumentException('Chaque type doit avoir un nom, une description et une image.');
        }
        $nom = $type->nom ?? null;
        $description = $type->description ?? '';
        $image = $type->image ?? null;
        if (
            !is_string($nom) || !is_string($description)
            || ($image !== null && !is_string($image))
        ) {
            throw new InvalidArgumentException('Nom, description ou image d’un type invalide.');
        }
        $nom = trim($nom);
        $description = trim($description);
        if (
            $nom === '' || $description === ''
            || mb_strlen($nom) > 80 || mb_strlen($description) > 1000
        ) {
            throw new InvalidArgumentException('Chaque type doit avoir un nom et une description (1000 caractères maximum).');
        }

        $cle = mb_strtolower($nom);
        if (isset($dejaVus[$cle])) {
            throw new InvalidArgumentException('Chaque type ou modèle doit avoir un nom unique pour cette marque.');
        }
        $dejaVus[$cle] = true;
        $normalises[] = [
            'nom' => $nom,
            'description' => $description,
            'image' => $image,
        ];
    }

    return $normalises;
}

function prochainOrdreLibre(PDO $pdo, string $table, int $ordre, ?int $poleId = null): int
{
    if ($table === 'poles') {
        $stmt = $pdo->prepare('SELECT 1 FROM poles WHERE ordre = ? LIMIT 1');
        while (true) {
            $stmt->execute([$ordre]);
            if (!$stmt->fetchColumn()) {
                return $ordre;
            }
            $ordre++;
        }
    }

    if ($table === 'catalogues' && $poleId !== null) {
        $stmt = $pdo->prepare(
            'SELECT 1 FROM catalogues WHERE pole_id = ? AND ordre = ? LIMIT 1'
        );
        while (true) {
            $stmt->execute([$poleId, $ordre]);
            if (!$stmt->fetchColumn()) {
                return $ordre;
            }
            $ordre++;
        }
    }

    throw new InvalidArgumentException('Groupe d’ordres invalide.');
}

try {
    if ($method === 'GET') {
        $poles = $pdo->query(
            'SELECT id, nom, description, slug, ordre, actif FROM poles ORDER BY ordre, nom'
        )->fetchAll();

        $catalogues = $pdo->query(
            'SELECT id, pole_id, nom, description, logo_path, logo_dark_path,
                    image_reference_path, pdf_path, types_json,
                    ordre, actif, ouvrir_sans_pdf
             FROM catalogues ORDER BY pole_id, ordre, nom'
        )->fetchAll();

        foreach ($catalogues as &$catalogue) {
            $catalogue['types'] = decoderTypesCatalogue($catalogue['types_json']);
            unset($catalogue['types_json']);
        }
        unset($catalogue);

        repondre(['poles' => $poles, 'catalogues' => $catalogues]);
    }

    if ($method !== 'POST') {
        header('Allow: GET, POST');
        repondre(['error' => 'Méthode non autorisée.'], 405);
    }

    $action = (string)($_POST['action'] ?? '');

    if ($action === 'save_pole') {
        $id = (int)($_POST['id'] ?? 0);
        $nom = trim((string)($_POST['nom'] ?? ''));
        $description = trim((string)($_POST['description'] ?? ''));
        $ordre = filter_var($_POST['ordre'] ?? 0, FILTER_VALIDATE_INT);

        if (
            $nom === '' || mb_strlen($nom) > 100 || mb_strlen($description) > 1000
            || $ordre === false || $ordre < 0
        ) {
            repondre(['error' => 'Nom, description ou ordre du pôle invalide.'], 400);
        }
        $description = $description === '' ? null : $description;

        $translittere = iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $nom);
        $slug = strtolower(trim((string)$translittere));
        $slug = trim((string)preg_replace('/[^a-z0-9]+/', '-', $slug), '-');
        if ($slug === '') {
            repondre(['error' => 'Impossible de créer un identifiant à partir du nom.'], 400);
        }

        $stmt = $pdo->prepare('SELECT ordre FROM poles WHERE id = ?');
        $ordreActuel = null;
        if ($id > 0) {
            $stmt->execute([$id]);
            $ordreActuel = $stmt->fetchColumn();
            if ($ordreActuel === false) {
                repondre(['error' => 'Le pôle à modifier n’existe pas.'], 404);
            }
        }

        $pdo->beginTransaction();
        try {
            if ($ordre > 0 && ($ordreActuel === null || (int)$ordreActuel !== $ordre)) {
                $stmt = $pdo->prepare(
                    'SELECT id FROM poles WHERE ordre = ? AND id <> ? ORDER BY id FOR UPDATE'
                );
                $stmt->execute([$ordre, $id]);
                $polesDeplaces = $stmt->fetchAll(PDO::FETCH_COLUMN);
                foreach ($polesDeplaces as $poleDeplace) {
                    $nouvelOrdre = prochainOrdreLibre($pdo, 'poles', $ordre + 1);
                    $stmt = $pdo->prepare(
                        'UPDATE poles SET ordre = ?, actif = 1 WHERE id = ?'
                    );
                    $stmt->execute([$nouvelOrdre, $poleDeplace]);
                }
            }

            if ($id > 0) {
                $stmt = $pdo->prepare(
                    'UPDATE poles
                     SET nom = ?, description = ?, slug = ?, ordre = ?, actif = ?
                     WHERE id = ?'
                );
                $stmt->execute([$nom, $description, $slug, $ordre, $ordre > 0 ? 1 : 0, $id]);
            } else {
                $stmt = $pdo->prepare(
                    'INSERT INTO poles (nom, description, slug, ordre, actif)
                     VALUES (?, ?, ?, ?, ?)'
                );
                $stmt->execute([$nom, $description, $slug, $ordre, $ordre > 0 ? 1 : 0]);
                $id = (int)$pdo->lastInsertId();
            }
            $pdo->commit();
        } catch (Throwable $error) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $error;
        }

        repondre(['success' => true, 'id' => $id]);
    }

    if ($action === 'delete_pole') {
        $id = filter_var($_POST['id'] ?? null, FILTER_VALIDATE_INT);
        if (!$id || $id < 1) {
            repondre(['error' => 'Identifiant de pôle invalide.'], 400);
        }

        $stmt = $pdo->prepare('DELETE FROM poles WHERE id = ?');
        $stmt->execute([$id]);
        repondre(['success' => true]);
    }

    if ($action === 'save_catalogue') {
        $id = (int)($_POST['id'] ?? 0);
        $poleId = filter_var($_POST['pole_id'] ?? null, FILTER_VALIDATE_INT);
        $nom = trim((string)($_POST['nom'] ?? ''));
        $description = trim((string)($_POST['description'] ?? ''));
        $types = typesDuCatalogue((string)($_POST['types'] ?? ''));
        $ordre = filter_var($_POST['ordre'] ?? 0, FILTER_VALIDATE_INT);

        if (
            !$poleId || $poleId < 1 || $nom === '' || mb_strlen($nom) > 150
            || mb_strlen($description) > 1000 || $ordre === false || $ordre < 0
        ) {
            repondre(['error' => 'Pôle, nom, description ou ordre du catalogue invalide.'], 400);
        }
        $description = $description === '' ? null : $description;

        $stmt = $pdo->prepare('SELECT id FROM poles WHERE id = ?');
        $stmt->execute([$poleId]);
        if (!$stmt->fetchColumn()) {
            repondre(['error' => 'Le pôle sélectionné n’existe pas.'], 400);
        }

        $logo = null;
        $logoDark = null;
        $imageReference = null;
        $pdfActuel = null;
        $typesActuels = [];
        if ($id > 0) {
            $stmt = $pdo->prepare(
                'SELECT logo_path, logo_dark_path, image_reference_path, pdf_path,
                        pole_id, ordre, description, types_json
                 FROM catalogues WHERE id = ?'
            );
            $stmt->execute([$id]);
            $catalogueActuel = $stmt->fetch();
            if (!$catalogueActuel) {
                repondre(['error' => 'Le catalogue à modifier n’existe pas.'], 404);
            }
            $logo = $catalogueActuel['logo_path'];
            $logoDark = $catalogueActuel['logo_dark_path'];
            $imageReference = $catalogueActuel['image_reference_path'];
            $pdfActuel = $catalogueActuel['pdf_path'];
            $typesActuels = decoderTypesCatalogue($catalogueActuel['types_json']);
        }

        $imagesTypesActuels = array_filter(array_column($typesActuels, 'image'));
        foreach ($types as $index => &$type) {
            if ($type['image'] !== null && !in_array($type['image'], $imagesTypesActuels, true)) {
                throw new InvalidArgumentException('Une image de type à conserver n’appartient pas à ce catalogue.');
            }
            $type['image'] = televerserImageType('type_image_' . $index) ?? $type['image'];
            if ($type['image'] === null) {
                throw new InvalidArgumentException('Chaque type doit avoir une image. Ajoutez une image ou retirez le modèle.');
            }
        }
        unset($type);
        $typesJson = $types === []
            ? null
            : json_encode($types, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
        if ($typesJson !== null && strlen($typesJson) > 65535) {
            throw new InvalidArgumentException('Les données des modèles dépassent la limite de stockage autorisée.');
        }

        $nouveauLogo = televerserLogo('logo');
        $nouveauLogoDark = televerserLogo('logo_dark');
        $nouvelleImageReference = televerserImageReference();
        $nouveauPdf = televerserPdf();
        $logo = $nouveauLogo ?? $logo;
        $logoDark = $nouveauLogoDark ?? $logoDark;
        $imageReference = $nouvelleImageReference ?? $imageReference;
        $pdf = $nouveauPdf ?? $pdfActuel;

        $ordreActuel = $catalogueActuel['ordre'] ?? null;
        $poleActuel = $catalogueActuel['pole_id'] ?? null;

        $pdo->beginTransaction();
        try {
            if (
                $ordre > 0
                && (
                    $ordreActuel === null
                    || (int)$ordreActuel !== $ordre
                    || (int)$poleActuel !== $poleId
                )
            ) {
                $stmt = $pdo->prepare(
                    'SELECT id FROM catalogues
                     WHERE pole_id = ? AND ordre = ? AND id <> ?
                     ORDER BY id FOR UPDATE'
                );
                $stmt->execute([$poleId, $ordre, $id]);
                $cataloguesDeplaces = $stmt->fetchAll(PDO::FETCH_COLUMN);
                foreach ($cataloguesDeplaces as $catalogueDeplace) {
                    $nouvelOrdre = prochainOrdreLibre($pdo, 'catalogues', $ordre + 1, $poleId);
                    $stmt = $pdo->prepare(
                        'UPDATE catalogues SET ordre = ?, actif = 1 WHERE id = ?'
                    );
                    $stmt->execute([$nouvelOrdre, $catalogueDeplace]);
                }
            }

            if ($id > 0) {
                $stmt = $pdo->prepare(
                    'UPDATE catalogues
                     SET pole_id = ?, nom = ?, description = ?, types_json = ?, logo_path = ?, logo_dark_path = ?,
                         image_reference_path = ?,
                         pdf_path = ?, ordre = ?, actif = ?, ouvrir_sans_pdf = ?
                     WHERE id = ?'
                );
                $stmt->execute([
                    $poleId, $nom, $description, $typesJson, $logo, $logoDark, $imageReference,
                    $pdf, $ordre, $ordre > 0 ? 1 : 0,
                    !empty($_POST['ouvrir_sans_pdf']) ? 1 : 0, $id
                ]);
            } else {
                $stmt = $pdo->prepare(
                    'INSERT INTO catalogues
                        (pole_id, nom, description, types_json, logo_path, logo_dark_path,
                         image_reference_path, pdf_path,
                         ordre, actif, ouvrir_sans_pdf)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
                );
                $stmt->execute([
                    $poleId, $nom, $description, $typesJson, $logo, $logoDark, $imageReference,
                    $pdf, $ordre, $ordre > 0 ? 1 : 0,
                    !empty($_POST['ouvrir_sans_pdf']) ? 1 : 0
                ]);
                $id = (int)$pdo->lastInsertId();
            }
            $pdo->commit();
        } catch (Throwable $error) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $error;
        }

        repondre(['success' => true, 'id' => $id]);
    }

    if ($action === 'delete_catalogue') {
        $id = filter_var($_POST['id'] ?? null, FILTER_VALIDATE_INT);
        if (!$id || $id < 1) {
            repondre(['error' => 'Identifiant de catalogue invalide.'], 400);
        }

        $stmt = $pdo->prepare('DELETE FROM catalogues WHERE id = ?');
        $stmt->execute([$id]);
        repondre(['success' => true]);
    }

    repondre(['error' => 'Action inconnue.'], 400);
} catch (InvalidArgumentException $error) {
    repondre(['error' => $error->getMessage()], 400);
} catch (JsonException $error) {
    repondre(['error' => 'Le format des types et modèles est invalide.'], 400);
} catch (PDOException $error) {
    error_log('Erreur API administration des catalogues : ' . $error->getMessage());

    if ($error->getCode() === '23000') {
        repondre(['error' => 'Ce nom ou cet identifiant existe déjà, ou le pôle contient encore des catalogues.'], 409);
    }

    repondre(['error' => 'Erreur de base de données lors de la gestion des catalogues.'], 500);
} catch (Throwable $error) {
    error_log('Erreur API administration des catalogues : ' . $error->getMessage());
    repondre(['error' => $error->getMessage()], 500);
}