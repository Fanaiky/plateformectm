<?php
declare(strict_types=1);

final class ClientAuthRateLimitException extends RuntimeException
{
}

final class ClientAuthRateLimitConfigurationException extends RuntimeException
{
}

function ctmLoginRateLimitKeys(string $login): array
{
    $secret = getenv('CTMOTORS_AUTH_RATE_LIMIT_KEY');
    $isProduction = strtolower((string)(getenv('CTMOTORS_ENV') ?: '')) === 'production';
    if ($isProduction && (!is_string($secret) || strlen($secret) < 32)) {
        throw new ClientAuthRateLimitConfigurationException(
            'CTMOTORS_AUTH_RATE_LIMIT_KEY must contain at least 32 characters in production.'
        );
    }

    if (!$isProduction && (!is_string($secret) || $secret === '')) {
        $secret = getenv('CTMOTORS_DB_PASSWORD');
    }
    if (!$isProduction && (!is_string($secret) || $secret === '')) {
        $secret = 'ctmotors-local-development-rate-limit-key';
    }

    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    if (!is_string($ip) || filter_var($ip, FILTER_VALIDATE_IP) === false) {
        $ip = 'unknown';
    }

    return [
        ['hash' => hash_hmac('sha256', 'ip:' . $ip, $secret), 'limit' => 30],
        ['hash' => hash_hmac('sha256', 'login:' . mb_strtolower(trim($login), 'UTF-8'), $secret), 'limit' => 10],
    ];
}

function ctmAssertLoginAllowed(PDO $pdo, array $keys): void
{
    $statement = $pdo->prepare(
        'SELECT 1 FROM client_auth_rate_limits
         WHERE bucket_hash = ? AND blocked_until > CURRENT_TIMESTAMP LIMIT 1'
    );
    foreach ($keys as $key) {
        $statement->execute([$key['hash']]);
        if ($statement->fetchColumn() !== false) {
            throw new ClientAuthRateLimitException(
                'Trop de tentatives. Réessayez dans quelques minutes.'
            );
        }
    }
}

function ctmRecordLoginFailure(PDO $pdo, array $keys): void
{
    $statement = $pdo->prepare(
        'INSERT INTO client_auth_rate_limits
            (bucket_hash, attempts, window_started_at, blocked_until)
         VALUES (?, 1, CURRENT_TIMESTAMP, NULL)
         ON DUPLICATE KEY UPDATE
            blocked_until = IF(
                window_started_at < DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 15 MINUTE),
                NULL,
                IF(attempts >= ? - 1 AND blocked_until IS NULL,
                    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 15 MINUTE), blocked_until)
            ),
            attempts = IF(
                window_started_at < DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 15 MINUTE),
                1, LEAST(attempts + 1, 65535)
            ),
            window_started_at = IF(
                window_started_at < DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 15 MINUTE),
                CURRENT_TIMESTAMP, window_started_at
            )'
    );
    foreach ($keys as $key) {
        $statement->execute([$key['hash'], $key['limit']]);
    }

    $pdo->exec(
        'DELETE FROM client_auth_rate_limits
         WHERE window_started_at < DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY)
           AND (blocked_until IS NULL OR blocked_until < CURRENT_TIMESTAMP)
         LIMIT 100'
    );
}

function ctmClearLoginFailure(PDO $pdo, array $key): void
{
    $statement = $pdo->prepare(
        'DELETE FROM client_auth_rate_limits WHERE bucket_hash = ?'
    );
    $statement->execute([$key['hash']]);
}