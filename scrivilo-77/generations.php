<?php
// Scrivilo 77 stores one aggregate number. No user content or identifiers.
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, max-age=0');
header('X-Content-Type-Options: nosniff');

function result($status, $payload) {
    http_response_code($status);
    echo json_encode($payload);
    exit;
}
function current_total($path) {
    if (!is_file($path)) return 0;
    $raw = @file_get_contents($path);
    if ($raw === false || !preg_match('/\A[0-9]{1,15}\z/', $raw)) {
        throw new RuntimeException('count unavailable');
    }
    return (int)$raw;
}

$method = $_SERVER['REQUEST_METHOD'] ?? '';
$state = __DIR__ . '/.scrivilo77-total';
if ($method === 'GET') {
    try {
        result(200, ['total' => current_total($state)]);
    } catch (RuntimeException $e) {
        result(503, ['error' => 'temporarily unavailable']);
    }
}
if ($method !== 'POST') {
    header('Allow: GET, POST');
    result(405, ['error' => 'method not allowed']);
}
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (!in_array($origin, ['https://www.cad3d.expert', 'https://cad3d.expert'], true)
    || ($_SERVER['HTTP_X_SCRIVILO_EXPORT'] ?? '') !== '1') {
    result(403, ['error' => 'request not allowed']);
}

$lock = @fopen($state . '.lock', 'c');
if (!$lock || !flock($lock, LOCK_EX)) result(503, ['error' => 'temporarily unavailable']);
$status = 503;
$payload = ['error' => 'temporarily unavailable'];
$temp = null;
try {
    $next = current_total($state) + 1;
    // Rename under a separate lock so simultaneous readers always see a whole number.
    $temp = $state . '.' . bin2hex(random_bytes(8)) . '.tmp';
    $value = (string)$next;
    if (@file_put_contents($temp, $value) === strlen($value) && @rename($temp, $state)) {
        $status = 200;
        $payload = ['total' => $next];
    }
} catch (Throwable $e) {
    // A counter failure must not block downloads.
} finally {
    if ($temp !== null && is_file($temp)) @unlink($temp);
    flock($lock, LOCK_UN);
    fclose($lock);
}
result($status, $payload);
