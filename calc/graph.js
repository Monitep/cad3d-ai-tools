(()=>{
const canvas=$('canvas'),ctx=canvas.getContext('2d'),colors=['#53f5c2','#ffa05b','#a399ff','#ff79ae','#70cbff','#ffe56a']
let unit='RAD',curves=['2sin(x)','0.18x^2-2'],hidden=[],functions=[],active=0,cx=0,cy=0,scale=0,W,H,trace=false,px=0,markers=[],area=null,frame=0
try{let state=JSON.parse(localStorage.calcG4);if(state.curves?.length){curves=state.curves;unit=state.unit}}catch{}
const X=x=>(x-cx)*scale+W/2,Y=y=>H/2-(y-cy)*scale,xAt=u=>(u-W/2)/scale+cx,yAt=v=>cy+(H/2-v)/scale,short=x=>Math.abs(x)<1e-14?"0":Number(x.toPrecision(7)).toString()
function info(t){$('#info').textContent=t}
function update(){
 functions=curves.map((s,i)=>{
 let el=$('#curves').children[i].querySelector('input');el.setCustomValidity('')
 if(!s.trim()||hidden[i])return null
 try{
 if(!/^[a-zA-Z0-9π×÷−√²³+*^!%() .,/_-]+$/.test(s)||/random/i.test(s))throw Error()
 let f=compile(s,unit==='RAD'?1:Math.PI/(unit==='GRAD'?200:180))
 if(![1.123,0,-1.123,3,10].some(x=>{try{f({x});return true}catch{return false}}))throw Error() 
 return t=>{try{let v=f({x:t});return typeof v==='number'&&Number.isFinite(v)?v:NaN}catch{return NaN}}
 }catch{el.setCustomValidity('Formula da controllare');return null}
 })
 try{localStorage.calcG4=JSON.stringify({curves,unit})}catch{}
 markers=[];area=null
 info(functions[active]?'Seleziona un’analisi per f'+(active+1)+'(x).':hidden[active]?'Curva nascosta. Tocca il suo nome per mostrarla.':'Controlla la funzione di x.')
 draw()
}
function editor(){
 $('#curves').replaceChildren();$('#unit').textContent=unit
 curves.forEach((s,i)=>{
 let r=document.createElement('div');r.className='curve'+(i===active?' active':'')+(hidden[i]?' off':'');r.style.setProperty('--line',colors[i]);$('#curves').append(r)
 let label=button(r,'f'+(i+1),()=>{if(active===i||hidden[i])hidden[i]=!hidden[i];active=i;editor()});label.title='Seleziona o mostra/nascondi'
 let field=document.createElement('input');field.value=s;field.maxLength=150;field.autocomplete='off';field.spellcheck=false;field.placeholder='es. cos(x)';field.setAttribute('aria-label','Funzione '+(i+1));r.append(field)
 field.onfocus=()=>{active=i;hidden[i]=false;for(let row of $('#curves').children)row.classList.toggle('active',row===r);r.classList.remove('off');update()}
 field.oninput=()=>{curves[i]=field.value;update()}
 field.onkeydown=e=>{if(e.key==='Enter')field.blur()}
 button(r,'×',()=>{curves.splice(i,1);hidden.splice(i,1);if(!curves.length)curves.push('');active=Math.max(0,i-1);editor()}).title='Rimuovi'
 })
 update()
}
function resize(){
 if(model!==3)return
 let r=canvas.getBoundingClientRect();if(!r.width||!r.height)return
 let d=Math.min(3,window.devicePixelRatio||1);W=r.width;H=r.height;canvas.width=W*d;canvas.height=H*d;ctx.setTransform(d,0,0,d,0,0);if(!scale)scale=Math.min(W/12,H/8);draw()
}
function draw(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(model===3&&W)paint()})}
function paint(){
 ctx.fillStyle='#090f18';ctx.fillRect(0,0,W,H);ctx.font='11px monospace'
 let raw=55/scale,p=10**Math.floor(Math.log10(raw)),step=[1,2,5,10].find(n=>n*p>=raw)*p
 function line(u,v,z,w,c,width=1){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(z,w);ctx.stroke()}
 for(let div of [4,1]){
 let a=step/div,col=div>1?'#121e2c':'#233248'
 for(let i=Math.ceil(xAt(0)/a),j=0;j<W*div/50+3;j++,i++){
 let x=i*a,u=X(x);line(u,0,u,H,col);if(div===1&&i){ctx.fillStyle='#8396ac';ctx.fillText(short(x),u+4,Math.min(H-8,Math.max(14,Y(0)+15)))}
 }
 for(let i=Math.ceil(yAt(H)/a),j=0;j<H*div/50+3;j++,i++){
 let y=i*a,v=Y(y);line(0,v,W,v,col);if(div===1&&i){ctx.fillStyle='#8396ac';ctx.fillText(short(y),Math.min(W-45,Math.max(5,X(0)+5)),v-4)}
 }}
 line(X(0),0,X(0),H,'#5d728a');line(0,Y(0),W,Y(0),'#5d728a')
 functions.forEach((f,i)=>{
 if(!f)return
 ctx.beginPath();let prev=NaN
 for(let u=0;u<=W;u+=1){let x=xAt(u),y=f(x),v=Y(y)
 if(area&&active===i&&x>=area[0]&&x<=area[1]){ctx.fillStyle=colors[i]+'49';ctx.fillRect(u,Y(0),1.2,v-Y(0))}
 if(Number.isFinite(v)){if(!Number.isFinite(prev)||Math.abs(v-prev)>H*1.5)ctx.moveTo(u,v);else ctx.lineTo(u,v)}
 prev=v
 }
 ctx.strokeStyle=colors[i];ctx.lineWidth=active===i?2.7:2;ctx.shadowColor=colors[i]+'77';ctx.shadowBlur=6;ctx.stroke();ctx.shadowBlur=0
 })
 function dot(x,y,c){ctx.beginPath();ctx.arc(X(x),Y(y),5,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.stroke()}
 for(let [x,y] of markers)dot(x,y,colors[active])
 let t='x ∈ ['+short(xAt(0))+', '+short(xAt(W))+']'
 if(trace&&functions[active]){
 let f=functions[active],y=f(px),h=.00001*Math.max(1,Math.abs(px)),s=(f(px+h)-f(px-h))/(2*h)
 line(X(px),0,X(px),H,'#d7e8ff99');t='x '+short(px)
 if(Number.isFinite(y)){dot(px,y,colors[active]);t+='   y '+short(y)+'   dy/dx '+short(s)
 if(Number.isFinite(s)) {ctx.setLineDash([6,5]);line(0,Y(y+s*(xAt(0)-px)),W,Y(y+s*(xAt(W)-px)),'#fff9');ctx.setLineDash([])}
 }else t+='   y non definita'
 }
 $('#coords').textContent=t
}
function zoom(k,u=W/2,v=H/2){
 let x=xAt(u),y=yAt(v);scale=Math.min(1e6,Math.max(.001,scale*k));cx+=x-xAt(u);cy+=y-yAt(v);draw()
}
let points=new Map()
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,[e.offsetX,e.offsetY]);if(trace){px=xAt(e.offsetX);draw()}}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>points.delete(e.pointerId)
canvas.onpointermove=e=>{
 let old=points.get(e.pointerId),u=e.offsetX,v=e.offsetY
 if(!old){if(trace&&e.pointerType==='mouse'){px=xAt(u);draw()}return}
 if(points.size===2){
 let [a,b]=[...points].find(([id])=>id!==e.pointerId)[1];zoom(Math.hypot(u-a,v-b)/Math.max(1,Math.hypot(old[0]-a,old[1]-b)),(a+u)/2,(b+v)/2)
 }else if(trace)px=xAt(u);else{cx-=(u-old[0])/scale;cy+=(v-old[1])/scale}
 points.set(e.pointerId,[u,v]);draw()
}
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),e.offsetX,e.offsetY)}
$('#plus').onclick=()=>zoom(1.5);$('#minus').onclick=()=>zoom(1/1.5)
$('#reset').onclick=()=>{cx=cy=px=0;scale=0;resize()}
$('#trace').onclick=()=>{trace=!trace;px=cx;$('#trace').classList.toggle('sel',trace);info(trace?'Trascina per leggere il punto e la tangente.':'Trascina il grafico per spostarti.');draw()}
$('#unit').onclick=()=>{unit=unit==='RAD'?'DEG':'RAD';editor()}
$('#full').onclick=()=>{let on=document.body.classList.toggle('expanded');$('#full').textContent=on?'↙ Riduci':'⛶ Espandi'}
$('#add').onclick=()=>{if(curves.length>=6)return info('Massimo sei curve.');active=curves.push('')-1;editor();$('#curves').lastChild.querySelector('input').focus()}
$('#from').onclick=()=>{if(!exp.value)return info('Prima digita una formula con x sulla calcolatrice scientifica.');curves[active]=exp.value;hidden[active]=false;unit=angle==='GRAD'?'GRAD':angle;editor()}
$('#save').onclick=()=>{paint();let a=document.createElement('a');a.download='CALC-grafico.png';a.href=canvas.toDataURL();a.click()}
$('#help').onclick=()=>{dlg.showModal();$('h2').textContent='Grafica G4';body.replaceChildren();out.textContent='Scrivi una funzione di x come sin(x), x^2, sqrt(x) o ln(x). log(x) indica il logaritmo naturale, log10(x) quello decimale.\n\nTocca una formula per selezionarla. Tocca il nome della curva selezionata per nasconderla. Incroci confronta con le altre curve visibili.\n\nTrascina e usa due dita o la rotella per lo zoom. Punto attiva la tangente.\n\nLe analisi sono numeriche e possono perdere soluzioni ravvicinate, punti singolari o di tangenza. L’area è l’integrale con segno.'}
function analyze(kind){
 let f=functions[active];if(!f)return info('Seleziona una funzione valida.')
 markers=[];area=null
 let others=kind==='meet'?functions.filter((g,i)=>g&&i!==active):[()=>0]
 if(!others.length)return info('Mostra almeno due curve.')
 let h=.01/scale
 for(let g of others){
 let d=kind==='peak'?x=>(f(x+h)-f(x-h))/(2*h):x=>f(x)-g(x)
 let l=xAt(0),a=d(l),before=NaN
 function add(x){let y=f(x);if(Number.isFinite(y)&&Math.abs(d(x))<1e-7&&markers.every(p=>Math.abs(p[0]-x)*scale>.1))markers.push([x,y])}
 for(let i=1;i<=700&&markers.length<36;i++){
 let r=xAt(i*W/700),b=d(r)
 if(Number.isFinite(a)&&Number.isFinite(b)){
 if(a===0&&b!==0)add(l)
 else if(a*b<0){let l1=l,r1=r;for(let j=0;j<48;j++){let t=(l1+r1)/2;if(d(t)*a>0)l1=t;else r1=t}add((l1+r1)/2)}
 else if(kind!=='peak'&&Math.abs(a)<Math.abs(before)&&Math.abs(a)<Math.abs(b)){let lo=2*l-r,hi=r;for(let j=0;j<50;j++){let t=(hi-lo)/3;if(Math.abs(d(lo+t))<Math.abs(d(hi-t)))hi-=t;else lo+=t}add((lo+hi)/2)}
 }
 before=a;l=r;a=b
 }}
 info(markers.length?'Punti stimati · tocca per centrare\n':'Nessun punto isolato trovato in questo intervallo.')
 for(let [x,y] of markers)button($('#info'),'('+short(x)+' ; '+short(y)+')',()=>{cx=px=x;cy=y;draw()})
 draw()
}
for(let id of ['zero','meet','peak'])$('#'+id).onclick=()=>analyze(id)
$('#area').onclick=()=>{
 if(!functions[active])return info('Seleziona una funzione valida.')
 info('Integrale con segno\n')
 let a=document.createElement('input'),b=document.createElement('input')
 for(let [el,v] of [[a,0],[b,2]]){el.type='number';el.step='any';el.value=v;el.style='width:26%;padding:7px;margin:2px;font-size:16px';$('#info').append(el)}
 let msg=document.createElement('div')
 button($('#info'),'Calcola',()=>{
 let l=a.valueAsNumber,r=b.valueAsNumber,f=functions[active],s=0,n=1200
 for(let i=0;i<=n;i++)s+=f(l+(r-l)*i/n)*(i===0||i===n?1:i%2?4:2)
 let val=s*(r-l)/3/n;area=Number.isFinite(val)?[Math.min(l,r),Math.max(l,r)]:null;msg.textContent=area?'∫ ≈ '+short(val):'Controlla intervallo e dominio';draw()
 })
 $('#info').append(msg)
}
window.graphAddCas=s=>{
 let i=curves.indexOf(s)
 if(i<0)i=curves.findIndex(v=>!v.trim())
 if(i<0&&curves.length>=6)return false
 active=i<0?curves.length:i
 curves[active]=s;hidden[active]=false;unit='RAD'
 render(3)
 return true
}
window.graphOpen=()=>{$('#full').textContent='⛶ Espandi';editor();resize()}
if(location.hash==='#grafica')render(3)
if(model===3)window.graphOpen()
new ResizeObserver(resize).observe(canvas)
})()
window.addEventListener('hashchange',()=>{if(location.hash==='#grafica')render(3)})
