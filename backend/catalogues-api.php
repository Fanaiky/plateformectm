<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

require_once __DIR__ . '/config/db.php';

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

try {
    $query = $pdo->query(
        'SELECT
            p.id AS pole_id,
            p.nom AS pole_nom,
            p.description AS pole_description,
            c.id AS catalogue_id,
            c.nom AS catalogue_nom,
            c.description AS catalogue_description,
            c.types_json,
            c.logo_path,
            c.logo_dark_path,
            c.image_reference_path,
            c.pdf_path,
            c.ouvrir_sans_pdf
        FROM poles p
        LEFT JOIN catalogues c
            ON c.pole_id = p.id AND c.actif = 1 AND c.ordre > 0
        WHERE p.actif = 1 AND p.ordre > 0
        ORDER BY p.ordre, p.nom, c.ordre, c.nom'
    );

    $poles = [];

    $logoUrl = static function (?string $path): ?string {
        if ($path !== null && str_starts_with($path, 'images/')) {
            return 'assets/' . $path;
        }
        return $path;
    };

    foreach ($query->fetchAll() as $row) {
        $poleId = (int) $row['pole_id'];

        if (!isset($poles[$poleId])) {
            $poles[$poleId] = [
                'id' => $poleId,
                'nom' => $row['pole_nom'],
                'description' => $row['pole_description'],
                'marques' => [],
            ];
        }

        if ($row['catalogue_id'] !== null) {
            $poles[$poleId]['marques'][] = [
                'nom' => $row['catalogue_nom'],
                'description' => $row['catalogue_description'],
                'types' => decoderTypesCatalogue($row['types_json']),
                'logo' => $logoUrl($row['logo_path']),
                'logoDark' => $logoUrl($row['logo_dark_path']),
                'imageReference' => $logoUrl($row['image_reference_path']),
                'pdf' => $row['pdf_path'],
                'ouvrirSansPdf'=>(bool)$row['ouvrir_sans_pdf'],
            ];
        }
    }

    echo json_encode(
        ['poles' => array_values($poles)],
        JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE
    );
} catch (PDOException $error) {
    error_log('Échec de lecture des pôles et catalogues : ' . $error->getMessage());
    http_response_code(500);
    echo json_encode(
        ['error' => 'Impossible de charger les catalogues.'],
        JSON_UNESCAPED_UNICODE
    );
} catch (JsonException | UnexpectedValueException $error) {
    error_log('Types invalides dans la base des catalogues : ' . $error->getMessage());
    http_response_code(500);
    echo json_encode(
        ['error' => 'Impossible de charger les catalogues.'],
        JSON_UNESCAPED_UNICODE
    );
}