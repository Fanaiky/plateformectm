<?php
declare(strict_types=1);

require_once __DIR__ . '/config/security.php';
require_once __DIR__ . '/config/mailer.php';
ctmStartSecureSession();

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function contactResponse(int $status, array $body): void
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    contactResponse(405, ['success' => false, 'message' => 'Méthode non autorisée.']);
}
if (!ctmRequestHasSameOrigin()) {
    contactResponse(403, ['success' => false, 'message' => 'Origine de requête non autorisée.']);
}
if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 12000) {
    contactResponse(413, ['success' => false, 'message' => 'Message trop volumineux.']);
}

if (trim((string)($_POST['site_web'] ?? '')) !== '') {
    contactResponse(400, ['success' => false, 'message' => 'Impossible de traiter ce message.']);
}

$now = time();
$lastSubmission = (int)($_SESSION['contact_last_submission'] ?? 0);
if ($lastSubmission > 0 && $now - $lastSubmission < 30) {
    contactResponse(429, ['success' => false, 'message' => 'Veuillez patienter avant de renvoyer un message.']);
}
$_SESSION['contact_last_submission'] = $now;

$nameValue = $_POST['nom'] ?? '';
$emailValue = $_POST['email'] ?? '';
$phoneValue = $_POST['telephone'] ?? '';
$subjectValue = $_POST['sujet'] ?? '';
$messageValue = $_POST['message'] ?? '';
$name = is_string($nameValue) ? trim($nameValue) : '';
$email = is_string($emailValue) ? trim($emailValue) : '';
$phone = is_string($phoneValue) ? trim($phoneValue) : '';
$subject = is_string($subjectValue) ? trim($subjectValue) : '';
$message = is_string($messageValue) ? trim($messageValue) : '';
$allowedSubjects = [
    'Information', 'Service', 'Devis', 'Support', 'Partenariat', 'Autre',
];

if ($name === '' || mb_strlen($name) > 120
    || strlen($email) > 254 || preg_match('/[\r\n]/', $email) === 1
    || !filter_var($email, FILTER_VALIDATE_EMAIL)
    || mb_strlen($phone) > 30
    || !in_array($subject, $allowedSubjects, true)
    || mb_strlen($message) < 10 || mb_strlen($message) > 2000) {
    contactResponse(422, ['success' => false, 'message' => 'Vérifiez les champs du formulaire.']);
}

$escape = static fn(string $value): string => htmlspecialchars(
    $value,
    ENT_QUOTES | ENT_SUBSTITUTE,
    'UTF-8'
);
$html = '<h2>Message reçu depuis le site MyCT Motors</h2>'
    . '<p><strong>Nom :</strong> ' . $escape($name) . '</p>'
    . '<p><strong>E-mail :</strong> ' . $escape($email) . '</p>'
    . '<p><strong>Téléphone :</strong> ' . $escape($phone !== '' ? $phone : 'Non renseigné') . '</p>'
    . '<p><strong>Sujet :</strong> ' . $escape($subject) . '</p>'
    . '<p><strong>Message :</strong><br>' . nl2br($escape($message), false) . '</p>';
$text = "Message reçu depuis le site MyCT Motors\n\n"
    . "Nom : {$name}\nE-mail : {$email}\nTéléphone : "
    . ($phone !== '' ? $phone : 'Non renseigné')
    . "\nSujet : {$subject}\n\nMessage :\n{$message}";
$messageEmail = ctmEmailTemplate('Nouveau message de contact', $html, $text);

$adminAddress = ctmMailEnv('MAIL_ADMIN_ADDRESS');
if (!is_string($adminAddress) || !ctmSendEmail(
    $adminAddress,
    'Contact MyCT Motors - ' . $subject,
    $messageEmail['html'],
    $messageEmail['text'],
    $email,
    $name
)) {
    error_log('[mail] Contact message delivery failed.');
    contactResponse(503, ['success' => false, 'message' => 'Impossible d’envoyer le message pour le moment. Réessayez ou contactez CT Motors par téléphone.']);
}

contactResponse(200, ['success' => true, 'message' => 'Votre message a été envoyé à l’équipe CT Motors.']);
