(()=>{
 const frame=$('#casFrame'),input=$('#casIn'),output=$('#casOut'),quick=$('#casQuick')
 const ops=['Calcola','Risolvi','Fattori','Espandi','Riduci','d/dx','∫ dx','Limite','≈ Dec','Grafico']
 const wide=matchMedia('(orientation:landscape) and (max-height:600px)')
 let op=0,worker,timer,ready=false,records=[],quickMode=wide.matches
 try{records=JSON.parse(localStorage.cas89history||'[]');if(!wide.matches&&localStorage.cas89view)quickMode=localStorage.cas89view==='quick'}catch{}
 function open(){
  quick.hidden=!quickMode;$('#casView').hidden=quickMode
  $('#casFlip').textContent=quickMode?'Originale':'Rapida'
  if(quickMode){input.focus({preventScroll:true});return}
  if(!frame.hasAttribute('src'))frame.src=frame.dataset.src
  frame.focus()
 }
 wide.addEventListener('change',()=>{
  quickMode=wide.matches
  try{if(!wide.matches)quickMode=localStorage.cas89view==='quick'}catch{}
  if(model===6)open()
 })
 window.openCas89=open
 $('#casFlip').onclick=()=>{quickMode=!quickMode;try{if(!wide.matches)localStorage.cas89view=quickMode?'quick':'original'}catch{}open()}
 function dialog(title){
  body.replaceChildren();out.textContent='';$('h2').textContent=title
  if(!dlg.open)dlg.showModal()
  dlg.scrollTop=0
 }
 $('#casHelp').onclick=()=>{
  dialog('CAS 89 · Guida')
  body.innerHTML='<p><b>Originale</b> · <a target="_blank" rel="noopener noreferrer" href="https://paul1909.github.io/cas-89/">CAS 89 di paul1909 ↗</a></p><p>F2 apre l’algebra, F3 il calcolo infinitesimale. Premi ◆ e poi ENTER per i decimali. Per un grafico usa ◆ F1, scrivi la funzione, conferma con ENTER e premi ◆ F3. Con ◆ F5 vedi la tabella.</p><p><b>Rapida</b> · Scegli un’operazione, scrivi la formula e premi ENTER. Usa x e i radianti. Risolvi cerca gli zeri della formula. Per il limite indica il punto dopo una virgola. Grafico apre G4 con la formula inserita. Le due modalità hanno cronologie separate.</p><p>Prova un esempio in modalità rapida</p>'
  for(const [i,s] of [[1,'x^2-5*x+6'],[2,'x^2-9'],[5,'sin(x)*x^2'],[6,'3*x^2'],[7,'sin(x)/x,0']]){
   const b=button(body,ops[i]+'   '+s,()=>{dlg.close();if(!quickMode)$('#casFlip').click();select(i);input.value=s;run()})
   b.style='display:block;width:100%;margin:5px 0;text-align:left'
  }
 }
 $('#casHist').onclick=()=>{
  dialog('Cronologia CAS')
  if(!records.length)body.textContent='Nessun calcolo in modalità rapida.'
  for(const [i,s,v] of records){
   const b=button(body,ops[i]+'   '+s+'  →  '+v,()=>{dlg.close();select(i);input.value=s;output.textContent=v;ready=true})
   b.style='display:block;margin:6px 0;overflow-wrap:anywhere;width:100%;text-align:left'
  }
 }
 function stop(){clearTimeout(timer);worker?.terminate();worker=null}
 function reset(){stop();ready=false;output.textContent='0'}
 function select(i){
  reset();op=i;$('#casLabel').textContent=ops[i]
  input.placeholder=i===7?'sin(x)/x,0':i===1?'x^2-4':'Inserisci una formula'
  Array.from($('#casOps').children).forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
 }
 function run(){
  const raw=input.value.trim()
  if(!raw)return
  reset()
  const s=raw.replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-').replaceAll('π','pi').replaceAll('√','sqrt').replace(/\bln\(/g,'log(')
  if(/[^0-9a-z+*/^()., =-]/i.test(s)||s.length>160||[...s.matchAll(/[a-z]+/gi)].some(([n])=>!['x','sin','cos','tan','asin','acos','atan','sqrt','log','abs','exp','pi','e'].includes(n))){output.textContent='Verifica la formula';return}
  if(op===9){try{compile(s,1);if(!window.graphAddCas(s))output.textContent='G4 · Sei curve già in uso'}catch{output.textContent='Verifica la formula'}return}
  output.textContent='Calcolo…'
  const fail=msg=>{stop();output.textContent=msg}
  try{worker=new Worker('algebra89.js?v=68')}catch{return fail('Calcolo non disponibile')}
  worker.onerror=()=>fail('Verifica la connessione')
  timer=setTimeout(()=>fail('Tempo scaduto'),15000)
  worker.onmessage=({data})=>{
   stop()
   if(!data.ok)return fail(data.msg)
   output.textContent=data.value;ready=true
   records.unshift([op,raw,data.value]);records=records.slice(0,30)
   try{localStorage.cas89history=JSON.stringify(records)}catch{}
  }
  worker.postMessage({s,op})
 }
 function key(k){
  if(k==='ENTER')return run()
  let a=input.selectionStart,b=input.selectionEnd
  if(k==='◂'||k==='▸'){let p=Math.max(0,a+(k==='◂'?-1:1));input.focus();input.setSelectionRange(p,p);return}
  if(k==='AC'){input.value='';reset();return}
  if(k==='⌫'){input.setRangeText('',a===b?Math.max(0,a-1):a,b,'end');reset();return}
  if(ready&&/^[+−×÷^]$/.test(k)){input.value='('+output.textContent+')';a=b=input.value.length}
  else if(ready){input.value='';a=b=0}
  reset()
  const add=['sin','cos','tan','ln','√'].includes(k)?k+'(':k==='x²'?'^2':k
  input.setRangeText(add,a,b,'end');input.scrollLeft=input.scrollWidth
 }
 ops.forEach((v,i)=>button($('#casOps'),v,()=>{select(i);if(input.value)run()}))
 'sin cos tan ln √ x x² ^ ( ) ◂ ▸ π ⌫ AC 7 8 9 ÷ , 4 5 6 × − 1 2 3 + = 0 . e Ans ENTER'.split(' ').forEach(k=>{
  const b=button($('#casPad'),k,()=>key(k==='Ans'?'('+(records[0]?.[2]||'0')+')':k),/^[0-9.]$/.test(k)?'num':['AC','⌫'].includes(k)?'warm':k==='ENTER'?'enter':'')
  if(k==='ENTER')b.style.fontSize='clamp(11px,3.3cqw,14px)'
  b.addEventListener('mousedown',e=>e.preventDefault())
 })
 input.oninput=reset
 document.addEventListener('keydown',e=>{
  if(model!==6||dlg.open||chooser.open||!quickMode||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.key==='Escape'){e.preventDefault();key('AC')}
  else if(e.key==='Enter'&&(e.target===input||e.target===document.body)){e.preventDefault();run()}
  else if(e.target!==input&&e.key.length===1&&e.key!==' '){e.preventDefault();input.focus();key(e.key)}
 })
 select(0);if(model===6)open()
})()
