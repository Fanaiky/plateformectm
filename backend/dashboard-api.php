<?php
declare(strict_types=1);

require_once __DIR__ . '/config/security.php';
ctmStartSecureSession();
header('Cache-Control: no-store');

function dashboardResponse(array $payload, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function dashboardPagePath($value): ?string
{
    if (!is_string($value) || strlen($value) > 255 || $value === '' || $value[0] !== '/') {
        return null;
    }
    if (preg_match('/[\x00-\x1F\x7F]/', $value)) {
        return null;
    }
    return $value;
}

function dashboardRequireAdmin(): void
{
    if (($_SESSION['dashboard_admin'] ?? false) !== true) {
        dashboardResponse(['error' => 'Authentification requise.'], 401);
    }
}

function dashboardExcelColumn(int $number): string
{
    $column = '';
    while ($number > 0) {
        $number--;
        $column = chr(65 + ($number % 26)) . $column;
        $number = intdiv($number, 26);
    }
    return $column;
}

function dashboardExcelCell(string $reference, $value, int $style = 0): string
{
    $styleAttribute = $style > 0 ? ' s="' . $style . '"' : '';
    if (is_int($value) || is_float($value)) {
        return '<c r="' . $reference . '"' . $styleAttribute . '><v>' . $value . '</v></c>';
    }
    $text = htmlspecialchars((string)$value, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    return '<c r="' . $reference . '" t="inlineStr"' . $styleAttribute . '><is><t xml:space="preserve">'
        . $text . '</t></is></c>';
}

function dashboardExcelWorksheet(string $title, array $headers, array $data, array $widths, array $numericColumns): string
{
    $lastColumn = dashboardExcelColumn(count($headers));
    $lastRow = count($data) + 3;
    $xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        . '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        . '<dimension ref="A1:' . $lastColumn . $lastRow . '"/>'
        . '<sheetViews><sheetView workbookViewId="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/>'
        . '<selection pane="bottomLeft" activeCell="A4" sqref="A4"/></sheetView></sheetViews>'
        . '<cols>';
    foreach ($widths as $index => $width) {
        $column = $index + 1;
        $xml .= '<col min="' . $column . '" max="' . $column . '" width="' . $width . '" customWidth="1"/>';
    }
    $xml .= '</cols><sheetData><row r="1">'
        . dashboardExcelCell('A1', $title, 1)
        . '</row><row r="2"></row><row r="3">';
    foreach ($headers as $index => $header) {
        $xml .= dashboardExcelCell(dashboardExcelColumn($index + 1) . '3', $header, 2);
    }
    $xml .= '</row>';
    foreach ($data as $rowIndex => $values) {
        $excelRow = $rowIndex + 4;
        $xml .= '<row r="' . $excelRow . '">';
        foreach ($values as $index => $value) {
            $column = $index + 1;
            $style = in_array($column, $numericColumns, true) ? 3 : 0;
            $xml .= dashboardExcelCell(dashboardExcelColumn($column) . $excelRow, $value, $style);
        }
        $xml .= '</row>';
    }
    $xml .= '</sheetData><autoFilter ref="A3:' . $lastColumn . max(3, $lastRow) . '"/>'
        . '<mergeCells count="1"><mergeCell ref="A1:' . $lastColumn . '1"/></mergeCells>'
        . '</worksheet>';
    return $xml;
}

function dashboardExcelStyles(): string
{
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        . '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        . '<fonts count="2"><font><sz val="11"/><name val="Arial"/></font>'
        . '<font><b/><color rgb="FFFFFFFF"/><sz val="16"/><name val="Arial"/></font></fonts>'
        . '<fills count="3"><fill><patternFill patternType="none"/></fill>'
        . '<fill><patternFill patternType="gray125"/></fill>'
        . '<fill><patternFill patternType="solid"><fgColor rgb="FF1F6E43"/><bgColor indexed="64"/></patternFill></fill></fills>'
        . '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>'
        . '<border><left style="thin"><color rgb="FFD9E2DC"/></left><right style="thin"><color rgb="FFD9E2DC"/></right>'
        . '<top style="thin"><color rgb="FFD9E2DC"/></top><bottom style="thin"><color rgb="FFD9E2DC"/></bottom><diagonal/></border></borders>'
        . '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
        . '<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
        . '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf>'
        . '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="center"/></xf>'
        . '<xf numFmtId="3" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1"/>'
        . '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
        . '</styleSheet>';
}

function dashboardFetchActivity(PDO $pdo, bool $recentOnly = false): array
{
    $limit = $recentOnly ? ' LIMIT 500' : '';
    $query = $pdo->query(
        "SELECT e.event_type AS type, e.page,
                CASE WHEN e.event_type = 'catalogue_view' THEN COALESCE(c.nom, e.subject)
                     ELSE e.subject END AS subject,
                e.created_at AS timestamp,
                CONCAT_WS(' ', NULLIF(prospect.nom_pros, ''), NULLIF(prospect.prenom_pros, '')) AS name,
                prospect.email,
                COALESCE(pole_catalogue.nom, pole_event.nom) AS pole, c.nom AS catalogue
         FROM dashboard_event e
         LEFT JOIN prospect ON prospect.id_prosp = e.id_prosp
         LEFT JOIN catalogues c
            ON e.event_type = 'catalogue_view' AND c.nom = e.subject
         LEFT JOIN poles pole_catalogue ON pole_catalogue.id = c.pole_id
         LEFT JOIN poles pole_event
            ON e.event_type = 'pole_view' AND pole_event.nom = e.subject
         UNION ALL
         SELECT 'download' AS type, '/catalogue.html' AS page,
                COALESCE(c.nom, t.catalogue) AS subject, t.date_tel AS timestamp,
                CONCAT_WS(' ', NULLIF(prospect.nom_pros, ''), NULLIF(prospect.prenom_pros, '')) AS name,
                prospect.email, pole.nom AS pole,
                c.nom AS catalogue
         FROM telechargement t
         LEFT JOIN prospect ON prospect.id_prosp = t.id_prosp
         LEFT JOIN catalogues c
            ON SUBSTRING_INDEX(c.pdf_path, '/', -1) = t.catalogue
         LEFT JOIN poles pole ON pole.id = c.pole_id
         ORDER BY timestamp DESC" . $limit
    );
    return $query->fetchAll();
}

$action = (string)($_GET['action'] ?? '');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'POST' && !ctmRequestHasSameOrigin()) {
    dashboardResponse(['error' => 'Origine de la requête non autorisée.'], 403);
}

if ($method === 'POST') {
    $rawBody = file_get_contents('php://input');
    $input = json_decode($rawBody ?: '', true);
    if (!is_array($input)) {
        dashboardResponse(['error' => 'Requête JSON invalide.'], 400);
    }

    if ($action === 'login') {
        require_once __DIR__ . '/config/db.php';
        require_once __DIR__ . '/config/login-rate-limit.php';

        $login = $input['login'] ?? null;
        $password = $input['password'] ?? null;
        if (!is_string($login) || !is_string($password) || $login === '' || $password === '') {
            dashboardResponse(['error' => 'Identifiant ou mot de passe incorrect.'], 401);
        }

        try {
            $rateLimitKeys = ctmLoginRateLimitKeys($login);
            ctmAssertLoginAllowed($pdo, $rateLimitKeys);
        } catch (ClientAuthRateLimitException $error) {
            dashboardResponse(['error' => 'Trop de tentatives. Réessayez dans quelques minutes.'], 429);
        } catch (ClientAuthRateLimitConfigurationException $error) {
            error_log('Configuration de limitation de débit invalide.');
            dashboardResponse(['error' => 'Authentification temporairement indisponible.'], 503);
        } catch (PDOException $error) {
            error_log('Échec du contrôle de limitation de débit administrateur : ' . $error->getMessage());
            dashboardResponse(['error' => 'Authentification temporairement indisponible.'], 503);
        }

        try {
            $stmt = $pdo->prepare('SELECT password FROM admin WHERE login = ? LIMIT 1');
            $stmt->execute([trim($login)]);
            $hash = $stmt->fetchColumn();
        } catch (PDOException $error) {
            error_log('Échec de lecture de la table admin : ' . $error->getMessage());
            dashboardResponse(['error' => 'Impossible de vérifier la connexion. Vérifiez que la table admin existe.'], 500);
        }

        // Hash factice : garde un temps de réponse similaire si l'identifiant n'existe pas
        $dummyHash = '$2y$10$usesomesillystringforeVJqXH0yE3r1rC1Ke0C0pC8kZ5nXxO';
        $valid = password_verify($password, is_string($hash) ? $hash : $dummyHash);
        if (!is_string($hash) || !$valid) {
            try {
                ctmRecordLoginFailure($pdo, $rateLimitKeys);
            } catch (PDOException $error) {
                error_log('Échec de l’enregistrement de la limitation de débit administrateur : ' . $error->getMessage());
                dashboardResponse(['error' => 'Authentification temporairement indisponible.'], 503);
            }
            dashboardResponse(['error' => 'Identifiant ou mot de passe incorrect.'], 401);
        }
        try {
            foreach ($rateLimitKeys as $rateLimitKey) {
                ctmClearLoginFailure($pdo, $rateLimitKey);
            }
        } catch (PDOException $error) {
            error_log('Échec de la remise à zéro de la limitation de débit administrateur : ' . $error->getMessage());
            dashboardResponse(['error' => 'Authentification temporairement indisponible.'], 503);
        }
        session_regenerate_id(true);
        $_SESSION['dashboard_admin'] = true;
        dashboardResponse(['success' => true]);
    }

    if ($action === 'logout') {
        dashboardRequireAdmin();
        unset($_SESSION['dashboard_admin']);
        session_write_close();
        dashboardResponse(['success' => true]);
    }

    require_once __DIR__ . '/config/db.php';
    $idProspect = isset($_SESSION['id_prosp']) ? (int)$_SESSION['id_prosp'] : null;

    if ($action === 'visit') {
        $page = dashboardPagePath($input['page'] ?? null);
        if ($page === null) {
            dashboardResponse(['error' => 'Page invalide.'], 400);
        }

        try {
            $pdo->beginTransaction();
            $stat = $pdo->prepare(
                'INSERT INTO dashboard_page_stat (page, visits) VALUES (?, 1)
                 ON DUPLICATE KEY UPDATE visits = visits + 1'
            );
            $stat->execute([$page]);
            $event = $pdo->prepare(
                'INSERT INTO dashboard_event (id_prosp, event_type, page) VALUES (?, ?, ?)'
            );
            $event->execute([$idProspect, 'page_view', $page]);
            $pdo->commit();
        } catch (PDOException $error) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            error_log('Échec de l’enregistrement d’une visite dashboard : ' . $error->getMessage());
            dashboardResponse(['error' => 'Impossible d’enregistrer la visite.'], 500);
        }
        dashboardResponse(['success' => true], 201);
    }

    if ($action === 'time') {
        $page = dashboardPagePath($input['page'] ?? null);
        $seconds = filter_var($input['timeSpent'] ?? null, FILTER_VALIDATE_INT);
        if ($page === null || $seconds === false || $seconds < 1 || $seconds > 86400) {
            dashboardResponse(['error' => 'Durée ou page invalide.'], 400);
        }
        try {
            $stat = $pdo->prepare(
                'INSERT INTO dashboard_page_stat (page, total_time_seconds) VALUES (?, ?)
                 ON DUPLICATE KEY UPDATE total_time_seconds = total_time_seconds + VALUES(total_time_seconds)'
            );
            $stat->execute([$page, $seconds]);
        } catch (PDOException $error) {
            error_log('Échec de l’enregistrement du temps dashboard : ' . $error->getMessage());
            dashboardResponse(['error' => 'Impossible d’enregistrer la durée.'], 500);
        }
        dashboardResponse(['success' => true], 201);
    }

    if ($action === 'event') {
        $type = $input['type'] ?? null;
        $subject = $input['subject'] ?? '';
        $page = dashboardPagePath($input['page'] ?? null);
        $allowedTypes = ['pole_view', 'catalogue_view', 'connection'];
        if (!is_string($type) || !in_array($type, $allowedTypes, true)
            || $page === null || !is_string($subject) || mb_strlen($subject) > 200) {
            dashboardResponse(['error' => 'Événement invalide.'], 400);
        }
        try {
            $event = $pdo->prepare(
                'INSERT INTO dashboard_event (id_prosp, event_type, page, subject) VALUES (?, ?, ?, ?)'
            );
            $event->execute([$idProspect, $type, $page, $subject !== '' ? $subject : null]);
        } catch (PDOException $error) {
            error_log('Échec de l’enregistrement d’un événement dashboard : ' . $error->getMessage());
            dashboardResponse(['error' => 'Impossible d’enregistrer l’événement.'], 500);
        }
        dashboardResponse(['success' => true], 201);
    }

    dashboardResponse(['error' => 'Action inconnue.'], 404);
}

if ($method !== 'GET') {
    header('Allow: GET, POST');
    dashboardResponse(['error' => 'Méthode non autorisée.'], 405);
}

dashboardRequireAdmin();
require_once __DIR__ . '/config/db.php';

if ($action === 'prospects') {
    try {
        $prospects = $pdo->query(
            'SELECT id_prosp, nom_pros, prenom_pros, email, secteur, tel, nb_telechargements
             FROM prospect
             ORDER BY id_prosp DESC'
        )->fetchAll();

        dashboardResponse(['prospects' => $prospects]);
    } catch (PDOException $error) {
        error_log('Échec de lecture des prospects : ' . $error->getMessage());
        dashboardResponse(['error' => 'Impossible de charger la liste des prospects.'], 500);
    }
}

if ($action === 'xlsx') {
    try {
        $pages = $pdo->query(
            'SELECT page, visits, total_time_seconds FROM dashboard_page_stat ORDER BY visits DESC, page ASC'
        )->fetchAll();
        $events = dashboardFetchActivity($pdo);
    } catch (PDOException $error) {
        error_log('Échec de génération du fichier Excel dashboard : ' . $error->getMessage());
        http_response_code(500);
        exit('Impossible de générer le fichier Excel.');
    }

    $pageRows = [];
    foreach ($pages as $row) {
        $visits = (int)$row['visits'];
        $total = (int)$row['total_time_seconds'];
        $pageRows[] = [$row['page'], $visits, $total, $visits > 0 ? (int)round($total / $visits) : 0];
    }
    $eventRows = [];
    foreach ($events as $event) {
        $eventRows[] = [
            $event['timestamp'],
            $event['type'],
            $event['page'],
            $event['catalogue'] ?? $event['subject'] ?? '',
            $event['pole'] ?? '',
            $event['name'] ?? '',
            $event['email'] ?? '',
        ];
    }

    $temporaryFile = tempnam(sys_get_temp_dir(), 'ctmotors-export-');
    if ($temporaryFile === false) {
        error_log('Impossible de créer un fichier temporaire pour l’export Excel.');
        http_response_code(500);
        exit('Impossible de générer le fichier Excel.');
    }
    $archive = new ZipArchive();
    if ($archive->open($temporaryFile, ZipArchive::OVERWRITE) !== true) {
        unlink($temporaryFile);
        error_log('Impossible d’ouvrir le fichier temporaire de l’export Excel.');
        http_response_code(500);
        exit('Impossible de générer le fichier Excel.');
    }
    $workbookFiles = [
        '[Content_Types].xml' => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            . '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            . '<Default Extension="xml" ContentType="application/xml"/>'
            . '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
            . '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
            . '<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
            . '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
            . '</Types>',
        '_rels/.rels' => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            . '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
            . '</Relationships>',
        'xl/workbook.xml' => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            . '<sheets><sheet name="Statistiques" sheetId="1" r:id="rId1"/>'
            . '<sheet name="Journal d’activité" sheetId="2" r:id="rId2"/></sheets></workbook>',
        'xl/_rels/workbook.xml.rels' => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            . '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
            . '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>'
            . '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
            . '</Relationships>',
        'xl/styles.xml' => dashboardExcelStyles(),
        'xl/worksheets/sheet1.xml' => dashboardExcelWorksheet(
            'Statistiques par page',
            ['Page', 'Nombre de visites', 'Temps total (secondes)', 'Temps moyen / visite (secondes)'],
            $pageRows,
            [34, 22, 27, 34],
            [2, 3, 4]
        ),
        'xl/worksheets/sheet2.xml' => dashboardExcelWorksheet(
            'Journal d’activité',
            ['Date', 'Événement', 'Page', 'Catalogue', 'Pôle', 'Nom', 'E-mail'],
            $eventRows,
            [22, 22, 30, 34, 24, 26, 34],
            []
        ),
    ];
    foreach ($workbookFiles as $path => $contents) {
        if (!$archive->addFromString($path, $contents)) {
            $archive->close();
            unlink($temporaryFile);
            error_log('Impossible d’ajouter ' . $path . ' à l’export Excel.');
            http_response_code(500);
            exit('Impossible de générer le fichier Excel.');
        }
    }
    if (!$archive->close()) {
        unlink($temporaryFile);
        error_log('Impossible de finaliser l’export Excel.');
        http_response_code(500);
        exit('Impossible de générer le fichier Excel.');
    }

    header('Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    header('Content-Disposition: attachment; filename="activite-ctmotors.xlsx"');
    header('Content-Length: ' . filesize($temporaryFile));
    readfile($temporaryFile);
    unlink($temporaryFile);
    exit;
}

if ($action === 'stats') {
    try {
        $pages = $pdo->query(
            'SELECT page, visits, total_time_seconds FROM dashboard_page_stat ORDER BY visits DESC, page ASC'
        )->fetchAll();
        $events = dashboardFetchActivity($pdo, true);
        $catalogues = $pdo->query(
            "SELECT c.nom AS name, p.nom AS pole,
                    (SELECT COUNT(*) FROM dashboard_event e
                     WHERE e.event_type = 'catalogue_view' AND e.subject = c.nom) AS views,
                    (SELECT COUNT(*) FROM telechargement t
                     WHERE SUBSTRING_INDEX(c.pdf_path, '/', -1) = t.catalogue) AS downloads
             FROM catalogues c
             INNER JOIN poles p ON p.id = c.pole_id
             ORDER BY c.nom"
        )->fetchAll();
        $poles = $pdo->query(
            "SELECT p.nom AS name,
                    COUNT(DISTINCT e.id_event) AS views,
                    (SELECT COUNT(*) FROM dashboard_event catalogue_event
                     INNER JOIN catalogues c ON c.pole_id = p.id
                     WHERE catalogue_event.event_type = 'catalogue_view'
                       AND catalogue_event.subject = c.nom) AS catalogueViews,
                    (SELECT COUNT(*) FROM telechargement t
                     INNER JOIN catalogues c ON c.pole_id = p.id
                     WHERE SUBSTRING_INDEX(c.pdf_path, '/', -1) = t.catalogue) AS downloads
             FROM poles p
             LEFT JOIN dashboard_event e
                ON e.event_type = 'pole_view' AND e.subject = p.nom
             GROUP BY p.id, p.nom
             ORDER BY p.nom"
        )->fetchAll();
        foreach ($catalogues as &$catalogue) {
            $catalogue['views'] = (int)$catalogue['views'];
            $catalogue['downloads'] = (int)$catalogue['downloads'];
        }
        unset($catalogue);
        foreach ($poles as &$pole) {
            $pole['views'] = (int)$pole['views'];
            $pole['catalogueViews'] = (int)$pole['catalogueViews'];
            $pole['downloads'] = (int)$pole['downloads'];
        }
        unset($pole);
        $prospectCount = (int)$pdo->query('SELECT COUNT(*) FROM prospect')->fetchColumn();
        $downloadCount = (int)$pdo->query('SELECT COUNT(*) FROM telechargement')->fetchColumn();
        $catalogueCount = (int)$pdo->query(
            "SELECT COUNT(*) FROM dashboard_event WHERE event_type = 'catalogue_view'"
        )->fetchColumn();
        $connectionCount = (int)$pdo->query(
            "SELECT COUNT(*) FROM dashboard_event WHERE event_type = 'connection'"
        )->fetchColumn();
    } catch (PDOException $error) {
        error_log('Échec de lecture du dashboard : ' . $error->getMessage());
        dashboardResponse(['error' => 'Impossible de lire les données du dashboard. Vérifiez la migration SQL.'], 500);
    }

    $visits = [];
    $timeSpent = [];
    foreach ($pages as $row) {
        $visits[$row['page']] = (int)$row['visits'];
        $timeSpent[$row['page']] = (int)$row['total_time_seconds'];
    }
    dashboardResponse([
        'visits' => $visits,
        'timeSpent' => $timeSpent,
        'events' => $events,
        'catalogues' => $catalogues,
        'poles' => $poles,
        'prospects' => $prospectCount,
        'downloads' => $downloadCount,
        'catalogueViews' => $catalogueCount,
        'connections' => $connectionCount,
    ]);
}

if ($action === 'csv') {
    try {
        $pages = $pdo->query(
            'SELECT page, visits, total_time_seconds FROM dashboard_page_stat ORDER BY visits DESC, page ASC'
        )->fetchAll();
        $events = dashboardFetchActivity($pdo);
    } catch (PDOException $error) {
        error_log('Échec de génération du CSV dashboard : ' . $error->getMessage());
        http_response_code(500);
        exit('Impossible de générer l’export CSV.');
    }

    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="activite-ctmotors.csv"');
    $output = fopen('php://output', 'w');
    fwrite($output, "\xEF\xBB\xBF");
    fputcsv($output, ['Statistiques par page']);
    fputcsv($output, ['Page', 'Nombre de visites', 'Temps total (secondes)', 'Temps moyen par visite (secondes)']);
    foreach ($pages as $row) {
        $visits = (int)$row['visits'];
        $total = (int)$row['total_time_seconds'];
        fputcsv($output, [$row['page'], $visits, $total, $visits > 0 ? (int)round($total / $visits) : 0]);
    }
    fputcsv($output, []);
    fputcsv($output, ['Journal d’activité']);
    fputcsv($output, ['Date', 'Événement', 'Page', 'Catalogue', 'Pôle', 'Nom', 'E-mail']);
    foreach ($events as $event) {
        $row = [
            $event['timestamp'],
            $event['type'],
            $event['page'],
            $event['catalogue'] ?? $event['subject'],
            $event['pole'],
            $event['name'],
            $event['email'],
        ];
        foreach ($row as &$value) {
            $value = (string)$value;
            if (preg_match('/^[\s]*[=+\-@]/u', $value)) $value = "'" . $value;
        }
        unset($value);
        fputcsv($output, $row);
    }
    fclose($output);
    exit;
}

dashboardResponse(['error' => 'Action inconnue.'], 404);
