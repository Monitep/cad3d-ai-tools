import {origin, productUrl, readCatalog, readDrawing, resolveProduct, fetchText} from './catalogo.js';
import {readSTL} from './mesh.js';
import {createViewer} from './viewer.js';

const $=id=>document.getElementById(id);
let catalog, catalogPromise, selected, request, worker, blobUrl, sourceFolder=[], matches=[], photoVersion=0, viewer, lookupVersion=0;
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
  viewer?.setModel(null);status('');
}
function start(){
  request?.abort();worker?.terminate();worker=null;request=new AbortController();clearModel();return request.signal;
}
function ready(bytes, filename, source, signal){
  if(signal.aborted)return;
  const mesh=readSTL(bytes);
  viewer?.setModel(mesh);
  blobUrl=URL.createObjectURL(new Blob([mesh.bytes],{type:'model/stl'}));
  const link=$('download');link.href=blobUrl;link.download=filename;link.setAttribute('aria-disabled','false');
  $('filename').textContent=filename;$('bounds').textContent=mesh.size.map(x=>nf.format(x)).join(' × ')+' mm';
  $('faces').textContent=nf.format(mesh.triangles.length/9);$('reset').disabled=!viewer;$('gesture').hidden=!viewer;
  message(viewer?'':'WebGL non disponibile su questo dispositivo. Il file è pronto per il download.');
  status(source);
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
function listMatches(){
  const code=selected?.code;
  const pattern=code && new RegExp('(?:^|[^0-9])'+code+'(?![0-9])');
  matches=pattern?sourceFolder.filter(f=>pattern.test(f.name)).sort((a,b)=>a.name.localeCompare(b.name,'it',{numeric:true})): [];
  $('matchesBox').hidden=!matches.length;
  replaceOptions($('matches'),[['','Seleziona un file…'],...matches.map((f,i)=>[i,f.webkitRelativePath||f.name])]);
}
function missing(text){
  message('STL non disponibile nella scheda');status(text);$('localBox').open=true;
  if(matches.length===1) openLocal(matches[0]);
  else if(matches.length>1) status(text+' Scegli la revisione tra i file corrispondenti.');
}
async function selectVariant(v){
  const signal=start();selected=v;
  $('splitWindows').disabled=false;
  $('family').value=v.family.id;replaceOptions($('variant'),v.family.variants.map(item=>[item.code,item.label]));$('variant').value=v.code;
  $('source').value=productUrl(v.family.id);$('name').textContent=v.family.title;$('original').href=productUrl(v.family.id);$('original').hidden=false;
  $('drawing').disabled=!v.drawing;$('inputError').hidden=true;showPhoto();listMatches();
  const address=new URL(location.href);address.searchParams.set('ref',v.code);history.replaceState(null,'',address);
  if(!v.meshRef){missing('Il catalogo non indica una tavola con STL per il codice '+v.code+'. Puoi aprire il CAD locale.');return;}
  message('Lettura dello STL dalla tavola…');
  try{
    const html=await fetchText(origin+'/dq3d/'+v.meshRef+'_DQ3D.html',signal);
    if(signal.aborted)return;
    ready(readDrawing(html,v),v.code+'.stl','STL della tavola Designer Club · coordinate originali in millimetri.',signal);
  }catch(e){if(!signal.aborted)missing(e.message+' Puoi riprovare ad aprire la scheda o scegliere un file locale.');}
}
async function openLocal(file){
  if(!file)return;
  const signal=start(), isStep=/\.(stp|step)$/i.test(file.name);
  if(!isStep&&!/\.stl$/i.test(file.name)){message('Formato non supportato');status('Scegli un file STL, STEP o STP.');return;}
  message(isStep?'Conversione dello STEP in millimetri…':'Lettura dello STL…');
  try{
    if(file.size>128e6)throw new Error('Il file supera il limite di 128 MB.');
    let bytes=await file.arrayBuffer();if(signal.aborted)return;
    if(isStep){
      const task=new Worker('./step-worker.js');worker=task;
      try{
        bytes=await new Promise((resolve,reject)=>{
          signal.addEventListener('abort',()=>reject(new DOMException('Annullato','AbortError')),{once:true});
          task.onmessage=({data})=>data.error?reject(new Error(data.error)):resolve(data.bytes);
          task.onerror=()=>reject(new Error('Il convertitore STEP non è disponibile.'));
          task.postMessage(bytes,[bytes]);
        });
      }finally{task.terminate();if(worker===task)worker=null;}
    }
    ready(bytes,file.name.replace(/\.[^.]+$/,'.stl'),isStep?'STEP locale convertito in millimetri · deviazione lineare 0,05 mm.':'STL locale · coordinate interpretate in millimetri.',signal);
  }catch(e){if(!signal.aborted){message('Apertura del file fallita');status(e.message);}}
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
  }catch(e){if(version!==lookupVersion)return;$('inputError').textContent=e.message;$('inputError').hidden=false;if(!selected)message('Catalogo non disponibile. Riprova o apri un file locale.');}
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
$('localFile').onchange=e=>{const file=e.target.files[0];e.target.value='';openLocal(file);};
$('localDir').onchange=e=>{
  sourceFolder=Array.from(e.target.files).filter(f=>/\.(stl|step|stp)$/i.test(f.name));listMatches();
  $('dirStatus').textContent=nf.format(sourceFolder.length)+' file CAD indicizzati · '+matches.length+' per questo articolo.';
  if(!blobUrl && matches.length===1)openLocal(matches[0]);
};
$('matches').onchange=e=>{if(e.target.value!=='')openLocal(matches[Number(e.target.value)]);};
const initial=new URLSearchParams(location.search).get('ref')||'111770';$('source').value=initial;lookup(initial);
