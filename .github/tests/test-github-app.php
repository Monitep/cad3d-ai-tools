<?php
declare(strict_types=1);
// Test in memoria. Nessuna chiamata a GitHub e nessun dato professionale.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
const ABSPATH = '/test/';
const REGIA_URL = 'https://example.invalid/riservato/';
define('REGIA_OWNER_MAIL_HASHES', [hash('sha256','owner@example.invalid')]);
$options = $states = $history = [];
$mode = ''; $stateSession = 'session-A';
function ok(bool $pass, string $test): void { if (!$pass) { throw new Exception('Test fallito: '.$test); } }
function rejects(callable $fn, string $test): void {
    try { $fn(); } catch (RuntimeException $e) { return; }
    throw new Exception('Atteso rifiuto: '.$test);
}
function get_option($k,$d=false){return $GLOBALS['options'][$k]??$d;}
function add_option($k,$v,$reserved='',$auto=true){ok($auto===false,'non autoload');if(isset($GLOBALS['options'][$k]))return false;$GLOBALS['options'][$k]=$v;return true;}
function update_option($k,$v,$auto=null){$GLOBALS['options'][$k]=$v;return true;}
function delete_option($k){unset($GLOBALS['options'][$k]);return true;}
function get_transient($k){return $GLOBALS['states'][$k]??false;}
function set_transient($k,$v,$ttl){$GLOBALS['states'][$k]=$v;return true;}
function delete_transient($k){$old=isset($GLOBALS['states'][$k]);unset($GLOBALS['states'][$k]);return $old;}
function wp_get_session_token(){return $GLOBALS['stateSession'];}
function get_current_user_id(){return 1;}
function wp_get_current_user(){return (object)['user_email'=>'owner@example.invalid'];}
function is_user_logged_in(){return true;}
function is_ssl(){return true;}
function current_user_can($permission){return $GLOBALS['mode']!=='visitor' && $permission==='manage_options';}
function add_query_arg($q,$url){return $url.'?'.http_build_query($q);}
function wp_nonce_field($key,$name,$referer){echo '<input type="hidden" name="'.$name.'" value="nonce">';}
function wp_verify_nonce($nonce,$key){return $nonce==='nonce' && str_starts_with($key,'cad3d-regia-app:');}
function wp_unslash($v){return $v;}
function wp_json_encode($v){return json_encode($v);}
function esc_attr($v){return htmlspecialchars($v,ENT_QUOTES);}
function esc_html($v){return htmlspecialchars($v,ENT_QUOTES);}
function esc_url($v){return htmlspecialchars($v,ENT_QUOTES);}
function wp_salt($purpose){return hash('sha256','SALTS-DEL-TEST-'.$purpose);}
function wp_remote_retrieve_response_code($r){return $r['status'];}
function wp_remote_retrieve_body($r){return $r['body'];}
function is_wp_error($r){return false;}
require dirname(__DIR__,2).'/regia-commerciale/github-app.php';
if (file_exists(dirname(__DIR__,2).'/regia-commerciale/sincronizza.php')) {
    require_once dirname(__DIR__,2).'/regia-commerciale/sincronizza.php';
} else {
    function regia_pull_sigilla(string $valore,string $scopo):string {
        $iv=random_bytes(12);$k=hash('sha256',wp_salt('auth').$scopo,true);
        $c=openssl_encrypt($valore,'aes-256-gcm',$k,OPENSSL_RAW_DATA,$iv,$tag);
        return base64_encode($iv.$tag.$c);
    }
    function regia_pull_apri(string $codice,string $scopo):string {
        $x=base64_decode($codice);$k=hash('sha256',wp_salt('auth').$scopo,true);
        $plain=openssl_decrypt(substr($x,28),'aes-256-gcm',$k,OPENSSL_RAW_DATA,substr($x,0,12),substr($x,12,16));
        if(!is_string($plain))throw new RuntimeException('cifratura');
        return $plain;
    }
}
$key=openssl_pkey_new(['private_key_type'=>OPENSSL_KEYTYPE_RSA,'private_key_bits'=>2048]);
if(!$key||!openssl_pkey_export($key,$pem))throw new Exception('RSA test');
function wp_safe_remote_request($url,$params){
    global $history,$mode,$key,$pem;
    ok($params['redirection']===0 && $params['sslverify']===true,'nessun redirect e TLS');
    ok(str_starts_with($url,'https://api.github.com/'),'origine attendibile');
    $path=substr($url,strlen('https://api.github.com'));$history[]=[$params['method'],$path];
    $owner=['id'=>REGIA_APP_OWNER,'login'=>'Monitep','type'=>'User'];
    $perms=['contents'=>'read','metadata'=>'read'];
    $status=200;
    if(str_starts_with($path,'/app-manifests/')){
        ok(!isset($params['headers']['Authorization']) && $params['method']==='POST','conversione senza token');
        return ['status'=>201,'body'=>json_encode(['id'=>77,'pem'=>$pem,'webhook_secret'=>'UNUSED-WEBHOOK','client_secret'=>'UNUSED-OAUTH'])];
    }
    if(!str_starts_with($path,'/installation/repositories')){
        [$head,$claim,$sig]=explode('.',substr($params['headers']['Authorization'],7));
        $decoded=json_decode(base64_decode(strtr($claim,'-_','+/')),true);
        ok($decoded['iss']==='77' && $decoded['exp']-time()<=600 && $decoded['iat']<=time(),'JWT claims');
        ok(openssl_verify("$head.$claim",base64_decode(strtr($sig,'-_','+/')),openssl_pkey_get_details($key)['key'],OPENSSL_ALGO_SHA256)===1,'JWT firma');
    }
    if($path==='/app'){
        $data=['id'=>77,'slug'=>'cad3d-regia-test','owner'=>$owner,'permissions'=>$perms];
        if($mode==='wrong_owner_registration')$data['owner']['id']++;
        if($mode==='public_registration')$data['public']=true;
        if($mode==='write_registration')$data['permissions']['contents']='write';
    }elseif($path==='/users/Monitep/installation'){
        $data=['id'=>909,'app_id'=>77,'target_id'=>REGIA_APP_OWNER,'account'=>$owner,'repository_selection'=>'selected','permissions'=>$perms,'suspended_at'=>null];
        if($mode==='all_repos')$data['repository_selection']='all';
        if($mode==='wrong_owner_install')$data['target_id']++;
        if($mode==='extra_scope')$data['permissions']['issues']='write';
        if($mode==='revoked')$status=404;
        if($mode==='suspended')$data['suspended_at']='2026-01-01';
        if($mode==='redirect')$status=302;
    }elseif($path==='/app/installations/909/access_tokens'){
        ok(json_decode($params['body'],true)===['repository_ids'=>[REGIA_APP_REPOSITORY],'permissions'=>['contents'=>'read']],'scope esplicito');
        $data=['token'=>'temporary-mock-value','expires_at'=>gmdate('c',time()+3600),'permissions'=>$perms];$status=201;
        if($mode==='bad_expiry')$data['expires_at']=gmdate('c',time()+7200);
    }elseif($path==='/installation/repositories?per_page=2'){
        ok($params['headers']['Authorization']==='Bearer temporary-mock-value','identità installazione');
        $data=['total_count'=>1,'repositories'=>[['id'=>REGIA_APP_REPOSITORY,'private'=>true,'owner'=>$owner]]];
        if($mode==='wrong_repo')$data['repositories'][0]['id']++;
        if($mode==='multiple_repos')$data['total_count']=2;
        if($mode==='transferred')$data['repositories'][0]['owner']['id']++;
        if($mode==='public_repo')$data['repositories'][0]['private']=false;
    }else{throw new Exception('Endpoint imprevisto');}
    return ['status'=>$status,'body'=>json_encode($data)];
}
$mode='visitor';rejects('regia_app_owner','visitatore');$mode='';regia_app_owner();
$state=regia_app_state('manifest');$stateSession='session-B';
rejects(fn()=>regia_app_state('manifest',$state),'altra sessione');$stateSession='session-A';
rejects(fn()=>regia_app_state('install',$state),'altra fase');regia_app_state('manifest',$state);
rejects(fn()=>regia_app_state('manifest',$state),'state riutilizzato');
$_SERVER['REQUEST_METHOD']='POST';$_GET=['regia_app_step'=>'avvia'];$_POST=[];rejects('regia_app_handle','manca nonce');
$_SERVER['REQUEST_METHOD']='GET';$_GET=['regia_app_step'=>'rientro','installation_id'=>'909'];rejects('regia_app_handle','callback contraffatto');
ok(!$history,'nessuna rete prima di autorizzazione confermata');
foreach(['wrong_owner_registration','public_registration','write_registration']as $mode){
    rejects(fn()=>regia_app_store_registration(str_repeat('a',32)),$mode);
    ok(!regia_app_configuration(),'registrazione rigettata senza salvare dati');
}
$mode='';$app=regia_app_store_registration(str_repeat('b',32));
ok(!str_contains(json_encode($options),'PRIVATE KEY') && !str_contains(json_encode($options),'UNUSED-'),'chiave cifrata, altri segreti scartati');
ok(!regia_app_configured(),'non attiva prima della verifica');
rejects(fn()=>regia_app_store_registration(str_repeat('c',32)),'registrazione concorrente');
foreach(['all_repos','wrong_owner_install','extra_scope','revoked','suspended','redirect','bad_expiry','wrong_repo','multiple_repos','transferred','public_repo'] as $mode){
    rejects('regia_app_verify_install',$mode);ok(!regia_app_configured(),'nessuna attivazione dopo errore');
}
$mode='';regia_app_verify_install();ok(regia_app_configured(),'attivazione');
ok(regia_app_token()==='temporary-mock-value','token corretto');ok(!str_contains(json_encode($options),'temporary-mock-value'),'token solo in memoria');
$mode='revoked';rejects('regia_app_token','revoca dopo connessione');
$mode='';ob_start();regia_app_setup_form();$form=ob_get_clean();ok(!str_contains($form,'temporary-mock-value')&&!str_contains($form,'PRIVATE KEY'),'form senza segreti');
echo "OK: sessione, nonce, callback, JWT, permessi, repository e proprietario immutabili, revoca, scope, cifratura e ripresa (HTTP simulato).\n";
