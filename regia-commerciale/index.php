<?php
declare(strict_types=1);

// Area riservata CAD3D.Expert. Le release HTML restano in opzioni private di WordPress.
const REGIA_URL = 'https://www.cad3d.expert/ai/regia-commerciale/';
const REGIA_OPTION = 'cad3d_regia_commerciale_privata_v1';
const REGIA_SHA = '56173ffc94901bcabd9a0f115338cd01d5467c889b3604908742fa31eac536be';
const REGIA_SIZE = 667118;
const REGIA_OWNER_MAIL_HASHES = ['e9f6f9c0b85a6f0dc74c9be2ee32d3c0306fba430f3229a878d84bfb4915b2f2', 'c5992fd71adcd558d726e7401c0827ecefcbc3d384f4ef47a69fbf926c95153a'];

const REGIA_RECOVERY_SHA = '1da25166656b8dfa97a0aedbbd826b73fa066f326129403d13e5fcbc69688535';
const REGIA_RECOVERY_SIZE = 742747;
const REGIA_RECOVERY = 'cad3d_regia_approvata_2026_12';
const REGIA_RELEASES = 'cad3d_regia_commerciale_release_v2';
const REGIA_ISSUER = 'https://token.actions.githubusercontent.com';
const REGIA_ENV = 'regia-commerciale';
const REGIA_WORKFLOW = '/.github/workflows/pubblica-dashboard-crm.yml@refs/heads/main';
const REGIA_WIRE_LIMIT = 4194304;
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

function regia_b64url(string $part): string {
    if (!preg_match('/\A[A-Za-z0-9_-]+\z/', $part)) {
        throw new RuntimeException('codifica');
    }
    $decoded = base64_decode(strtr($part, '-_', '+/'), true);
    if ($decoded === false) {
        throw new RuntimeException('codifica');
    }
    return $decoded;
}

// Le chiavi RSA pubblicate come JWK contengono modulo ed esponente.
// Convertiamo questi due interi in SubjectPublicKeyInfo per OpenSSL.
function regia_der(int $tag, string $value): string {
    $len = strlen($value);
    if ($len < 128) {
        return chr($tag) . chr($len) . $value;
    }
    $length = ltrim(pack('N', $len), "\x00");
    return chr($tag) . chr(128 + strlen($length)) . $length . $value;
}

function regia_rsa_key(array $jwk): string {
    if (($jwk['kty'] ?? '') !== 'RSA' || ($jwk['use'] ?? 'sig') !== 'sig' ||
        ($jwk['alg'] ?? 'RS256') !== 'RS256') {
        throw new RuntimeException('chiave');
    }
    $n = regia_b64url($jwk['n'] ?? '');
    $e = regia_b64url($jwk['e'] ?? '');
    if (strlen($n) < 256 || strlen($n) > 1024 || strlen($e) > 4) {
        throw new RuntimeException('chiave');
    }
    $integer = static function(string $value): string {
        $stripped = ltrim($value, "\x00");
        if ($stripped === '') {
            throw new RuntimeException('chiave');
        }
        return regia_der(2, (ord($stripped[0]) >= 128 ? "\x00" : '') . $stripped);
    };
    $rsa = regia_der(48, $integer($n) . $integer($e));
    $algorithm = hex2bin('300d06092a864886f70d0101010500');
    $der = regia_der(48, $algorithm . regia_der(3, "\x00" . $rsa));
    return "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode($der), 64, "\n") . "-----END PUBLIC KEY-----";
}

function regia_jwk(string $kid): array {
    $name = 'cad3d_regia_github_jwks_2';
    $cache = get_transient($name);
    if (!is_array($cache) || (!isset($cache['keys'][$kid]) && time() >= ($cache['refresh'] ?? 0))) {
        $reply = wp_safe_remote_get(REGIA_ISSUER . '/.well-known/jwks', [
            'timeout' => 6, 'redirection' => 0, 'limit_response_size' => 131072, 'sslverify' => true,
        ]);
        if (is_wp_error($reply) || wp_remote_retrieve_response_code($reply) !== 200) {
            throw new RuntimeException('issuer non raggiungibile', 503);
        }
        $json = json_decode(wp_remote_retrieve_body($reply), true, 16);
        $keys = [];
        foreach (($json['keys'] ?? []) as $key) {
            if (is_array($key) && isset($key['kid']) && is_string($key['kid'])) {
                $keys[$key['kid']] = $key;
            }
        }
        if (!$keys) {
            throw new RuntimeException('chiavi non disponibili', 503);
        }
        $cache = ['refresh' => time() + 60, 'keys' => $keys];
        set_transient($name, $cache, 900);
    }
    if (!isset($cache['keys'][$kid])) {
        throw new RuntimeException('chiave assente');
    }
    return $cache['keys'][$kid];
}

function regia_identita(string $token, string $sha, callable $keyForKid, int $now): array {
    if (strlen($token) > 16384 || !preg_match('/\A[0-9a-f]{64}\z/', $sha)) {
        throw new RuntimeException('token');
    }
    $parts = explode('.', $token);
    if (count($parts) !== 3) {
        throw new RuntimeException('token');
    }
    $header = json_decode(regia_b64url($parts[0]), true, 8);
    $p = json_decode(regia_b64url($parts[1]), true, 12);
    if (!is_array($header) || !is_array($p) || ($header['alg'] ?? '') !== 'RS256' ||
        !is_string($header['kid'] ?? null) || strlen($header['kid']) > 256 || isset($header['crit'])) {
        throw new RuntimeException('token');
    }
    $repository = $p['repository'] ?? '';
    $owner = $p['repository_owner'] ?? '';
    if (!is_string($repository) || !is_string($owner) || !preg_match('~\A[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+\z~', $repository)) {
        throw new RuntimeException('repository');
    }
    [$repo_owner, $name] = explode('/', $repository);
    $claims = [
        'iss' => REGIA_ISSUER, 'aud' => REGIA_URL . '#sha256=' . $sha,
        'repository_id' => '1395818071', 'repository_owner_id' => '45095106',
        'repository_visibility' => 'private', 'ref' => 'refs/heads/main', 'ref_type' => 'branch',
        'environment' => REGIA_ENV, 'workflow_ref' => $repository . REGIA_WORKFLOW,
    ];
    foreach ($claims as $key => $expected) {
        if (($p[$key] ?? null) !== $expected) {
            throw new RuntimeException('claim');
        }
    }
    $suffix = ':environment:' . REGIA_ENV;
    $subjects = ['repo:' . $repository . $suffix,
        'repo:' . $owner . '@45095106/' . $name . '@1395818071' . $suffix];
    if ($repo_owner !== $owner || !in_array($p['sub'] ?? '', $subjects, true) ||
        !in_array($p['event_name'] ?? '', ['push','workflow_dispatch'], true) ||
        !is_string($p['sha'] ?? null) || !preg_match('/\A[0-9a-f]{40}\z/', $p['sha']) ||
        ($p['workflow_sha'] ?? '') !== $p['sha'] ||
        !preg_match('/\A[1-9][0-9]{0,17}\z/', (string)($p['run_id'] ?? '')) ||
        !preg_match('/\A[1-9][0-9]{0,9}\z/', (string)($p['run_number'] ?? ''))) {
        throw new RuntimeException('provenienza');
    }
    foreach (['iat','nbf','exp'] as $date) {
        if (!is_int($p[$date] ?? null)) {
            throw new RuntimeException('validità');
        }
    }
    if ($p['exp'] <= $now || $p['iat'] > $now + 30 || $p['nbf'] > $now + 30 ||
        $p['iat'] < $now - 630 || $p['exp'] <= $p['iat'] || $p['exp'] - $p['iat'] > 900) {
        throw new RuntimeException('validità');
    }
    $key = regia_rsa_key($keyForKid($header['kid']));
    if (openssl_verify($parts[0] . '.' . $parts[1], regia_b64url($parts[2]), $key, OPENSSL_ALGO_SHA256) !== 1) {
        throw new RuntimeException('firma');
    }
    return ['run' => (int)$p['run_number'], 'run_id' => (string)$p['run_id'], 'commit' => $p['sha']];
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

function regia_corrente(): array {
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
    $recovery = get_option(REGIA_RECOVERY, []);
    if (is_array($recovery) && ($recovery['sha'] ?? '') === REGIA_RECOVERY_SHA) {
        $html = regia_documento($recovery);
        if ($html !== null) {
            return [REGIA_RECOVERY_SHA, $html];
        }
    }
    $legacy = get_option(REGIA_OPTION, []);
    if (is_array($legacy) && ($legacy['sha'] ?? '') === REGIA_SHA) {
        $legacy['size'] = REGIA_SIZE;
        $html = regia_documento($legacy);
        if ($html !== null) {
            return [REGIA_SHA, $html];
        }
    }
    return ['', null];
}

// Stessa esecuzione e stessa impronta sono idempotenti. Un vecchio run o
// un suo rerun non può sostituire una versione successiva già ricevuta.
function regia_ordine(array $attiva, array $nuova): string {
    if (!$attiva || $nuova['run'] > $attiva['run']) {
        return 'aggiorna';
    }
    if ($nuova['run'] < $attiva['run']) {
        return 'superata';
    }
    return $nuova['run_id'] === $attiva['run_id'] && $nuova['commit'] === $attiva['commit'] &&
        $nuova['sha'] === $attiva['sha'] ? 'presente' : 'conflitto';
}

function regia_salva(array $version): string {
    global $wpdb;
    // Un'unica sostituzione condizionata conserva payload attivo e precedente.
    // Una lettura SQL puntuale evita cache persistenti obsolete fra due richieste.
    for ($try = 0; $try < 4; $try++) {
        $raw = $wpdb->get_var($wpdb->prepare(
            "SELECT option_value FROM {$wpdb->options} WHERE option_name = %s", REGIA_RELEASES
        ));
        if ($wpdb->last_error) {
            throw new RuntimeException('lettura', 503);
        }
        $old = $raw === null ? [] : maybe_unserialize($raw);
        if (!is_array($old)) {
            throw new RuntimeException('archivio', 503);
        }
        $active = $old['attiva'] ?? [];
        $decision = regia_ordine($active, $version);
        if ($decision !== 'aggiorna' && !($decision === 'presente' && regia_documento($active) === null)) {
            return $decision;
        }
        $previous = regia_documento($active) !== null ? $active : ($old['precedente'] ?? []);
        $packed = ['attiva' => $version, 'precedente' => $previous];
        if ($raw === null) {
            $inserted = $wpdb->query($wpdb->prepare(
                "INSERT IGNORE INTO {$wpdb->options} (option_name, option_value, autoload) VALUES (%s, %s, 'no')",
                REGIA_RELEASES, maybe_serialize($packed)
            ));
            if ($inserted === false) {
                throw new RuntimeException('salvataggio', 503);
            }
            if ($inserted === 1) {
                wp_cache_delete('notoptions', 'options');
                wp_cache_delete(REGIA_RELEASES, 'options');
                return 'pubblicata';
            }
        } else {
            $changed = $wpdb->query($wpdb->prepare(
                "UPDATE {$wpdb->options} SET option_value = %s
                 WHERE option_name = %s AND SHA2(option_value, 256) = %s",
                maybe_serialize($packed), REGIA_RELEASES, hash('sha256', $raw)
            ));
            if ($changed === false) {
                throw new RuntimeException('salvataggio', 503);
            }
            if ($changed === 1) {
                wp_cache_delete(REGIA_RELEASES, 'options');
                return 'pubblicata';
            }
        }
    }
    throw new RuntimeException('aggiornamento concorrente', 503);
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
$method = $_SERVER['REQUEST_METHOD'] ?? '';
$operation = $_GET['operazione'] ?? '';
if (!is_string($operation)) {
    regia_message(400, 'Richiesta non valida.');
}

if ($operation === 'stato' && $method === 'GET') {
    [$sha, $html] = regia_corrente();
    header('Content-Type: application/json; charset=UTF-8');
    echo wp_json_encode(['pagina' => 'regia-commerciale-v2', 'pronta' => $html !== null, 'sha256' => $sha]);
    exit;
}
// Recupero ripetibile del solo documento autorizzato nel codice del sito.
if ($operation === 'ripristina' && $method === 'POST') {
    if (($_SERVER['CONTENT_TYPE'] ?? '') !== 'application/gzip' ||
        (int)($_SERVER['CONTENT_LENGTH'] ?? 0) > REGIA_RECOVERY_SIZE + 1024) {
        regia_message(415, 'Formato di ripristino non valido.');
    }
    $wire = file_get_contents('php://input', false, null, 0, REGIA_RECOVERY_SIZE + 1025);
    $html = is_string($wire) && strlen($wire) <= REGIA_RECOVERY_SIZE + 1024 ? @gzdecode($wire, REGIA_RECOVERY_SIZE + 1) : false;
    if (!is_string($html) || strlen($html) !== REGIA_RECOVERY_SIZE || !hash_equals(REGIA_RECOVERY_SHA, hash('sha256', $html))) {
        regia_message(422, 'Versione non approvata.');
    }
    $version = ['sha' => REGIA_RECOVERY_SHA, 'size' => REGIA_RECOVERY_SIZE, 'gzip' => base64_encode(gzencode($html, 6))];
    update_option(REGIA_RECOVERY, $version, false);
    if (regia_documento(get_option(REGIA_RECOVERY, [])) !== $html) {
        regia_message(503, 'Ripristino non completato.');
    }
    header('Content-Type: application/json; charset=UTF-8');
    echo wp_json_encode(['pubblicata' => REGIA_RECOVERY_SHA]);
    exit;
}
if ($operation === 'pubblica' && $method === 'POST') {
    $sha = $_SERVER['HTTP_X_CAD3D_SHA256'] ?? '';
    $token = $_SERVER['HTTP_X_CAD3D_IDENTITA'] ?? '';
    if (!is_string($token) || $token === '' || !is_string($sha)) {
        regia_message(403, 'Autorizzazione richiesta.');
    }
    try {
        $identity = regia_identita($token, $sha, 'regia_jwk', time());
    } catch (Throwable $e) {
        regia_message($e->getCode() === 503 ? 503 : 403, 'Verifica della pubblicazione non riuscita.');
    }
    if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/gzip' ||
        (int)($_SERVER['CONTENT_LENGTH'] ?? 0) > REGIA_WIRE_LIMIT) {
        regia_message(415, 'Formato di rilascio non valido.');
    }
    $wire = file_get_contents('php://input', false, null, 0, REGIA_WIRE_LIMIT + 1);
    $html = is_string($wire) && strlen($wire) <= REGIA_WIRE_LIMIT ? @gzdecode($wire, REGIA_HTML_LIMIT + 1) : false;
    if (!is_string($html) || strlen($html) < 1 || strlen($html) > REGIA_HTML_LIMIT ||
        !hash_equals($sha, hash('sha256', $html))) {
        regia_message(422, 'Impronta del documento non valida.');
    }
    try {
        $outcome = regia_salva($identity + ['sha' => $sha, 'size' => strlen($html), 'gzip' => base64_encode($wire)]);
    } catch (Throwable $e) {
        regia_message(503, 'Aggiornamento non completato.');
    }
    $ok = in_array($outcome, ['pubblicata', 'presente'], true);
    status_header($ok || $outcome === 'superata' ? 200 : 409);
    header('Content-Type: application/json; charset=UTF-8');
    echo wp_json_encode(['esito' => $outcome, 'pubblicata' => $ok ? $sha : null]);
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
[, $html] = regia_corrente();
if ($html === null) {
    regia_message(503, 'Versione da ripristinare.');
}
header('Content-Security-Policy: default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; connect-src \'none\'; object-src \'none\'; base-uri \'none\'; frame-ancestors \'none\'; form-action \'none\'');
header('Content-Type: text/html; charset=UTF-8');
if ($method === 'GET') {
    echo $html;
}
