<?php
declare(strict_types=1);

use PHPMailer\PHPMailer\PHPMailer;

require_once __DIR__ . '/env.php';
require_once __DIR__ . '/phpmailer/src/Exception.php';
require_once __DIR__ . '/phpmailer/src/PHPMailer.php';
require_once __DIR__ . '/phpmailer/src/SMTP.php';

/** Send one HTML and plain-text message. SMTP failures are logged without message data. */
function ctmMailEnv(string $name): ?string
{
    $value = getenv($name);
    if (!is_string($value) || $value === '') {
        $serverValue = $_SERVER[$name] ?? null;
        $value = is_string($serverValue) ? $serverValue : null;
    }
    return is_string($value) && trim($value) !== '' ? trim($value) : null;
}

/** Build a simple responsive MyCT Motors email with a plain-text alternative. */
function ctmEmailTemplate(string $title, string $contentHtml, string $textBody): array
{
    $safeTitle = htmlspecialchars($title, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $logoUrl = ctmMailEnv('MAIL_LOGO_URL')
        ?: 'https://myctmotors.mg/assets/images/Logo%20CTmotors%20Fond%20Blanc.webp';
    $html = '<!doctype html><html lang="fr"><head><meta charset="utf-8">'
        . '<meta name="viewport" content="width=device-width,initial-scale=1"></head>'
        . '<body style="margin:0;background:#f3f6f4;font-family:Arial,Helvetica,sans-serif;color:#17231d;">'
        . '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f6f4;padding:24px 12px;"><tr><td align="center">'
        . '<table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#fff;border:1px solid #e3e9e5;border-radius:12px;overflow:hidden;">'
        . '<tr><td align="center" style="padding:22px;background:#071b18;"><img src="'
        . htmlspecialchars($logoUrl, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8')
        . '" width="180" alt="MyCT Motors" style="display:block;width:180px;max-width:100%;height:auto;"></td></tr>'
        . '<tr><td style="padding:28px 24px;"><h1 style="margin:0 0 20px;color:#176b45;font-size:22px;line-height:1.3;">'
        . $safeTitle . '</h1>' . $contentHtml . '</td></tr>'
        . '<tr><td style="padding:16px 24px;background:#f3f6f4;color:#5c6b62;font-size:12px;line-height:1.5;">'
        . 'MyCT Motors · <a href="https://myctmotors.mg" style="color:#176b45;">myctmotors.mg</a></td></tr>'
        . '</table></td></tr></table></body></html>';
    return ['html' => $html, 'text' => $textBody];
}

function ctmWelcomeEmail(string $name): array
{
    $safeName = htmlspecialchars($name, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    return ctmEmailTemplate(
        'Bienvenue chez MyCT Motors',
        '<p>Bonjour ' . $safeName . ',</p><p>Votre compte est créé. Vous pouvez maintenant consulter nos pôles et catalogues.</p>'
            . '<p><a href="https://myctmotors.mg" style="display:inline-block;padding:12px 18px;background:#176b45;color:#fff;text-decoration:none;border-radius:6px;">Découvrir MyCT Motors</a></p>',
        "Bonjour {$name},\n\nVotre compte MyCT Motors est créé. Vous pouvez maintenant consulter nos pôles et catalogues.\n\nhttps://myctmotors.mg"
    );
}

function ctmSendEmail(
    string $recipient,
    string $subject,
    string $htmlBody,
    string $textBody,
    ?string $replyTo = null,
    ?string $replyToName = null,
    array $attachments = []
): bool {
    $driver = ctmMailEnv('MAIL_DRIVER') ?: 'smtp';
    $username = ctmMailEnv('MAIL_USERNAME');
    $smtpPassword = ctmMailEnv('MAIL_PASSWORD');
    $host = ctmMailEnv('MAIL_HOST') ?: 'smtp-relay.brevo.com';
    $portValue = ctmMailEnv('MAIL_PORT') ?: '587';
    $encryption = strtolower(ctmMailEnv('MAIL_ENCRYPTION') ?: 'tls');
    $fromAddress = ctmMailEnv('MAIL_FROM_ADDRESS');
    $fromName = ctmMailEnv('MAIL_FROM_NAME') ?: 'MyCT Motors';
    $port = filter_var($portValue, FILTER_VALIDATE_INT, [
        'options' => ['min_range' => 1, 'max_range' => 65535],
    ]);

    if ($driver !== 'smtp' || !is_string($username) || $username === ''
        || !is_string($smtpPassword) || $smtpPassword === ''
        || !is_string($fromAddress) || !filter_var($fromAddress, FILTER_VALIDATE_EMAIL)
        || !str_ends_with(strtolower($fromAddress), '@myctmotors.mg')
        || !is_string($host) || trim($host) === '' || $port === false || $encryption !== 'tls'
        || preg_match('/[\r\n]/', $fromName) === 1) {
        error_log('[mail] SMTP is not configured correctly.');
        return false;
    }

    if (!filter_var($recipient, FILTER_VALIDATE_EMAIL)
        || preg_match('/[\r\n]/', $subject) === 1
        || ($replyTo !== null && !filter_var($replyTo, FILTER_VALIDATE_EMAIL))
        || ($replyToName !== null && preg_match('/[\r\n]/', $replyToName) === 1)) {
        error_log('[mail] Message rejected because of invalid address or subject.');
        return false;
    }

    try {
        $mail = new PHPMailer(true);
        $mail->isSMTP();
        $mail->Host = $host;
        $mail->SMTPAuth = true;
        $mail->Username = $username;
        $mail->Password = $smtpPassword;
        $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port = $port;
        $mail->Timeout = 10;
        $mail->SMTPDebug = 0;
        $mail->CharSet = PHPMailer::CHARSET_UTF8;
        $mail->setFrom($fromAddress, $fromName);
        $mail->addAddress($recipient);

        if ($replyTo !== null) {
            $mail->addReplyTo($replyTo, $replyToName ?? '');
        }

        foreach ($attachments as $attachment) {
            if (!is_string($attachment) || !is_file($attachment) || !is_readable($attachment)) {
                error_log('[mail] Message rejected because an attachment is unavailable.');
                return false;
            }
            $mail->addAttachment($attachment);
        }

        $mail->isHTML(true);
        $mail->Subject = $subject;
        $mail->Body = $htmlBody;
        $mail->AltBody = $textBody;
        $mail->send();
        return true;
    } catch (Throwable $error) {
        error_log('[mail] SMTP send failed (' . get_class($error) . ').');
        return false;
    }
}
