<?php
declare(strict_types=1);

// Area riservata CAD3D.Expert. Il sito pubblico conserva solo la versione approvata.
const REGIA_URL = 'https://www.cad3d.expert/ai/regia-commerciale/';
const REGIA_OPTION = 'cad3d_regia_commerciale_privata_v1';
const REGIA_SHA = '56173ffc94901bcabd9a0f115338cd01d5467c889b3604908742fa31eac536be';
const REGIA_SIZE = 667118;
const REGIA_OWNER_MAIL_HASHES = ['e9f6f9c0b85a6f0dc74c9be2ee32d3c0306fba430f3229a878d84bfb4915b2f2', 'c5992fd71adcd558d726e7401c0827ecefcbc3d384f4ef47a69fbf926c95153a'];

function regia_headers(): void {
    header('Cache-Control: private, no-store, max-age=0, must-revalidate');
    header('CDN-Cache-Control: no-store');
    header('Cloudflare-CDN-Cache-Control: no-store');
    header('Pragma: no-cache');
    header('Vary: Cookie');
    header('X-Robots-Tag: noindex, nofollow, noarchive');
    header('Referrer-Policy: no-referrer');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
}

function regia_message(int $status, string $text): void {
    status_header($status);
    header('Content-Type: text/plain; charset=UTF-8');
    echo $text;
    exit;
}

regia_headers();
if (!defined('DONOTCACHEPAGE')) {
    define('DONOTCACHEPAGE', true);
}
if (!is_readable(dirname(__DIR__, 2) . '/wp-load.php')) {
    http_response_code(503);
    exit('Accesso riservato temporaneamente indisponibile.');
}
// Carica WordPress dalla sua directory, lasciando a WordPress le sue variabili globali.
chdir(dirname(__DIR__, 2));
require_once dirname(__DIR__, 2) . '/wp-load.php';
regia_headers();
if (!is_ssl()) {
    regia_message(403, 'Apri la pagina su HTTPS.');
}
$method = $_SERVER['REQUEST_METHOD'] ?? '';
$operation = $_GET['operazione'] ?? '';
if (!is_string($operation)) {
    regia_message(400, 'Richiesta non valida.');
}

if ($operation === 'stato' && $method === 'GET') {
    // Solo impronta pubblica e stato del rilascio, mai contenuti del CRM.
    $stored = get_option(REGIA_OPTION, []);
    header('Content-Type: application/json; charset=UTF-8');
    echo wp_json_encode(['pagina' => 'regia-commerciale-v1', 'prevista' => REGIA_SHA,
        'pronta' => is_array($stored) && ($stored['sha'] ?? '') === REGIA_SHA]);
    exit;
}

if ($operation === 'pubblica' && $method === 'POST') {
    // L'approvazione è il digest distribuito col codice. È accettabile un solo
    // documento esatto; altri contenuti non possono creare o aggiornare l'opzione.
    $max = REGIA_SIZE + 1024;
    if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/gzip'
        || (int)($_SERVER['CONTENT_LENGTH'] ?? 0) > $max) {
        regia_message(415, 'Formato di rilascio non valido.');
    }
    $wire = file_get_contents('php://input', false, null, 0, $max + 1);
    $html = is_string($wire) && strlen($wire) <= $max ? @gzdecode($wire, REGIA_SIZE + 1) : false;
    if (!is_string($html) || strlen($html) !== REGIA_SIZE || !hash_equals(REGIA_SHA, hash('sha256', $html))) {
        regia_message(422, 'Versione non approvata.');
    }
    // Opzione privata, caricata solo su questa pagina e non esposta in REST.
    $package = ['sha' => REGIA_SHA, 'gzip' => base64_encode(gzencode($html, 6))];
    update_option(REGIA_OPTION, $package, false);
    if (get_option(REGIA_OPTION) !== $package) {
        regia_message(503, 'Salvataggio non riuscito.');
    }
    header('Content-Type: application/json; charset=UTF-8');
    echo wp_json_encode(['pubblicata' => REGIA_SHA]);
    exit;
}

if ($operation !== '' || !in_array($method, ['GET', 'HEAD'], true)) {
    regia_message(404, 'Pagina non disponibile.');
}
if (!is_user_logged_in()) {
    wp_safe_redirect(wp_login_url(REGIA_URL), 302);
    exit;
}
$owner = hash('sha256', strtolower(trim((string)wp_get_current_user()->user_email)));
if (!current_user_can('manage_options') || !in_array($owner, REGIA_OWNER_MAIL_HASHES, true)) {
    regia_message(403, 'Questa pagina è riservata al titolare di CAD3D.Expert.');
}
$stored = get_option(REGIA_OPTION, []);
if (!is_array($stored) || ($stored['sha'] ?? '') !== REGIA_SHA || !isset($stored['gzip'])) {
    regia_message(503, 'Dashboard in aggiornamento. Riapri la pagina tra poco.');
}
$compressed = base64_decode($stored['gzip'], true);
$html = is_string($compressed) ? @gzdecode($compressed, REGIA_SIZE + 1) : false;
if (!is_string($html) || strlen($html) !== REGIA_SIZE || !hash_equals(REGIA_SHA, hash('sha256', $html))) {
    regia_message(503, 'Versione da ripristinare.');
}
header('Content-Security-Policy: default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; connect-src \'none\'; object-src \'none\'; base-uri \'none\'; frame-ancestors \'none\'; form-action \'none\'');
header('Content-Type: text/html; charset=UTF-8');
if ($method === 'GET') {
    echo $html;
}
