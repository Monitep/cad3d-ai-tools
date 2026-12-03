<?php
declare(strict_types=1);
// Eseguire esclusivamente da CLI. Il codice non avvia WordPress né pubblica dati.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
define('CAD3D_REGIA_TEST', true);
require dirname(__DIR__, 2) . '/regia-commerciale/index.php';

function check(bool $ok, string $test): void {
    if (!$ok) { throw new RuntimeException($test); }
}
function b64u(string $v): string { return rtrim(strtr(base64_encode($v), '+/', '-_'), '='); }
function signedClaims(array $claims, $key): string {
    $data = b64u(json_encode(['kid' => 'prova','alg' => 'RS256'])) . '.' . b64u(json_encode($claims));
    check(openssl_sign($data, $sig, $key, OPENSSL_ALGO_SHA256), 'firma locale');
    return $data . '.' . b64u($sig);
}
function mustReject(callable $fn): void {
    try { $fn(); } catch (RuntimeException $e) { return; }
    throw new RuntimeException('Controllo negativo non riuscito.');
}

$key = openssl_pkey_new(['private_key_type'=>OPENSSL_KEYTYPE_RSA, 'private_key_bits'=>2048]);
$rsa = openssl_pkey_get_details($key)['rsa'];
$jwks = fn(string $kid): array => ['kty'=>'RSA','kid'=>$kid,'n'=>b64u($rsa['n']),'e'=>b64u($rsa['e'])];
$now = time();
$sha = hash('sha256','documento privato di prova');
$claims = [
    'aud'=>REGIA_URL . '#sha256=' . $sha,'iss'=>REGIA_ISSUER,'sub'=>'repo:proprietario@45095106/memoria@1395818071:environment:regia-commerciale',
    'repository_owner'=>'proprietario','repository_owner_id'=>'45095106','repository'=>'proprietario/memoria',
    'repository_id'=>'1395818071','repository_visibility'=>'private','ref'=>'refs/heads/main','ref_type'=>'branch',
    'environment'=>'regia-commerciale','event_name'=>'push','workflow_ref'=>'proprietario/memoria'.REGIA_WORKFLOW,
    'sha'=>str_repeat('c',40),'workflow_sha'=>str_repeat('c',40),'run_number'=>'17','run_id'=>'8202',
    'iat'=>$now-10,'nbf'=>$now-10,'exp'=>$now+290,
];
$token = signedClaims($claims,$key);
$meta = regia_identita($token,$sha,$jwks,$now);
check($meta['run']===17 && $meta['commit']===$claims['sha'], 'claim firmati');
mustReject(fn()=>regia_identita($token,str_repeat('1',64),$jwks,$now));
foreach (['ref'=>'refs/heads/campagna','repository_id'=>'1','environment'=>'staging',
          'workflow_ref'=>'altro/workflow@refs/heads/main','exp'=>$now-1,'event_name'=>'pull_request'] as $name=>$wrong) {
    $bad=$claims;
    $bad[$name]=$wrong;
    mustReject(fn()=>regia_identita(signedClaims($bad,$key),$sha,$jwks,$now));
}
$badSig=explode('.',$token);
$signature=regia_b64url($badSig[2]); $signature[0]=chr(ord($signature[0])^1);
$badSig[2]=b64u($signature);
mustReject(fn()=>regia_identita(implode('.',$badSig),$sha,$jwks,$now));

// Simulazione delle primitive atomiche dell'Options API usate dal portale.
class FakeWpDb {
    public $options = 'wp_options';
    public $last_error = '';
    public $value = null;
    public $race = null;
    public function prepare($sql, ...$args) { return [trim($sql),$args]; }
    public function get_var($request) { return $this->value; }
    public function query($request) {
        [$sql,$args] = $request;
        if ($this->race !== null) {
            $newer = $this->race; $this->race = null;
            $this->value = serialize($newer);
        }
        if (strpos($sql,'INSERT IGNORE') === 0) {
            if ($this->value !== null) { return 0; }
            $this->value=$args[1]; return 1;
        }
        if (strpos($sql,'UPDATE') === 0 && hash('sha256',$this->value)===$args[2]) {
            $this->value=$args[0]; return 1;
        }
        return 0;
    }
}
function wp_cache_delete($key,$group) { return true; }
function maybe_serialize($value) { return serialize($value); }
function maybe_unserialize($value) { return unserialize($value, ['allowed_classes'=>false]); }
function get_option($name,$default) {
    global $wpdb,$legacy;
    if ($name===REGIA_RELEASES && $wpdb->value!==null) { return maybe_unserialize($wpdb->value); }
    return $name===REGIA_OPTION && $legacy!==null ? $legacy : $default;
}
function version(int $run,string $html): array {
    return ['run'=>$run,'run_id'=>'id'.$run,'commit'=>sha1((string)$run),'sha'=>hash('sha256',$html),
        'size'=>strlen($html),'gzip'=>base64_encode(gzencode($html))];
}
$wpdb=new FakeWpDb();
$legacy=null;
$v1=version(20,'prima'); $v2=version(21,'seconda'); $v3=version(22,'terza');
check(regia_salva($v1)==='pubblicata','inizializzazione');
check(regia_salva($v1)==='presente','retry');
check(regia_salva($v2)==='pubblicata' && regia_corrente()[1]==='seconda','release nuova');
check(regia_salva($v1)==='superata','downgrade');
check(regia_salva(version(21,'diversa'))==='conflitto','digest discordante');
$stored=maybe_unserialize($wpdb->value);
$stored['attiva']['gzip']='guasta';
$wpdb->value=serialize($stored);
check(regia_corrente()[1]==='prima','fallback su precedente');
check(regia_salva($v2)==='pubblicata' && regia_corrente()[1]==='seconda','ripristino idempotente');
$wpdb->value=null;
$wpdb->race=['attiva'=>$v3,'precedente'=>$v2];
check(regia_salva($v1)==='superata' && regia_corrente()[1]==='terza','due publisher al primo rilascio');
$wpdb->race=['attiva'=>version(24,'ultima'),'precedente'=>$v3];
check(regia_salva(version(23,'obsoleta'))==='superata' && regia_corrente()[1]==='ultima','aggiornamenti concorrenti');
if (isset($argv[1])) {
    $wpdb->value=null;
    $legacy=['sha'=>REGIA_SHA,'gzip'=>base64_encode(file_get_contents($argv[1]))];
    $html = gzdecode(file_get_contents($argv[1]));
    check(hash('sha256', $html)===REGIA_SHA && regia_corrente()[0]===hash('sha256',regia_aggiorna_interfaccia($html)),'documento originale e interfaccia aggiornata');
}
echo "OK: identità, digest, validità, ordinamento, aggiornamento condizionato e recupero.\n";
