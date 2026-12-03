<?php
declare(strict_types=1);

// Incluso solo dopo l'avvio di WordPress e il controllo del titolare.
if (!defined('ABSPATH')) { http_response_code(404); exit; }

const REGIA_APP_OPTION = 'cad3d_regia_github_app_v1';
const REGIA_APP_OWNER = 45095106;
const REGIA_APP_REPOSITORY = 1395818071;

function regia_app_page(string $step = ''): string {
    $query = ['operazione' => 'sincronizzazione'];
    if ($step !== '') { $query['regia_app_step'] = $step; }
    return add_query_arg($query, REGIA_URL);
}

function regia_app_configuration(): array {
    $app = get_option(REGIA_APP_OPTION, []);
    if (!is_array($app) || empty($app['app'])) { return []; }
    $installation = get_option('cad3d_regia_gh_install_' . $app['app'], 0);
    if (is_int($installation) || (is_string($installation) && preg_match('/\A[0-9]+\z/', $installation))) {
        if ((int) $installation > 0) { $app['installation'] = (int) $installation; }
    }
    return $app;
}

function regia_app_configured(): bool {
    return !empty(regia_app_configuration()['installation']);
}

function regia_app_owner(): void {
    $mail = strtolower(trim((string) wp_get_current_user()->user_email));
    if (!is_ssl() || !is_user_logged_in() || !current_user_can('manage_options')
        || !in_array(hash('sha256', $mail), REGIA_OWNER_MAIL_HASHES, true)) {
        throw new RuntimeException('Operazione riservata al titolare sul sito HTTPS.');
    }
}

// Il callback verifica l'amministratore, la stessa sessione WordPress, la fase e il consumo singolo.
function regia_app_state(string $phase, string $input = ''): string {
    $session = (string) wp_get_session_token();
    if ($session === '') { throw new RuntimeException('Riapri il pannello dopo aver effettuato l’accesso.'); }
    $key = 'cad3d_regia_st_' . hash('sha256', get_current_user_id() . '/' . $phase . '/' . $session);
    if ($input === '') {
        $state = bin2hex(random_bytes(32));
        $digest = hash('sha256', $state);
        set_transient($key, $digest, 3600);
        if (get_transient($key) !== $digest) { throw new RuntimeException('Impossibile salvare la richiesta. Riprova.'); }
        return $state;
    }
    $expected = get_transient($key);
    if (!preg_match('/\A[a-f0-9]{64}\z/', $input) || !is_string($expected)
        || !hash_equals($expected, hash('sha256', $input)) || !delete_transient($key)) {
        throw new RuntimeException('Questa richiesta è scaduta o appartiene a un’altra sessione. Riapri la sincronizzazione.');
    }
    return '';
}

function regia_app_request(string $method, string $path, string $bearer = '', ?array $body = null): array {
    $headers = ['Accept' => 'application/vnd.github+json', 'X-GitHub-Api-Version' => '2022-11-28',
                'User-Agent' => 'CAD3D-Expert-Regia'];
    if ($bearer !== '') { $headers['Authorization'] = 'Bearer ' . $bearer; }
    $args = ['method' => $method, 'headers' => $headers, 'timeout' => 12, 'redirection' => 0,
             'sslverify' => true, 'limit_response_size' => 131072];
    if ($body !== null) {
        $args['headers']['Content-Type'] = 'application/json';
        $args['body'] = wp_json_encode($body);
    }
    $res = wp_safe_remote_request('https://api.github.com' . $path, $args);
    $status = is_wp_error($res) ? 0 : (int) wp_remote_retrieve_response_code($res);
    if (!in_array($status, [200, 201], true)) {
        throw new RuntimeException($status === 404
            ? 'GitHub non trova l’App o il repository per questa installazione. Verifica la selezione su GitHub.'
            : 'Il collegamento a GitHub non è riuscito. Riprova dal pannello di sincronizzazione.');
    }
    $data = json_decode(wp_remote_retrieve_body($res), true);
    if (!is_array($data)) { throw new RuntimeException('Risposta GitHub non valida.'); }
    return $data;
}

function regia_app_permissions($scope): bool {
    if (!is_array($scope) || ($scope['contents'] ?? '') !== 'read') { return false; }
    foreach ($scope as $name => $level) {
        if (!in_array($name, ['contents', 'metadata'], true) || $level !== 'read') { return false; }
    }
    return true;
}

function regia_app_account($account): bool {
    return is_array($account) && ($account['id'] ?? null) === REGIA_APP_OWNER
        && ($account['type'] ?? '') === 'User' && strcasecmp((string) ($account['login'] ?? ''), 'Monitep') === 0;
}

function regia_app_b64(string $bytes): string {
    return rtrim(strtr(base64_encode($bytes), '+/', '-_'), '=');
}

function regia_app_jwt(int $id, string $pem): string {
    $now = time();
    $message = regia_app_b64('{"alg":"RS256","typ":"JWT"}') . '.'
        . regia_app_b64(wp_json_encode(['iat' => $now - 60, 'exp' => $now + 480, 'iss' => (string) $id]));
    if (!@openssl_sign($message, $signature, $pem, OPENSSL_ALGO_SHA256)) {
        throw new RuntimeException('La chiave dell’App non permette l’autenticazione. Ricollega GitHub.');
    }
    return $message . '.' . regia_app_b64($signature);
}

function regia_app_store_registration(string $code): array {
    if (!preg_match('/\A[A-Za-z0-9_-]{16,256}\z/', $code) || regia_app_configuration()) {
        throw new RuntimeException('Richiesta già utilizzata o non valida. Riprendi la configurazione dal pannello.');
    }
    $created = regia_app_request('POST', '/app-manifests/' . rawurlencode($code) . '/conversions');
    $id = $created['id'] ?? null;
    $pem = $created['pem'] ?? '';
    if (!is_int($id) || $id <= 0 || !is_string($pem) || !@openssl_pkey_get_private($pem)) {
        throw new RuntimeException('Registrazione incompleta. Verifica le tue GitHub Apps.');
    }
    $info = regia_app_request('GET', '/app', regia_app_jwt($id, $pem));
    $slug = $info['slug'] ?? '';
    if (($info['id'] ?? null) !== $id || !regia_app_account($info['owner'] ?? null)
        || !regia_app_permissions($info['permissions'] ?? null) || ($info['public'] ?? false) !== false
        || !is_string($slug) || !preg_match('/\A[a-z0-9][a-z0-9-]{0,99}\z/', $slug)) {
        throw new RuntimeException('Attesa un’App GitHub di Monitep con soli permessi di lettura sui contenuti.');
    }
    $app = ['app' => $id, 'slug' => $slug, 'key' => regia_pull_sigilla($pem, 'github-app-rsa:' . $id)];
    if (!add_option(REGIA_APP_OPTION, $app, '', false)) {
        throw new RuntimeException('Esiste già una registrazione. Riprendi quella presente nel pannello.');
    }
    return $app;
}

// Verifica l'installazione dell'account con la chiave dell'App e il repository tramite ID immutabile.
// L'installation_id eventualmente fornito dal browser non viene utilizzato.
function regia_app_credential(array $app): array {
    $id = (int) ($app['app'] ?? 0);
    $pem = regia_pull_apri((string) ($app['key'] ?? ''), 'github-app-rsa:' . $id);
    $jwt = regia_app_jwt($id, $pem);
    $installation = regia_app_request('GET', '/users/Monitep/installation', $jwt);
    $iid = $installation['id'] ?? null;
    if (!is_int($iid) || $iid < 1 || ($installation['app_id'] ?? null) !== $id
        || ($installation['target_id'] ?? null) !== REGIA_APP_OWNER || !regia_app_account($installation['account'] ?? null)
        || ($installation['repository_selection'] ?? '') !== 'selected' || !empty($installation['suspended_at'])
        || !regia_app_permissions($installation['permissions'] ?? null)
        || (isset($app['installation']) && $app['installation'] !== $iid)) {
        throw new RuntimeException('Verifica che l’App sia installata su Monitep, con repository selezionati e soli permessi di lettura.');
    }
    $grant = regia_app_request('POST', "/app/installations/$iid/access_tokens", $jwt,
        ['repository_ids' => [REGIA_APP_REPOSITORY], 'permissions' => ['contents' => 'read']]);
    $token = $grant['token'] ?? '';
    $expiry = strtotime((string) ($grant['expires_at'] ?? ''));
    if (!is_string($token) || !preg_match('/\A[!-~]{12,2048}\z/', $token) || !regia_app_permissions($grant['permissions'] ?? null)
        || $expiry === false || $expiry <= time() || $expiry > time() + 3900) {
        throw new RuntimeException('GitHub non ha rilasciato una credenziale temporanea di sola lettura.');
    }
    $allowed = regia_app_request('GET', '/installation/repositories?per_page=2', $token);
    $repo = $allowed['repositories'][0] ?? [];
    if (($allowed['total_count'] ?? null) !== 1 || count($allowed['repositories'] ?? []) !== 1
        || ($repo['id'] ?? null) !== REGIA_APP_REPOSITORY || ($repo['private'] ?? false) !== true
        || !regia_app_account($repo['owner'] ?? null)) {
        throw new RuntimeException('Il permesso temporaneo non corrisponde al repository privato previsto.');
    }
    return ['installation' => $iid, 'token' => $token];
}

function regia_app_token(): string {
    $app = regia_app_configuration();
    if (empty($app['installation'])) { throw new RuntimeException('Completa prima l’installazione della GitHub App.'); }
    return regia_app_credential($app)['token'];
}

function regia_app_verify_install(): void {
    $app = regia_app_configuration();
    if (!$app) { throw new RuntimeException('Registra prima la GitHub App.'); }
    $grant = regia_app_credential($app);
    if (regia_app_configuration() !== $app) { throw new RuntimeException('Configurazione cambiata. Riapri il pannello.'); }
    // L'attivazione non riscrive mai una chiave nel frattempo rimossa dal titolare.
    update_option('cad3d_regia_gh_install_' . $app['app'], $grant['installation'], false);
    if ((regia_app_configuration()['installation'] ?? null) !== $grant['installation']) { throw new RuntimeException('Salvataggio dell’installazione non riuscito.'); }
}

function regia_app_install_redirect(array $app): void {
    $url = 'https://github.com/apps/' . rawurlencode($app['slug']) . '/installations/new/permissions?'
         . 'suggested_target_id=' . REGIA_APP_OWNER . '&repository_ids%5B%5D=' . REGIA_APP_REPOSITORY
         . '&state=' . regia_app_state('install');
    wp_redirect($url, 303, 'CAD3D-Regia');
    exit;
}

function regia_app_post_button(string $step, string $title): void {
    echo '<form method="post" action="' . esc_url(regia_app_page($step)) . '">';
    wp_nonce_field('cad3d-regia-app:' . $step, 'regia_app_nonce', false);
    if ($step === 'scollega') {
        echo '<label><input type="checkbox" name="conferma" value="si" required> Rimuovi la chiave dal sito</label> ';
    }
    echo '<button type="submit">' . esc_html($title) . '</button></form>';
}

function regia_app_setup_form(): void {
    regia_app_owner();
    $app = regia_app_configuration();
    if (!$app) {
        echo '<p>Accedi a GitHub come Monitep. Conferma la creazione dell’App, poi l’installazione sul solo repository privato preselezionato.</p>';
        regia_app_post_button('avvia', 'Collega GitHub');
        return;
    }
    if (empty($app['installation'])) {
        echo '<p>App registrata. Completa l’installazione su GitHub. Se l’hai già confermata, verifica il collegamento.</p>';
        regia_app_post_button('installa', 'Completa installazione');
        regia_app_post_button('verifica', 'Verifica collegamento');
    } else {
        echo '<p>GitHub App collegata in sola lettura al repository privato della Regia.</p>';
    }
    echo '<details><summary>Gestisci collegamento App</summary><p>Per revocare l’installazione usa le '
       . '<a href="https://github.com/settings/installations" target="_blank" rel="noopener noreferrer">impostazioni GitHub</a>. '
       . 'Per iniziare una nuova registrazione puoi rimuovere la chiave da WordPress.</p>';
    regia_app_post_button('scollega', 'Scollega questa App dal sito');
    echo '</details>';
}

function regia_app_manifest_form(): void {
    $target = 'https://github.com/settings/apps/new?state=' . regia_app_state('manifest');
    $manifest = ['name' => 'CAD3D Regia ' . substr(bin2hex(random_bytes(5)), 0, 8),
        'url' => REGIA_URL, 'redirect_url' => regia_app_page('codice'), 'setup_url' => regia_app_page('rientro'),
        'public' => false, 'request_oauth_on_install' => false, 'default_permissions' => ['contents' => 'read'],
        'default_events' => [], 'hook_attributes' => ['active' => false, 'url' => REGIA_URL]];
    header("Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline'; form-action https://github.com; base-uri 'none'; frame-ancestors 'none'");
    header('Content-Type: text/html; charset=UTF-8');
    echo '<!doctype html><html lang="it"><meta charset="utf-8"><title>Collegamento a GitHub</title>'
        . '<form id="manifest" method="post" action="' . esc_url($target) . '">'
        . '<input type="hidden" name="manifest" value="' . esc_attr(wp_json_encode($manifest)) . '">'
        . '<button type="submit">Continua su GitHub</button></form><script>document.getElementById("manifest").submit()</script></html>';
    exit;
}

function regia_app_handle(): void {
    if (!isset($_GET['regia_app_step'])) { return; }
    regia_app_owner();
    $step = $_GET['regia_app_step'];
    $method = $_SERVER['REQUEST_METHOD'] ?? '';
    if ($method === 'POST' && is_string($step) && in_array($step, ['avvia','installa','verifica','scollega'], true)) {
        $nonce = $_POST['regia_app_nonce'] ?? '';
        if (!is_string($nonce) || !wp_verify_nonce(wp_unslash($nonce), 'cad3d-regia-app:' . $step)) {
            throw new RuntimeException('Sessione scaduta. Riapri la sincronizzazione dal pannello.');
        }
        $app = regia_app_configuration();
        if ($step === 'scollega') {
            if (($_POST['conferma'] ?? '') !== 'si') { throw new RuntimeException('Conferma la rimozione della chiave locale.'); }
            delete_option(REGIA_APP_OPTION);
            if (isset($app['app'])) { delete_option('cad3d_regia_gh_install_' . $app['app']); }
        } elseif ($step === 'verifica') {
            regia_app_verify_install();
            regia_pull_sync(true);
        } elseif ($app) {
            regia_app_install_redirect($app);
        } elseif ($step === 'avvia') {
            regia_app_manifest_form();
        } else {
            throw new RuntimeException('Riapri il collegamento a GitHub dal pannello.');
        }
    } elseif ($method === 'GET' && is_string($step) && in_array($step, ['codice','rientro'], true)) {
        $state = $_GET['state'] ?? '';
        if (!is_string($state) || $state === '') { throw new RuntimeException('Richiesta priva dello stato di conferma. Riprendi dal pannello.'); }
        regia_app_state($step === 'codice' ? 'manifest' : 'install', $state);
        if ($step === 'codice') {
            $code = $_GET['code'] ?? '';
            if (!is_string($code)) { throw new RuntimeException('Codice GitHub non valido.'); }
            regia_app_install_redirect(regia_app_store_registration($code));
        }
        regia_app_verify_install();
        regia_pull_sync(true);
    } else {
        throw new RuntimeException('Azione di collegamento non valida.');
    }
    wp_safe_redirect(regia_app_page(), 303);
    exit;
}
