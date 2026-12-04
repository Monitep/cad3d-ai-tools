<?php
declare(strict_types=1);
header('Cache-Control: no-store, private, max-age=0');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https://plasticprongs.pages.dev; connect-src 'self' https://plasticprongs.pages.dev; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
$dir = rtrim(dirname($_SERVER['SCRIPT_NAME']), '/') . '/';
session_name('DC_STL_DEMO');
ini_set('session.use_strict_mode', '1');
session_set_cookie_params(['lifetime'=>0,'path'=>$dir,'secure'=>!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off','httponly'=>true,'samesite'=>'Strict']);
session_start();
$now = time();
$authorized = isset($_SESSION['valid_until']) && $_SESSION['valid_until'] > $now;
$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['logout'])) {
    $_SESSION = [];
    session_destroy();
    header('Location: ' . $dir, true, 303);
    exit;
}
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['code'])) {
    $code = is_string($_POST['code']) ? strtoupper(trim($_POST['code'])) : '';
    if (strlen($code) <= 64 && password_verify($code, '$2y$12$BN9jrGJQVoOVsvvutmTu/OiRap9Uygk8INTj8YtjlFhEq11XRiX.u')) {
        session_regenerate_id(true);
        $_SESSION['valid_until'] = $now + 7200;
        $query = [];
        if (isset($_GET['ref']) && is_string($_GET['ref']) && ctype_digit($_GET['ref'])) $query['ref'] = $_GET['ref'];
        if (($_GET['vista'] ?? '') === 'estrazione') $query['vista'] = 'estrazione';
        header('Location: ' . $dir . ($query ? '?' . http_build_query($query) : ''), true, 303);
        exit;
    }
    http_response_code(403);
    $error = 'Codice non riconosciuto. Riprova.';
}
if (!$authorized) {
    session_write_close();
    if (isset($_GET['asset'])) { http_response_code(401); exit; }
    ?>
<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Demo riservata · Designer Club</title>
<style>*{box-sizing:border-box}body{margin:0;background:#112c40;color:#eff8fa;font:16px/1.5 system-ui,sans-serif;min-height:100vh;display:grid;place-items:center;padding:20px}main{width:min(100%,440px);padding:clamp(23px,5vw,44px);border:1px solid #547485;border-radius:12px;background:#19394c}b{color:#8fdae0}h1{font-size:2rem;line-height:1.13;letter-spacing:-.04em;margin:28px 0 7px}p{margin:0 0 22px;color:#d4e5e9}label{display:block;font-weight:650}input,button{width:100%;font:inherit;padding:12px 14px;border:0;border-radius:6px;margin-top:8px}button{background:#96e6e9;color:#0c2d3d;font-weight:700;cursor:pointer}small{display:block;color:#ffdbbe;margin-top:10px}</style>
</head><body><main><b>CAD3D.Expert</b><h1>Demo Designer Club</h1><p>Verifica dello STL nel catalogo web provvisorio.</p><form method="post"><label for="code">Codice di accesso</label><input id="code" name="code" type="password" maxlength="64" required autocomplete="off" spellcheck="false"><button>Accedi alla demo</button><?php if ($error) echo '<small role="alert">' . $error . '</small>'; ?></form></main></body></html>
    <?php exit;
}
$_SESSION['valid_until'] = $now + 7200;
session_write_close();
define('DEMO_DESIGNER_CLUB', true);
$assets = ['studio.js'=>'text/javascript','catalogo.js'=>'text/javascript','mesh.js'=>'text/javascript','viewer.js'=>'text/javascript','studio.css'=>'text/css'];
if (isset($_GET['asset'])) {
    $name = $_GET['asset'];
    if (!is_string($name) || !isset($assets[$name])) { http_response_code(404); exit; }
    header('Content-Type: ' . $assets[$name] . '; charset=utf-8');
    require __DIR__ . '/src/' . $name . '.php';
    exit;
}
header('Content-Type: text/html; charset=utf-8');
require __DIR__ . '/src/demo.php';
