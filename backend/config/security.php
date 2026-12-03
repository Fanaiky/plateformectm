<?php
declare(strict_types=1);

require_once __DIR__ . '/env.php';

function ctmStartSecureSession(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.use_trans_sid', '0');

    $https = getenv('CTMOTORS_FORCE_HTTPS') === '1'
        || (isset($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => $https,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);

    session_start();
}

function ctmRequestHasSameOrigin(): bool
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? $_SERVER['HTTP_REFERER'] ?? '';
    $originParts = parse_url($origin);
    $requestParts = parse_url('http://' . ($_SERVER['HTTP_HOST'] ?? ''));
    if (!is_array($originParts) || !is_array($requestParts)
        || empty($originParts['scheme']) || empty($originParts['host'])
        || empty($requestParts['host'])) {
        return false;
    }

    $requestIsHttps = getenv('CTMOTORS_FORCE_HTTPS') === '1'
        || (isset($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off');
    $requestScheme = $requestIsHttps ? 'https' : 'http';
    if (strtolower($originParts['scheme']) !== $requestScheme
        || strtolower($originParts['host']) !== strtolower($requestParts['host'])) {
        return false;
    }

    $originPort = $originParts['port'] ?? ($requestScheme === 'https' ? 443 : 80);
    $requestPort = $requestParts['port'] ?? ($requestScheme === 'https' ? 443 : 80);
    return $originPort === $requestPort;
}
