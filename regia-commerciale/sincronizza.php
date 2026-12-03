<?php
declare(strict_types=1);

// Modulo incluso soltanto dal portale WordPress. Non è un endpoint pubblico.
if (!defined('ABSPATH')) {
    http_response_code(404);
    exit;
}
const REGIA_PULL_REPO = 1395818071;
const REGIA_PULL_OWNER = 45095106;
const REGIA_PULL_BRANCH = 'regia-pubblicata';
const REGIA_PULL_FILE = 'Dashboard-CAD3D.html';
const REGIA_PULL_MAX = 16777216;
const REGIA_PULL_CACHE = 'cad3d_regia_pull_documenti_v1';
const REGIA_PULL_CRED = 'cad3d_regia_pull_accesso_v1';
const REGIA_PULL_TTL = 'cad3d_regia_pull_verifica_v1';

function regia_pull_sigilla(string $valore, string $scopo): string {
    $key = hash_hkdf('sha256', wp_salt('auth') . wp_salt('secure_auth'), 32, 'cad3d-regia-pull-v1/' . $scopo);
    $iv = random_bytes(12);
    $cipher = openssl_encrypt($valore, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag, $scopo, 16);
    if ($cipher === false) {
        throw new RuntimeException('Protezione della credenziale non disponibile.');
    }
    return base64_encode($iv . $tag . $cipher);
}

function regia_pull_apri(string $codice, string $scopo): string {
    $data = base64_decode($codice, true);
    if ($data === false || strlen($data) <= 28) {
        throw new RuntimeException('Credenziale da riconfigurare.');
    }
    $key = hash_hkdf('sha256', wp_salt('auth') . wp_salt('secure_auth'), 32, 'cad3d-regia-pull-v1/' . $scopo);
    $value = openssl_decrypt(substr($data, 28), 'aes-256-gcm', $key, OPENSSL_RAW_DATA,
                             substr($data, 0, 12), substr($data, 12, 16), $scopo);
    if ($value === false) { throw new RuntimeException('Credenziale da riconfigurare.'); }
    return $value;
}

function regia_pull_autorizzato(): bool {
    if (!is_ssl() || !is_user_logged_in() || !current_user_can('manage_options')) { return false; }
    $mail = strtolower(trim((string)wp_get_current_user()->user_email));
    return in_array(hash('sha256', $mail), REGIA_OWNER_MAIL_HASHES, true);
}

function regia_pull_api(string $path, string $token, int $limite, bool $raw = false, string $etag = ''): array {
    $headers = ['Authorization' => 'Bearer ' . $token, 'User-Agent' => 'CAD3D-CRM-Reader',
                'X-GitHub-Api-Version' => '2022-11-28',
                'Accept' => $raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json'];
    if ($etag !== '' && preg_match('/\A(?:W\/)?"[A-Za-z0-9._:-]{1,160}"\z/', $etag)) {
        $headers['If-None-Match'] = $etag;
    }
    // Path costruiti solo da elementi verificati; mai usare download_url o seguire redirect con la credenziale.
    $response = wp_safe_remote_get('https://api.github.com/' . $path, [
        'headers' => $headers, 'timeout' => 6, 'redirection' => 0, 'sslverify' => true,
        'limit_response_size' => $limite + 1,
    ]);
    if (is_wp_error($response)) { throw new RuntimeException('GitHub non raggiungibile.'); }
    $status = wp_remote_retrieve_response_code($response);
    if ($status === 304 && $etag !== '') { return [304, '', $etag]; }
    if ($status !== 200) { throw new RuntimeException('GitHub non ha confermato il permesso o la release (HTTP ' . (int)$status . ').'); }
    $body = wp_remote_retrieve_body($response);
    if (!is_string($body) || strlen($body) > $limite) { throw new RuntimeException('Risposta GitHub incompleta.'); }
    $tag = wp_remote_retrieve_header($response, 'etag');
    return [200, $body, is_string($tag) ? $tag : ''];
}

function regia_pull_json(string $body): array {
    $value = json_decode($body, true, 64);
    if (!is_array($value)) { throw new RuntimeException('Formato della risposta inatteso.'); }
    return $value;
}

function regia_pull_sha($sha): bool {
    return is_string($sha) && preg_match('/\A[0-9a-f]{40}\z/', $sha) === 1;
}

function regia_pull_html(string $html, array $m): void {
    if (($m['schema'] ?? null) !== 1 || ($m['source_ref'] ?? '') !== 'refs/heads/main' ||
        !regia_pull_sha($m['source_sha'] ?? null) || ($m['file'] ?? '') !== REGIA_PULL_FILE ||
        !is_int($m['size'] ?? null) || $m['size'] !== strlen($html) || $m['size'] > REGIA_PULL_MAX ||
        !is_string($m['sha256'] ?? null) || !hash_equals(hash('sha256', $html), $m['sha256'])) {
        throw new RuntimeException('Impronta o manifest della dashboard non validi.');
    }
    $marker = '<script id="crm-data" type="application/json">';
    $start = strpos($html, $marker);
    if ($start === false || strncmp(strtolower(ltrim(substr($html, 0, 64))), '<!doctype html>', 15) !== 0 ||
        substr(strtolower(rtrim(substr($html, -40))), -7) !== '</html>') {
        throw new RuntimeException('Documento HTML non riconosciuto.');
    }
    $start += strlen($marker);
    $end = strpos($html, '</script>', $start);
    if ($end === false) { throw new RuntimeException('Dati della dashboard incompleti.'); }
    $data = regia_pull_json(substr($html, $start, $end - $start));
    if (($data['schema'] ?? null) !== 1 || !is_array($data['fatti']['righe'] ?? null)) {
        throw new RuntimeException('Schema della dashboard non riconosciuto.');
    }
}

function regia_pull_copia($version): ?string {
    if (!is_array($version) || !is_int($version['size'] ?? null) || $version['size'] < 1 ||
        $version['size'] > REGIA_PULL_MAX || !is_string($version['gzip'] ?? null) || !is_string($version['sha256'] ?? null)) {
        return null;
    }
    $wire = base64_decode($version['gzip'], true);
    $html = $wire !== false ? @gzdecode($wire, $version['size'] + 1) : false;
    return is_string($html) && strlen($html) === $version['size'] && hash_equals($version['sha256'], hash('sha256', $html)) ? $html : null;
}

function regia_pull_corrente(): array {
    $state = get_option(REGIA_PULL_CACHE, []);
    if (is_array($state)) {
        foreach (['attiva','precedente'] as $name) {
            $version = $state[$name] ?? [];
            $html = regia_pull_copia($version);
            if ($html !== null) { return [$version['sha256'], $html]; }
        }
    }
    return ['', null];
}

// Tutte le letture del documento sono ancorate al medesimo commit immutabile.
function regia_pull_scarica(string $token, array $active, callable $api, bool $verifica_file = false): ?array {
    [, $body] = $api('repositories/' . REGIA_PULL_REPO, $token, 65536);
    $repo = regia_pull_json($body);
    $name = $repo['full_name'] ?? '';
    if (($repo['id'] ?? null) !== REGIA_PULL_REPO || ($repo['owner']['id'] ?? null) !== REGIA_PULL_OWNER ||
        ($repo['private'] ?? null) !== true || !is_string($name) ||
        preg_match('~\A[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+\z~', $name) !== 1) {
        throw new RuntimeException('La credenziale non identifica la memoria privata.');
    }
    $base = 'repos/' . $name . '/';
    $valid = regia_pull_copia($active) !== null;
    [$code, $body, $etag] = $api($base . 'git/ref/heads/' . REGIA_PULL_BRANCH, $token, 16384, false,
                                 $valid && !$verifica_file ? ($active['etag'] ?? '') : '');
    if ($code === 304) { return null; }
    $ref = regia_pull_json($body);
    $release = $ref['object']['sha'] ?? null;
    if (($ref['ref'] ?? '') !== 'refs/heads/' . REGIA_PULL_BRANCH || !regia_pull_sha($release)) {
        throw new RuntimeException('Ramo di distribuzione non valido.');
    }
    if (!$verifica_file && $valid && $release === ($active['release'] ?? '')) { return null; }
    [, $body] = $api($base . 'contents/manifest.json?ref=' . $release, $token, 8192, true);
    $manifest = regia_pull_json($body);
    $source = $manifest['source_sha'] ?? null;
    if (!regia_pull_sha($source) || ($manifest['file'] ?? '') !== REGIA_PULL_FILE ||
        !is_int($manifest['size'] ?? null) || $manifest['size'] < 1 || $manifest['size'] > REGIA_PULL_MAX) {
        throw new RuntimeException('Manifest di distribuzione non valido.');
    }
    [, $body] = $api($base . 'git/commits/' . $release, $token, 131072);
    $commit = regia_pull_json($body);
    $parents = $commit['parents'] ?? [];
    $last = is_array($parents) && $parents ? end($parents) : [];
    if (($commit['sha'] ?? '') !== $release || !is_array($last) || ($last['sha'] ?? '') !== $source) {
        throw new RuntimeException('Il rilascio non è legato alla revisione indicata.');
    }
    [, $body] = $api($base . 'git/ref/heads/main', $token, 16384);
    $main = regia_pull_json($body)['object']['sha'] ?? null;
    if (!regia_pull_sha($main)) { throw new RuntimeException('Revisione di main non verificabile.'); }
    $is_ancestor = static function(string $a, string $b) use ($api, $base, $token): bool {
        if ($a === $b) { return true; }
        // La seconda pagina della compare non include i diff dei file.
        [, $body] = $api($base . 'compare/' . $a . '...' . $b . '?per_page=1&page=2', $token, 262144);
        return (regia_pull_json($body)['status'] ?? '') === 'ahead';
    };
    if (!$is_ancestor($source, $main)) { throw new RuntimeException('La sorgente non appartiene alla storia di main.'); }
    $old_source = $active['source_sha'] ?? '';
    if (regia_pull_sha($old_source) && (!$is_ancestor($old_source, $source) ||
        ($old_source === $source && ($active['sha256'] ?? '') !== ($manifest['sha256'] ?? '')))) {
        throw new RuntimeException('La release non avanza rispetto alla versione già presente.');
    }
    [, $html] = $api($base . 'contents/' . REGIA_PULL_FILE . '?ref=' . $release, $token, $manifest['size'], true);
    regia_pull_html($html, $manifest);
    if ($valid && $release === ($active['release'] ?? '')) { return null; }
    $gzip = gzencode($html, 6);
    if ($gzip === false) { throw new RuntimeException('Copia locale non disponibile.'); }
    return ['sha256' => $manifest['sha256'], 'size' => $manifest['size'], 'source_sha' => $source,
            'release' => $release, 'etag' => $etag, 'gzip' => base64_encode($gzip), 'al' => time()];
}

function regia_pull_aggiorna(string $token, bool $verifica_file = false): void {
    global $wpdb;
    $name = REGIA_PULL_CACHE;
    $raw = $wpdb->get_var($wpdb->prepare("SELECT option_value FROM {$wpdb->options} WHERE option_name=%s", $name));
    if ($wpdb->last_error) { throw new RuntimeException('Archivio temporaneamente indisponibile.'); }
    $state = $raw === null ? [] : maybe_unserialize($raw);
    if (!is_array($state)) { throw new RuntimeException('Archivio della regia da verificare.'); }
    $active = $state['attiva'] ?? [];
    $new = regia_pull_scarica($token, $active, 'regia_pull_api', $verifica_file);
    if ($new === null) { return; }
    $before = regia_pull_copia($active) !== null ? $active : ($state['precedente'] ?? []);
    $packed = maybe_serialize(['attiva' => $new, 'precedente' => $before]);
    if ($raw === null) {
        $ok = $wpdb->query($wpdb->prepare(
            "INSERT IGNORE INTO {$wpdb->options} (option_name,option_value,autoload) VALUES (%s,%s,'no')", $name, $packed));
    } else {
        $ok = $wpdb->query($wpdb->prepare(
            "UPDATE {$wpdb->options} SET option_value=%s WHERE option_name=%s AND SHA2(option_value,256)=%s",
            $packed, $name, hash('sha256', $raw)));
    }
    if ($ok === false) { throw new RuntimeException('La versione precedente è ancora disponibile.'); }
    if ($ok === 0) {
        // Un altro accesso ha aggiornato lo stato mentre GitHub rispondeva. Non sovrascriverlo.
        throw new RuntimeException('Aggiornamento parallelo rilevato. Riaprire le impostazioni.');
    }
    wp_cache_delete('notoptions', 'options');
    wp_cache_delete($name, 'options');
}

function regia_pull_sync(bool $force = false): bool {
    if (!regia_pull_autorizzato()) { return false; }
    if (!$force && get_transient(REGIA_PULL_TTL) !== false) { return false; }
    $app = function_exists('regia_app_configured') && regia_app_configured();
    $sealed = get_option(REGIA_PULL_CRED, '');
    if (!$app && (!is_string($sealed) || $sealed === '')) { return false; }
    set_transient(REGIA_PULL_TTL, 'in corso', 300);
    try {
        $token = $app ? regia_app_token() : regia_pull_apri($sealed, 'accesso-read');
        regia_pull_aggiorna($token);
        set_transient(REGIA_PULL_TTL, 'verificata', 300);
        return true;
    } catch (Throwable $e) {
        // Non salvare gli errori degli adapter, che potrebbero contenere dati della richiesta.
        set_transient(REGIA_PULL_TTL, 'da riprovare', 300);
        if ($force) { throw new RuntimeException('Aggiornamento non completato. Verificare permessi e disponibilità del ramo privato.'); }
        return false;
    }
}

if (is_readable(__DIR__ . '/github-app.php')) {
    require_once __DIR__ . '/github-app.php';
}

function regia_pull_impostazioni(): void {
    if (!regia_pull_autorizzato()) { status_header(403); exit('Accesso riservato.'); }
    $method = $_SERVER['REQUEST_METHOD'] ?? '';
    if (!in_array($method, ['GET','POST'], true)) { status_header(405); exit; }
    // L’estensione App gestisce il proprio nonce/state e, quando necessario, il passaggio a GitHub.
    $url = REGIA_URL . '?operazione=sincronizzazione';
    try {
        if (function_exists('regia_app_handle')) { regia_app_handle(); }
    } catch (Throwable $e) {
        status_header(400);
        header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
        header('Content-Type: text/html; charset=UTF-8');
        echo '<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">';
        echo '<title>Riprendi il collegamento</title><h1>Collegamento GitHub da completare</h1>';
        echo '<p>La sessione può essere scaduta o l’autorizzazione può essere ancora da confermare. Riapri le impostazioni e riprendi dalla registrazione già presente.</p>';
        echo '<p><a href="' . esc_url($url) . '">Torna alle impostazioni di sincronizzazione</a></p></html>';
        exit;
    }
    $message = '';
    if ($method === 'POST') {
        $nonce = $_POST['regia_nonce'] ?? '';
        if (!is_string($nonce) || !wp_verify_nonce(wp_unslash($nonce), 'regia-pull-config')) {
            status_header(403); exit('La sessione è scaduta. Riaprire le impostazioni.');
        }
        $act = $_POST['regia_azione'] ?? '';
        try {
            if ($act === 'salva') {
                $value = $_POST['regia_credenziale'] ?? '';
                $token = is_string($value) ? trim(wp_unslash($value)) : '';
                if (!preg_match('/\Agithub_pat_[A-Za-z0-9_]{20,250}\z/', $token)) {
                    throw new RuntimeException('Inserire un token GitHub fine-grained valido.');
                }
                $sealed = regia_pull_sigilla($token, 'accesso-read');
                regia_pull_aggiorna($token, true);
                update_option(REGIA_PULL_CRED, $sealed, false);
                if (get_option(REGIA_PULL_CRED, '') !== $sealed) {
                    throw new RuntimeException('Impossibile salvare la credenziale.');
                }
                set_transient(REGIA_PULL_TTL, 'verificata', 300);
            } elseif ($act === 'verifica') {
                if (!regia_pull_sync(true)) { throw new RuntimeException('Collegare prima il repository.'); }
            } elseif ($act === 'rimuovi') {
                delete_option(REGIA_PULL_CRED);
                delete_transient(REGIA_PULL_TTL);
            } else {
                status_header(400); exit('Operazione non valida.');
            }
            wp_safe_redirect($url . '&aggiornata=1', 303);
            exit;
        } catch (RuntimeException $e) {
            // Le funzioni pull sollevano soltanto messaggi locali. Non esporre risposte API o eccezioni esterne.
            $message = $act === 'salva'
                ? 'Collegamento non completato. Verificare che il token sia fine-grained, autorizzato per Contents in lettura e che la release sia disponibile.'
                : 'Verifica non completata. Controllare il collegamento e riprovare.';
        } catch (Throwable $e) {
            $message = 'Impostazione non completata. Riaprire la pagina per riprovare.';
        }
    } elseif (($_GET['aggiornata'] ?? '') === '1') {
        $message = 'Impostazioni aggiornate.';
    }
    header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
    header('Content-Type: text/html; charset=UTF-8');
    $pat = (bool)get_option(REGIA_PULL_CRED, '');
    $app = function_exists('regia_app_configured') && regia_app_configured();
    $state = get_transient(REGIA_PULL_TTL);
    $last = get_option(REGIA_PULL_CACHE, [])['attiva']['al'] ?? null;
    $form = static function(string $action, string $label) use ($url): void {
        echo '<form method="post" action="' . esc_url($url) . '">';
        wp_nonce_field('regia-pull-config', 'regia_nonce', false);
        echo '<input type="hidden" name="regia_azione" value="' . esc_attr($action) . '"><button>' . esc_html($label) . '</button></form>';
    };
    echo '<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">';
    echo '<title>Sincronizzazione della regia · CAD3D.Expert</title><style>body{font:1rem/1.5 system-ui;color:#172f42;background:#f4f7f8;margin:0}main{max-width:40rem;margin:5vh auto;padding:1.6rem;background:white;border-radius:12px}a{color:#184e79}button,input{font:inherit;padding:.55rem .85rem}button{background:#193f57;color:white;border:0;border-radius:.3rem;cursor:pointer}form{margin:.8rem 0}input[type=password]{box-sizing:border-box;width:100%;margin:.3rem 0 .7rem}details{border-top:1px solid #d5dfe6;margin-top:1.2rem;padding-top:.9rem}summary{cursor:pointer}h1{line-height:1.15}</style><main>';
    echo '<a href="' . esc_url(REGIA_URL) . '">Torna alla dashboard</a><h1>Sincronizzazione della regia</h1>';
    if ($message !== '') { echo '<p role="status">' . esc_html($message) . '</p>'; }
    if ($app || $pat) {
        echo '<p>Fonte collegata tramite ' . ($app ? 'GitHub App' : 'token di sola lettura') . '. Alla prima apertura autorizzata dopo cinque minuti viene verificata la revisione disponibile.</p>';
        if (is_int($last)) { echo '<p>Ultima versione acquisita il ' . esc_html(wp_date('d/m/Y H:i', $last)) . '.</p>'; }
        if ($state === 'da riprovare') { echo '<p>Ultimo controllo da ripetere. La versione precedente resta disponibile.</p>'; }
        $form('verifica', 'Verifica adesso');
    }
    if (function_exists('regia_app_setup_form')) {
        try { regia_app_setup_form(); }
        catch (Throwable $e) { echo '<p>Impostazioni dell’App temporaneamente indisponibili. Riapri questa pagina per riprendere.</p>'; }
    }
    echo '<details' . (!$app && !$pat && !function_exists('regia_app_setup_form') ? ' open' : '') . '><summary>Token GitHub di sola lettura</summary>';
    echo '<p>In GitHub crea un token fine-grained per il solo repository della memoria professionale. Imposta <strong>Contents</strong> su <strong>Read-only</strong>. Inseriscilo qui per ' . ($pat ? 'sostituire il token esistente' : 'collegare la dashboard') . '.</p>';
    echo '<p><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">Crea il token su GitHub</a></p>';
    echo '<form method="post" autocomplete="off" action="' . esc_url($url) . '">';
    wp_nonce_field('regia-pull-config', 'regia_nonce', false);
    echo '<input type="hidden" name="regia_azione" value="salva"><label>Token fine-grained<input type="password" name="regia_credenziale" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="261" required></label><button>Verifica e salva il token</button></form>';
    if ($pat) { $form('rimuovi', 'Rimuovi il token da questo sito'); }
    echo '</details></main></html>';
    exit;
}
