<?php
declare(strict_types=1);

// Area riservata CAD3D.Expert. Le release HTML restano in opzioni private di WordPress.
const REGIA_URL = 'https://www.cad3d.expert/ai/regia-commerciale/';
const REGIA_OPTION = 'cad3d_regia_commerciale_privata_v1';
const REGIA_SHA = '56173ffc94901bcabd9a0f115338cd01d5467c889b3604908742fa31eac536be';
const REGIA_SIZE = 667118;
const REGIA_OWNER_MAIL_HASHES = ['e9f6f9c0b85a6f0dc74c9be2ee32d3c0306fba430f3229a878d84bfb4915b2f2', 'c5992fd71adcd558d726e7401c0827ecefcbc3d384f4ef47a69fbf926c95153a'];

const REGIA_RELEASES = 'cad3d_regia_commerciale_release_v2';
const REGIA_HTML_LIMIT = 16777216;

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

function regia_documento($version): ?string {
    if (!is_array($version) || !is_string($version['gzip'] ?? null) || !is_string($version['sha'] ?? null)) {
        return null;
    }
    $size = $version['size'] ?? null;
    if (!is_int($size) || $size < 1 || $size > REGIA_HTML_LIMIT) {
        return null;
    }
    $gzip = base64_decode($version['gzip'], true);
    $html = $gzip !== false ? @gzdecode($gzip, $size + 1) : false;
    return is_string($html) && strlen($html) === $size && hash_equals($version['sha'], hash('sha256', $html)) ? $html : null;
}

// Aggiorna la sola interfaccia del documento storico già sul server. Il pacchetto
// contiene cambi di righe fra due template. I dati CRM restano nel database.
function regia_aggiorna_interfaccia(string $html): string {
    if (!hash_equals(REGIA_SHA, hash('sha256', $html))) {
        return $html;
    }
    $json = @file_get_contents(__DIR__ . '/regia-ui.json');
    $ui = is_string($json) ? json_decode($json, true) : null;
    if (!is_array($ui)) {
        return $html;
    }
    foreach (['iv','salt','tag','ui'] as $name) {
        $ui[$name] = base64_decode($ui[$name] ?? '', true);
        if (!is_string($ui[$name])) {
            return $html;
        }
    }
    $context = 'cad3d-template-update-1';
    $key = hash_hkdf('sha256', $html, 32, $context, $ui['salt']);
    $compressed = openssl_decrypt($ui['ui'], 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $ui['iv'], $ui['tag'], $context);
    $patch = is_string($compressed) ? @gzdecode($compressed, 262144) : false;
    $steps = is_string($patch) ? json_decode($patch, true) : null;
    if (!is_array($steps)) {
        return $html;
    }
    $lines = explode("\n", $html);
    foreach ($steps as $step) {
        if (!is_array($step) || count($step) !== 3 || !is_int($step[0]) || !is_int($step[1]) || !is_array($step[2])) {
            return $html;
        }
        array_splice($lines, $step[0], $step[1], $step[2]);
    }
    $view = implode("\n", $lines);
    return hash_equals('a848fe47e17362efa861fd6732263b1ceb21e57f3dbc13d9f637fb75c2c15943', hash('sha256', $view)) ? $view : $html;
}

function regia_corrente(): array {
    if (function_exists('regia_pull_corrente')) {
        [$sha, $html] = regia_pull_corrente();
        if (is_string($html)) {
            return [$sha, $html];
        }
    }
    $releases = get_option(REGIA_RELEASES, []);
    if (is_array($releases)) {
        foreach (['attiva','precedente'] as $key) {
            $version = $releases[$key] ?? [];
            $html = regia_documento($version);
            if ($html !== null) {
                return [$version['sha'], $html];
            }
        }
    }
    $legacy = get_option(REGIA_OPTION, []);
    if (is_array($legacy) && ($legacy['sha'] ?? '') === REGIA_SHA) {
        $legacy['size'] = REGIA_SIZE;
        $html = regia_documento($legacy);
        if ($html !== null) {
            $html = regia_aggiorna_interfaccia($html);
            return [hash('sha256', $html), $html];
        }
    }
    return ['', null];
}

// I test CLI caricano le sole funzioni di verifica e conservazione.
if (PHP_SAPI === 'cli' && defined('CAD3D_REGIA_TEST')) {
    return;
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
require_once __DIR__ . '/sincronizza.php';
$method = $_SERVER['REQUEST_METHOD'] ?? '';
$operation = $_GET['operazione'] ?? '';
if (!is_string($operation)) {
    regia_message(400, 'Richiesta non valida.');
}
if ($operation === 'stato' && $method === 'GET') {
    // Solo l'impronta della versione verificata sul server.
    [$sha, $html] = regia_corrente();
    header('Content-Type: application/json; charset=UTF-8');
    echo wp_json_encode(['pagina' => 'regia-commerciale-v2', 'pronta' => $html !== null, 'sha256' => $sha]);
    exit;
}
$settings = $operation === 'sincronizzazione';
if (($operation !== '' && !$settings) || !in_array($method, $settings ? ['GET','POST'] : ['GET','HEAD'], true)) {
    regia_message(404, 'Pagina non disponibile.');
}
$settingsUrl = REGIA_URL . '?operazione=sincronizzazione';
if (!is_user_logged_in()) {
    wp_safe_redirect(wp_login_url($settings ? $settingsUrl : REGIA_URL), 302);
    exit;
}
$owner = hash('sha256', strtolower(trim((string)wp_get_current_user()->user_email)));
if (!current_user_can('manage_options') || !in_array($owner, REGIA_OWNER_MAIL_HASHES, true)) {
    regia_message(403, 'Questa pagina è riservata al titolare di CAD3D.Expert.');
}
if ($settings) {
    regia_pull_impostazioni();
    exit;
}
if ($method === 'GET') {
    regia_pull_sync(false);
}
[, $html] = regia_corrente();
if ($html === null) {
    regia_message(503, 'Versione da ripristinare.');
}
header('Content-Security-Policy: default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; connect-src \'none\'; object-src \'none\'; base-uri \'none\'; frame-ancestors \'none\'; form-action \'none\'');
header('Content-Type: text/html; charset=UTF-8');
if ($method === 'GET') {
    echo $html;
}
