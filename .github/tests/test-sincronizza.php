<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
define('ABSPATH', __DIR__ . '/');
require dirname(__DIR__,2) . '/regia-commerciale/sincronizza.php';

function wp_salt($scheme) { return 'solo-fixture-' . $scheme . '-sale-locale'; }
function ok(bool $test, string $msg): void { if (!$test) { throw new RuntimeException($msg); } }
function failExpected(callable $run): void {
    try { $run(); } catch (RuntimeException $e) { return; }
    throw new RuntimeException('Controllo negativo non riuscito.');
}
$sealed = regia_pull_sigilla('credenziale usata solo nel test', 'accesso-read');
ok(regia_pull_apri($sealed, 'accesso-read') === 'credenziale usata solo nel test', 'decrypt');
failExpected(fn()=>regia_pull_apri($sealed, 'altra-app'));
$wire=base64_decode($sealed); $wire[22]=chr(ord($wire[22])^1);
failExpected(fn()=>regia_pull_apri(base64_encode($wire), 'accesso-read'));

$release=str_repeat('1',40); $source=str_repeat('a',40); $next=str_repeat('b',40);
$html=isset($argv[1]) ? file_get_contents($argv[1]) : '<!doctype html><html><script id="crm-data" type="application/json">{"schema":1,"fatti":{"righe":[]}}</script></html>';
$m=['schema'=>1,'source_ref'=>'refs/heads/main','source_sha'=>$source,'file'=>REGIA_PULL_FILE,
    'size'=>strlen($html),'sha256'=>hash('sha256',$html)];
$slug='Example/Privato'; $log=[]; $alter=''; $etag='"somma"';
$fake=function ($path, $token, $limit, $raw=false, $ifnone='') use (&$log,&$alter,$m,$slug,$html,$release,$source,$next,$etag) {
    $log[]=$path; ok($token==='locale','unico token');
    if ($path==='repositories/'.REGIA_PULL_REPO) {
        $ret=['id'=>REGIA_PULL_REPO,'owner'=>['id'=>REGIA_PULL_OWNER],'private'=>$alter!=='pubblico','full_name'=>$slug];
    } else {
        $base='repos/'.$slug.'/';
        ok(strncmp($path,$base,strlen($base))===0, 'unico repository autorizzato');
        $p=substr($path,strlen($base));
        if ($p==='git/ref/heads/'.REGIA_PULL_BRANCH) {
            if ($ifnone===$etag) {return [304,'',$etag];}
            $ret=['ref'=>'refs/heads/'.REGIA_PULL_BRANCH,'object'=>['sha'=>$release]];
        } elseif ($p==='contents/manifest.json?ref='.$release) {
            $ret=$m; if ($alter==='digest') {$ret['sha256']=str_repeat('f',64);}
        } elseif ($p==='git/commits/'.$release) {
            $ret=['sha'=>$release,'parents'=>[['sha'=>$alter==='senza-fonte'?$next:$source]]];
        } elseif ($p==='git/ref/heads/main') {
            $ret=['object'=>['sha'=>$alter==='storia'?$next:$source]];
        } elseif (strpos($p,'compare/')===0) {
            $ret=['status'=>$alter==='storia'?'diverged':'behind'];
        } elseif ($p==='contents/'.REGIA_PULL_FILE.'?ref='.$release) {
            return [200,$alter==='errore-html'?'<html>errore</html>':$html,''];
        } else {throw new RuntimeException('Rotta inattesa: '.$p);}
    }
    return [200,json_encode($ret),$etag];
};
$v=regia_pull_scarica('locale',[],$fake);
ok(regia_pull_copia($v)===$html,'caricamento verificato');
$log=[];ok(regia_pull_scarica('locale',$v,$fake)===null && count($log)===2,'ETag');
$log=[];ok(regia_pull_scarica('locale',$v,$fake,true)===null && count($log)===6,'verifica file al cambio token');
foreach (['pubblico','digest','senza-fonte','storia','errore-html'] as $s) {
    $alter=$s; failExpected(fn()=>regia_pull_scarica('locale',[],$fake));
}
$alter='';$newer=$v;$newer['source_sha']=$next;$newer['release']=str_repeat('2',40);$newer['etag']='';
failExpected(fn()=>regia_pull_scarica('locale',$newer,$fake));
$corrupt=$v; $corrupt['gzip']='contenuto-guasto';
ok(regia_pull_scarica('locale',$corrupt,$fake)['sha256']===$m['sha256'], 'ripara copia locale con stesso SHA');
echo "OK: cifratura autenticata, repository privato, SHA sorgente, digest, ETag, file HTML e recupero.\n";
