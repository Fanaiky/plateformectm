<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once __DIR__ . '/mailer.php';
$recipient = ctmMailEnv('MAIL_TEST_TO');
if (!is_string($recipient) || !filter_var($recipient, FILTER_VALIDATE_EMAIL)) {
    fwrite(STDERR, "Set MAIL_TEST_TO to a test inbox first.\n");
    exit(2);
}

$sent = ctmSendEmail(
    $recipient,
    'MyCT Motors Brevo SMTP test',
    ctmEmailTemplate('Test d’envoi Brevo', '<p>Le test SMTP MyCT Motors a été accepté par le serveur.</p>', 'Le test SMTP MyCT Motors a été accepté par le serveur.')['html'],
    'Le test SMTP MyCT Motors a été accepté par le serveur.'
);

if (!$sent) {
    fwrite(STDERR, "Brevo SMTP test failed. Check server error logs; credentials are not printed.\n");
    exit(1);
}

fwrite(STDOUT, "Brevo SMTP accepted the test message.\n");
