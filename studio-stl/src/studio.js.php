<?php if (!defined('DEMO_DESIGNER_CLUB')) { http_response_code(404); exit; } ?>
import {origin, productUrl, readCatalog, readDrawing, resolveProduct, fetchText} from './?asset=catalogo.js';
import {readSTL} from './?asset=mesh.js';
import {createViewer} from './?asset=viewer.js';

const $=id=>document.getElementById(id);
let catalog, catalogPromise, selected, request, blobUrl, photoVersion=0, viewer, lookupVersion=0;
const toolOnly=new URLSearchParams(location.search).get('vista')==='estrazione';
document.body.classList.toggle('tool-only',toolOnly);
if(toolOnly)$('splitWindows').textContent='Apri catalogo a sinistra';
try { viewer=createViewer($('canvas')); } catch { viewer=null; }
const nf=new Intl.NumberFormat('it-IT',{maximumFractionDigits:2});
function status(text){$('status').textContent=text;}
function message(text){$('empty').textContent=text;$('empty').hidden=!text;}
function replaceOptions(select, items){select.replaceChildren(...items.map(([value,label])=>new Option(label,value)));}
function clearModel(){
  if(blobUrl) URL.revokeObjectURL(blobUrl);blobUrl=null;
  $('download').removeAttribute('href');$('download').setAttribute('aria-disabled','true');$('reset').disabled=true;
  $('filename').textContent='Nessun file selezionato';$('bounds').textContent='—';$('faces').textContent='—';$('gesture').hidden=true;
  viewer?.setModel(null);status('');$('proof').hidden=true;$('digest').textContent='';
}
function start(){
  request?.abort();request=new AbortController();clearModel();return request.signal;
}
async function ready(bytes, filename, source, signal){
  if(signal.aborted)return;
  const mesh=readSTL(bytes);
  viewer?.setModel(mesh);
  blobUrl=URL.createObjectURL(new Blob([mesh.bytes],{type:'model/stl'}));
  const link=$('download');link.href=blobUrl;link.download=filename;link.setAttribute('aria-disabled','false');
  $('filename').textContent=filename;$('bounds').textContent=mesh.size.map(x=>nf.format(x)).join(' × ')+' mm';
  $('faces').textContent=nf.format(mesh.triangles.length/9);$('reset').disabled=!viewer;$('gesture').hidden=!viewer;
  message(viewer?'':'WebGL non disponibile su questo dispositivo. Il file è pronto per il download.');
  status('Prova riuscita. Il browser ha ricevuto lo STL dal sito provvisorio.');
  $('originLink').href=source;$('originLink').textContent=source;
  $('payloadSize').textContent=nf.format(bytes.byteLength)+' byte';
  $('proof').hidden=false;
  try {
    const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
    if(!signal.aborted)$('digest').textContent=Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('');
  } catch { if(!signal.aborted)$('digest').textContent='Indisponibile in questo browser'; }
}
function showPhoto(mode='photo'){
  if(!selected)return;
  const version=++photoVersion;
  const isDrawing=mode==='drawing' && selected.drawing, url=isDrawing?selected.drawing:selected.photo;
  $('pic').setAttribute('aria-pressed',String(!isDrawing));$('drawing').setAttribute('aria-pressed',String(Boolean(isDrawing)));
  const img=$('photo');img.hidden=true;$('photoStatus').hidden=false;$('photoStatus').textContent='Caricamento immagine…';
  const candidate=new Image();candidate.referrerPolicy='no-referrer';
  candidate.onload=()=>{if(version!==photoVersion)return;img.src=candidate.src;img.alt=(isDrawing?'Disegno quotato':'Foto prodotto')+' · '+selected.code;img.hidden=false;$('photoStatus').hidden=true;};
  candidate.onerror=()=>{if(version===photoVersion)$('photoStatus').textContent='Immagine non disponibile.';};candidate.src=url;
}
async function selectVariant(v){
  const signal=start();selected=v;
  $('splitWindows').disabled=false;
  $('family').value=v.family.id;replaceOptions($('variant'),v.family.variants.map(item=>[item.code,item.label]));$('variant').value=v.code;
  $('source').value=productUrl(v.family.id);$('name').textContent=v.family.title;$('original').href=productUrl(v.family.id);$('original').hidden=false;
  $('drawing').disabled=!v.drawing;$('inputError').hidden=true;showPhoto();
  const address=new URL(location.href);address.searchParams.set('ref',v.code);history.replaceState(null,'',address);
  if(!v.meshRef){message('Tavola con STL non indicata');status('Per il codice '+v.code+' questa prova non ha una tavola STL da verificare. La recuperabilità del modello nel visualizzatore resta da verificare.');return;}
  message('Lettura dello STL dalla tavola…');
  try{
    const source=origin+'/dq3d/'+v.meshRef+'_DQ3D.html';
    const html=await fetchText(source,AbortSignal.any([signal,AbortSignal.timeout(30000)]));
    if(signal.aborted)return;
    await ready(readDrawing(html,v),v.code+'.stl',source,signal);
  }catch(e){if(!signal.aborted){message('Verifica non completata');status(e.message+' Riapri la scheda per riprovare.');}}
}
async function lookup(value){
  const version=++lookupVersion;
  $('inputError').hidden=true;
  try{
    if(!catalog){
      catalogPromise??=fetchText(origin+'/',AbortSignal.timeout(25000)).then(readCatalog).catch(e=>{catalogPromise=null;throw e;});
      catalog=await catalogPromise;
      if(version!==lookupVersion)return;
      replaceOptions($('family'),Array.from(catalog.families.values(),f=>[f.id,f.title]));
    }
    const sameFamilyLink=selected && value.trim()===productUrl(selected.family.id);
    await selectVariant(sameFamilyLink?selected:resolveProduct(value,catalog));
  }catch(e){if(version!==lookupVersion)return;$('inputError').textContent=e.message;$('inputError').hidden=false;if(!selected)message('Catalogo non disponibile. Riprova ad aprire la scheda.');}
}
$('splitWindows').onclick=()=>{
  if(!selected)return;
  const half=Math.floor(screen.availWidth/2), left=(screen.availLeft||0)+(toolOnly?0:half), top=screen.availTop||0;
  const url=toolOnly?new URL(productUrl(selected.family.id)):new URL(location.href);
  if(!toolOnly)url.searchParams.set('vista','estrazione');
  const popup=window.open('about:blank','_blank',`popup,width=${half},height=${screen.availHeight-55},left=${left},top=${top}`);
  if(popup){popup.opener=null;popup.location.replace(url.href);}
  else{status('Chrome ha bloccato la finestra. Puoi usare il collegamento Apri sito originale.');}
};
$('lookup').onsubmit=e=>{e.preventDefault();lookup($('source').value);};
$('family').onchange=()=>selectVariant(catalog.families.get($('family').value).variants[0]);
$('variant').onchange=()=>selectVariant(catalog.refs.get($('variant').value));
$('reset').onclick=()=>viewer?.home();$('pic').onclick=()=>showPhoto();$('drawing').onclick=()=>showPhoto('drawing');
const initial=new URLSearchParams(location.search).get('ref')||'111770';$('source').value=initial;lookup(initial);
