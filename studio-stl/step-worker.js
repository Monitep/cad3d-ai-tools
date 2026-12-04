// OpenCascade viene caricato solo quando l'utente sceglie uno STEP.
const base='https://cdn.jsdelivr.net/npm/occt-import-js@0.0.23/dist/';
async function verified(name, sha) {
  const res=await fetch(base+name,{credentials:'omit',referrerPolicy:'no-referrer'});
  if(!res.ok) throw new Error('Impossibile caricare il convertitore STEP.');
  const raw=await res.arrayBuffer();
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',raw));
  if(Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')!==sha) throw new Error('Verifica del convertitore STEP fallita.');
  return raw;
}
self.onmessage=async({data})=>{
  try{
    const [js,wasm,{stepToSTL}]=await Promise.all([
      verified('occt-import-js.js','3fb44ce11d00611f9b3f3c5775d520ebab48930c1f08279b7b1316f05f0d3379'),
      verified('occt-import-js.wasm','33391fc9d94ea5c869a6718488bf0a9a464222bac9bdc764dfe1690cef281952'),
      import('./mesh.js')
    ]);
    const url=URL.createObjectURL(new Blob([js],{type:'text/javascript'}));
    try { importScripts(url); } finally { URL.revokeObjectURL(url); }
    const occt=await self.occtimportjs({wasmBinary:new Uint8Array(wasm)});
    const model=occt.ReadStepFile(new Uint8Array(data),{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:.05,angularDeflection:.3});
    const bytes=stepToSTL(model);self.postMessage({bytes},[bytes]);
  }catch(e){self.postMessage({error:e.message||'Conversione STEP fallita.'});}
};
