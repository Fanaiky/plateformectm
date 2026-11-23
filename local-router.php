<?php
declare(strict_types=1);

$requestPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
if (!is_string($requestPath)) {
    http_response_code(400);
    exit;
}

$decodedPath = rawurldecode($requestPath);
$normalizedPath = str_replace('\\', '/', $decodedPath);
$routePath = strtolower($normalizedPath);

$pdfDirectory = realpath(__DIR__ . DIRECTORY_SEPARATOR . 'backend' . DIRECTORY_SEPARATOR . 'pdf');
$requestedFile = realpath(
    __DIR__ . DIRECTORY_SEPARATOR
    . str_replace(['/', '\\'], DIRECTORY_SEPARATOR, ltrim($decodedPath, '/\\'))
);
$requestsPdfDirectory = preg_match('#^/backend/pdf(?:/|$)#i', $normalizedPath) === 1;
$resolvesToPdf = $pdfDirectory !== false && $requestedFile !== false
    && str_starts_with(
        strtolower($requestedFile),
        strtolower($pdfDirectory . DIRECTORY_SEPARATOR)
    );

if ($requestsPdfDirectory || $resolvesToPdf) {
    http_response_code(404);
    exit;
}

$blockedPath = preg_match('#(?:^|/)\.(?:[^/]+)(?:/|$)#', $normalizedPath) === 1
    || preg_match('#^/(?:backend/(?:config|database)(?:/|$)|config|vendor)(?:/|$)#i', $normalizedPath) === 1
    || preg_match('/\.(?:bak|conf|dist|ini|log|old|orig|sql|swp|tmp)$/i', $normalizedPath) === 1;
if ($blockedPath) {
    http_response_code(404);
    exit;
}

$pageRoutes = [
    '/catalogue.html' => 'frontend/catalogue.html',
    '/catalogues-admin.html' => 'frontend/catalogues-admin.html',
    '/chargement.html' => 'frontend/chargement.html',
    '/contact.html' => 'frontend/contact.html',
    '/confidentialite.html' => 'frontend/confidentialite.html',
    '/dashboard.html' => 'frontend/dashboard.html',
    '/formulaire.html' => 'frontend/formulaire.html',
    '/liste-pole.html' => 'frontend/liste-pole.html',
    '/mentions-legales.html' => 'frontend/mentions-legales.html',
    '/modeles.html' => 'frontend/modeles.html',
    '/test-drive.html' => 'frontend/test-drive.html',
];
$apiRoutes = [
    '/catalogues-admin-api.php' => 'backend/catalogues-admin-api.php',
    '/catalogues-api.php' => 'backend/catalogues-api.php',
    '/dashboard-api.php' => 'backend/dashboard-api.php',
    '/deconnexion.php' => 'backend/deconnexion.php',
    '/enregistrer.php' => 'backend/enregistrer.php',
    '/pdf.php' => 'backend/pdf.php',
    '/statut.php' => 'backend/statut.php',
    '/test-drive.php' => 'backend/test-drive.php',
    '/verifier-client.php' => 'backend/verifier-client.php',
];

if (isset($pageRoutes[$routePath])) {
    $target = __DIR__ . DIRECTORY_SEPARATOR
        . str_replace('/', DIRECTORY_SEPARATOR, $pageRoutes[$routePath]);
    header('Content-Type: text/html; charset=utf-8');
    readfile($target);
    exit;
}

if (isset($apiRoutes[$routePath])) {
    require __DIR__ . DIRECTORY_SEPARATOR
        . str_replace('/', DIRECTORY_SEPARATOR, $apiRoutes[$routePath]);
    exit;
}

$assetsDirectory = realpath(__DIR__ . DIRECTORY_SEPARATOR . 'frontend' . DIRECTORY_SEPARATOR . 'assets');
if (str_starts_with($routePath, '/assets/') && $assetsDirectory !== false) {
    $assetPath = substr($decodedPath, strlen('/assets/'));
    $assetFile = realpath($assetsDirectory . DIRECTORY_SEPARATOR
        . str_replace(['/', '\\'], DIRECTORY_SEPARATOR, $assetPath));
    if ($assetFile !== false
        && str_starts_with(strtolower($assetFile), strtolower($assetsDirectory . DIRECTORY_SEPARATOR))
        && is_file($assetFile)) {
        $extension = strtolower(pathinfo($assetFile, PATHINFO_EXTENSION));
        $mimeType = [
            'css' => 'text/css; charset=utf-8',
            'js' => 'text/javascript; charset=utf-8',
            'svg' => 'image/svg+xml',
        ][$extension] ?? mime_content_type($assetFile);
        if (!is_string($mimeType) || $mimeType === '') {
            http_response_code(415);
            exit;
        }
        header('Content-Type: ' . $mimeType);
        readfile($assetFile);
        exit;
    }
}

return false;
