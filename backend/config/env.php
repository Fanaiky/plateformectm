<?php
declare(strict_types=1);

/** Load the project-root .env for FTP deployments without process-level env support. */
function ctmLoadDotEnv(): void
{
    static $loaded = false;
    if ($loaded) {
        return;
    }
    $loaded = true;

    $envFile = dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . '.env';
    if (!is_file($envFile) || !is_readable($envFile)) {
        return;
    }

    $lines = file($envFile, FILE_IGNORE_NEW_LINES);
    if (!is_array($lines)) {
        error_log('[config] Unable to read the environment file.');
        return;
    }

    foreach ($lines as $line) {
        $line = trim($line);
        $line = preg_replace('/^\xEF\xBB\xBF/', '', $line) ?? $line;
        if ($line === '' || str_starts_with($line, '#')) {
            continue;
        }
        if (preg_match('/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/', $line, $matches) !== 1) {
            continue;
        }

        $name = $matches[1];
        $value = trim($matches[2]);
        if (strlen($value) >= 2
            && (($value[0] === '"' && str_ends_with($value, '"'))
                || ($value[0] === "'" && str_ends_with($value, "'")))) {
            $value = substr($value, 1, -1);
        }

        $existing = getenv($name);
        if (is_string($existing) && $existing !== '') {
            continue;
        }
        $serverValue = $_SERVER[$name] ?? null;
        if (is_string($serverValue) && $serverValue !== '') {
            continue;
        }

        putenv($name . '=' . $value);
        $_ENV[$name] = $value;
        $_SERVER[$name] = $value;
    }
}

ctmLoadDotEnv();
