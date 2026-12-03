CREATE TABLE IF NOT EXISTS client_auth_rate_limits (
    bucket_hash CHAR(64) NOT NULL PRIMARY KEY,
    attempts SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    window_started_at DATETIME NOT NULL,
    blocked_until DATETIME NULL,
    INDEX idx_client_auth_rate_limits_expiry (window_started_at, blocked_until)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;