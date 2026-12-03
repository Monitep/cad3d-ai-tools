<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
define('CAD3D_REGIA_TEST', true);
require dirname(__DIR__, 2) . '/regia-commerciale/index.php';

$options = [];
function get_option(string $key, $default) { global $options; return $options[$key] ?? $default; }
function check(bool $ok, string $test) { if (!$ok) { throw new RuntimeException($test); } }
function version(string $html): array {
    return ['size'=>strlen($html), 'sha'=>hash('sha256',$html), 'gzip'=>base64_encode(gzencode($html))];
}
check(regia_corrente() === ['', null], 'Archivio vuoto');
$options[REGIA_RELEASES] = ['attiva'=>version('aggiornata'), 'precedente'=>version('precedente')];
check(regia_corrente()[1] === 'aggiornata','Selezione della versione attiva');
$options[REGIA_RELEASES]['attiva']['gzip'] = 'errore';
check(regia_corrente()[1] === 'precedente','Recupero della versione precedente');
if (isset($argv[1], $argv[2])) {
    $options = [];
    $wire = file_get_contents($argv[1]);
    $options[REGIA_OPTION] = ['sha'=>REGIA_SHA, 'gzip'=>base64_encode($wire)];
    check(hash('sha256',gzdecode($wire)) === REGIA_SHA && regia_corrente()[0] === $argv[2], 'Ricostruzione verificata della pagina');
}
echo "Archivio e recupero verificati.\n";
