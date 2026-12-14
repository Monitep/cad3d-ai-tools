'use strict'
const $=s=>document.querySelector(s)
const base="A B C D E 2nd INV ln𝑥 CE CLR LRN x⇄t x² √x 1/x SST STO RCL SUM yˣ BST EE ( ) ÷ GTO 7 8 9 × SBR 4 5 6 − RST 1 2 3 + R/S 0 . +/− =".split(' ')
const alt="A′ B′ C′ D′ E′ _ _ log CP _ Pgm P→R sin cos tan Ins CMs Exc Prd Ind Del Eng Fix Int |x| Pause x=t Nop Op Deg Lbl x≥t Σ+ x̄ Rad Stflg Ifflg D.MS π Grad Write Dsz Adv Prt List".split(' ')
const labels=base.slice(0,5).concat(alt.slice(0,5)),binary=['+','−','×','÷','yˣ'],priority={'+':1,'−':1,'×':2,'÷':2,'yˣ':3}
const id=k=>labels.includes(k)?11+labels.indexOf(k):/^\d$/.test(k)?+k:base.includes(k)?(1+Math.floor(base.indexOf(k)/5))*10+base.indexOf(k)%5+1:(1+Math.floor(alt.indexOf(k)/5))*10+alt.indexOf(k)%5+6
const pad=(a,n=2)=>String(a).padStart(n,'0')
const presets=[
 {name:'Geometria',titles:['πr²','2πr','d²√','πr³⁴⁄₃','m→ft'],steps:'Lbl A x² × π = R/S Lbl B × 2 × π = R/S Lbl C × 2 √x = R/S Lbl D yˣ 3 = × π × 4 ÷ 3 = R/S Lbl E ÷ 0 . 3 0 4 8 = R/S'.split(' ')},
 {name:'Percentuali',titles:['+22%','−IVA','+10%','−10%','+4%'],steps:'Lbl A × 1 . 2 2 = R/S Lbl B ÷ 1 . 2 2 = R/S Lbl C × 1 . 1 = R/S Lbl D × 0 . 9 = R/S Lbl E × 1 . 0 4 = R/S'.split(' ')},
 {name:'Angoli',titles:['°→rad','rad→°','°→gon','gon→°','%→°'],steps:'Lbl A × π ÷ 1 8 0 = R/S Lbl B × 1 8 0 ÷ π = R/S Lbl C × 1 0 ÷ 9 = R/S Lbl D × 9 ÷ 1 0 = R/S Lbl E Deg ÷ 1 0 0 = INV tan R/S'.split(' ')}]
presets[0].titles[2]='l√2';presets[0].titles[3]='V sf.'
let cards=[],card,code=[],pc=0,learn=false,running=false,timer,second=false,inv=false,unit='DEG',power=true,eng=false,fix=null,scientific=false
let x=0,t=0,entry='',stack=[],fresh=true,err='',pending=null,mag=[],flags=[],ret=[],stats=[],tape=[],message='',lastStep='',sequence=0
function load(){try{cards=JSON.parse(localStorage.ti59cards||'[]');let c=JSON.parse(localStorage.ti59working||'null');if(c){select(c,false);return}}catch{}select(presets[0],false)}
function save(){try{localStorage.ti59working=JSON.stringify({...card,steps:code});localStorage.ti59cards=JSON.stringify(cards)}catch{message='Memoria piena'}}
function select(c,store=true){stop();card=structuredClone(c);code=card.steps;learn=false;pc=0;pending=null;ret=[];flags=[];second=inv=false;err='';message='';if(store)save()}
function stop(){running=false;clearTimeout(timer);sequence++}
function reset(){stop();entry='';x=0;stack=[];fresh=true;err='';pending=null;inv=second=false;message='';scientific=false}
function fail(s){throw Error(s)}
function checked(v){if(!Number.isFinite(v)||Math.abs(v)>=1e100)fail('Fuori scala');return Math.abs(v)<1e-99?0:v}
function set(v){x=checked(v);entry='';fresh=true}
function num(){if(entry!==''){let v=Number(entry.replace(/e-?$/,'e0'));x=checked(v)}return x}
function angle(){return unit==='DEG'?Math.PI/180:unit==='GRAD'?Math.PI/200:1}
function fmt(v){
 if(v===0)v=0
 let q=+v.toPrecision(10),ab=Math.abs(q)
 if(eng||scientific||ab>=1e10||ab!==0&&ab<1e-6){
 let e=ab?Math.floor(Math.log10(ab)):0;if(eng)e=3*Math.floor(e/3)
 let a=q/10**e;return (fix===null?String(+a.toPrecision(7)):a.toFixed(Math.min(fix,4)))+' '+(e<0?'-':' ')+pad(Math.abs(e))}
 return fix===null?String(q):q.toFixed(Math.min(fix,Math.max(0,10-Math.trunc(ab).toString().length)))
}
function output(){
 if(err)return 'Error'
 if(learn)return pad(pc,3)+'   '+(pc<code.length?pad(id(code[pc])):'00')
 if(pending)return pending.s.padEnd(pending.n,'-')
 if(entry)return entry.replace('e',' E')
 let s=fmt(x);return s.includes('.')||s.includes(' ')?s:s+'.'
}
function led(s){
 let patterns={'0':'abcdef','1':'bc','2':'abdeg','3':'abcdg','4':'bcfg','5':'acdfg','6':'acdefg','7':'abc','8':'abcdefg','9':'abcdfg','-':'g',E:'adefg',r:'eg',o:'cdeg'}
 const lines=['4,2 19,2','21,4 21,18','21,22 21,36','4,38 19,38','2,22 2,36','2,4 2,18','4,20 19,20']
 let digits=Array.from(s.matchAll(/([^.])(\.?)/g));if(s.startsWith('.'))digits.unshift(['','0','.'])
 let width=Math.max(12,digits.length)*28,svg=$('#led');svg.setAttribute('viewBox','0 0 '+width+' 42');svg.setAttribute('aria-label',s)
 let res=''
 for(let i=0;i<width/28;i++){let d=digits[i+digits.length-width/28],on=patterns[d?.[1]]||''
 res+='<g transform="translate('+(i*28+2)+' 1) skewX(-2)">'
 lines.forEach((v,j)=>{let [a,b]=v.split(' ').map(p=>p.split(',').map(Number)),[u,w]=a,[l,h]=b;res+='<path opacity="'+(on.includes('abcdefg'[j])?'1':'.16')+'" stroke="'+(on.includes('abcdefg'[j])?'#ff5443':'#6e1414')+'" stroke-width="3.15" d="M'+u+' '+w+'L'+l+' '+h+'"/>'})
 if(d?.[2])res+='<circle cx="26" cy="37" r="2" fill="#ff5443"/>'
 res+='</g>'}
 svg.innerHTML=res
}
function draw(){
 led(output());$('main').className=(power?'':'off ')+(second?'shift':'')
 $('#power').setAttribute('aria-pressed',String(power))
 let st=$('#state');st.replaceChildren()
 for(let v of [unit,second?'2nd':'',inv?'INV':'',learn?'LRN':running?'RUN':'',err||pending?.k||(learn?(code[pc]||'Fine')+' · '+code.length+'/960':message||lastStep)])if(v){let el=document.createElement('span');el.textContent=v;st.append(el)}
 for(let i of [5,6,10,40])$('#keys').children[i].classList.toggle('lit',({5:second,6:inv,10:learn,40:running})[i])
 let c=$('#card');c.replaceChildren()
 for(let s of [card.name.toUpperCase()+'  ·  ▾',...card.titles]){let el=document.createElement(c.children.length?'span':'b');el.textContent=s;c.append(el)}
}
function record(s){tape.push(s);if(tape.length>300)tape.shift()}
function reduce(p){
 while(stack.length){let [a,k]=stack.at(-1);if(k==='('||priority[k]<p)break
 stack.pop();let b=x;set(k==='+'?a+b:k==='−'?a-b:k==='×'?a*b:k==='÷'?a/b:k==='root'?a**(1/b):a**b)}
}
function address(k,n,i,ind=false){pending={k,n,i,ind,s:''}}
function find(k){let pos=code.findIndex((v,j)=>v==='Lbl'&&code[j+1]===k);if(pos<0)fail('Etichetta '+k+' assente');return pos+2}
function jump(target,sub=false){if(target<0||target>=960)fail('Indirizzo');if(sub){if(ret.length>=16)fail('Troppi ritorni');ret.push(pc)}pc=target}
function data(k,a,i){
 let v=mag[a]||0
 if(k==='STO')mag[a]=x
 if(k==='RCL')set(v)
 if(k==='SUM')mag[a]=checked(v+(i?-x:x))
 if(k==='Prd')mag[a]=checked(i?v/x:v*x)
 if(k==='Exc'){mag[a]=x;set(v)}
 fresh=true;entry='';message=k+' '+pad(a)
}
function operand(k,auto){
 let q=pending
 if(k==='Ind'&&!q.s){q.ind=true;q.n=2;return}
 if(q.k==='Lbl'){pending=null;return}
 let named=!/^\d$/.test(k)&&['GTO','SBR','Test'].includes(q.k)
 if(!named){if(!/^\d$/.test(k))fail('Serve una cifra');q.s+=k;if(q.s.length<q.n)return}
 pending=null;let a=+q.s
 if(q.ind)a=Math.trunc(mag[a]||0)
 if(['GTO','SBR','Test'].includes(q.k)){
 if(q.k==='Test'&&!q.take)return
 jump(named?find(k):a,q.k==='SBR'&&auto)
 if(!auto&&q.k==='SBR')run()
 else if(!auto)message='PC '+pad(pc,3)
 }else if(q.k==='Fix'){fix=a;set(x)}
 else if(q.k==='Stflg')flags[a]=!q.i
 else if(q.k==='Ifflg'){address('Test',3,false);pending.take=!!flags[a]!==q.i}
 else if(q.k==='Dsz'){mag[a]=(mag[a]||0)-1;address('Test',3,false);pending.take=(mag[a]!==0)!==q.i}
 else if(q.k==='Op'){if(a>=20&&a<=29)mag[a-20]=(mag[a-20]||0)+1;else if(a>=30&&a<=39)mag[a-30]=(mag[a-30]||0)-1;else if(a===0)record('');else fail('Op non supportata')}
 else{if(a<0||a>99)fail('Registro');data(q.k,a,q.i)}
}
function execute(k,auto=false){
 if(pending){operand(k,auto);return}
 if(k==='INV'){inv=!inv;return}
 let i=inv;inv=false
 if(/^\d$/.test(k)||k==='.'){
 if(fresh){entry='';fresh=false}
 if(k==='.'&&(entry.includes('.')||entry.includes('e')))return
 if(entry.includes('e')&&entry.split('e')[1].replace('-','').length>=2)return
 if(!entry.includes('e')&&entry.replace(/[-.]/g,'').length>=10&&k!=='.')return
 if(k==='.'&&entry==='')entry='0'
 entry+=k;num();return}
 num()
 if(k==='EE'){if(i){scientific=eng=false;entry='';fresh=true;return}scientific=true;if(!entry.includes('e'))entry=(entry||String(x||1).split('e')[0])+'e';fresh=false;return}
 if(k==='+/−'){
 if(entry.includes('e'))entry=entry.includes('e-')?entry.replace('e-','e'):entry.replace('e','e-')
 else if(entry)entry=entry.startsWith('-')?entry.slice(1):'-'+entry
 else set(-x);num();return}
 if(k==='CE'){set(0);return}
 if(k==='CLR'){stack=[];set(0);scientific=false;return}
 if(k==='('){stack.push([0,'(']);set(0);return}
 if(k===')'){reduce(0);if(!stack.length)fail('Parentesi');stack.pop();set(x);return}
 if(binary.includes(k)||k==='='){
 if(k==='yˣ'&&i)k='root'
 if(k==='root'){priority.root=3}
 if(k==='='){while(stack.length){reduce(0);if(stack.length)stack.pop()}set(x);record('= '+fmt(x));return}
 reduce(priority[k]+(k==='yˣ'||k==='root'?1:0));stack.push([x,k]);set(x);message=fmt(x)+' '+k;return}
 if(['STO','RCL','SUM','Exc','Prd','Op'].includes(k)){address(k,2,i);return}
 if(k==='CMs'){mag=[];stats=[];fresh=true;entry='';return}
 if(k==='x⇄t'){let a=t;t=x;set(a);return}
 if(k==='Fix'){if(i)fix=null;else address(k,1,i);return}
 if(k==='Eng'){eng=!i&&!eng;set(x);return}
 if(['Deg','Rad','Grad'].includes(k)){unit=k.toUpperCase();return}
 if(k==='π'){set(Math.PI);return}
 if(k==='Int'){set(i?x-Math.trunc(x):Math.trunc(x));return}
 if(k==='|x|'){set(Math.abs(x));return}
 if(k==='D.MS'){let a=Math.abs(x),b=Math.floor(a),z=(a-b)*(i?60:100),j=Math.floor(z+1e-10);set(Math.sign(x)*(b+(i?j/100+(z-j)*.006:j/60+(z-j)/36)));return}
 if(k==='P→R'){let a=x,b=t;if(i){set(Math.hypot(a,b));t=Math.atan2(b,a)/angle()}else{set(a*Math.cos(b*angle()));t=a*Math.sin(b*angle())}return}
 if(k==='Σ+'){if(i){let j=stats.findLastIndex(p=>p[0]===x&&p[1]===t);if(j>=0)stats.splice(j,1)}else stats.push([x,t]);set(stats.length);return}
 if(k==='x̄'){let n=stats.length;if(n<=+i)fail('Dati insufficienti');let value=j=>{let avg=stats.reduce((s,p)=>s+p[j],0)/n;return i?Math.sqrt(stats.reduce((s,p)=>s+(p[j]-avg)**2,0)/(n-1)):avg};set(value(0));t=value(1);return}
 if(['sin','cos','tan'].includes(k)){
 let a=x*angle();if(!i&&k==='tan'&&Math.abs(Math.cos(a))<1e-14)fail('Tangente indefinita')
 let v=i?Math['a'+k](x)/angle():Math[k](a);set(Math.abs(v)<1e-15?0:v);return}
 if(['ln𝑥','log','x²','√x','1/x'].includes(k)){
 set(k==='ln𝑥'?i?Math.exp(x):Math.log(x):k==='log'?i?10**x:Math.log10(x):k==='1/x'?1/x:(k==='x²')!==i?x*x:Math.sqrt(x));return}
 if(k==='SBR'&&i){if(!ret.length){stop();return}pc=ret.pop();return}
 if(k==='GTO'||k==='SBR'){address(k,3,i);return}
 if(k==='Lbl'){address(k,1,i);return}
 if(['Stflg','Ifflg','Dsz'].includes(k)){address(k,1,i);return}
 if(k==='x=t'||k==='x≥t'){address('Test',3,false);pending.take=(k==='x=t'?Math.abs(x-t)<1e-12:x>=t)!==i;return}
 if(labels.includes(k)){jump(find(k),auto);if(!auto)run();return}
 if(k==='RST'){pc=0;ret=[];flags=[];pending=null;set(x);return}
 if(k==='R/S'){if(auto)stop();else run();return}
 if(k==='Prt'||k==='Adv'){record(k==='Prt'?fmt(x):'');if(!auto)showPaper();return}
 if(k==='List'){if(!auto)listing();return}
 if(k==='Write'){if(!auto)cardsPanel();return}
 if(k==='Pgm'){if(!auto)cardsPanel();return}
 if(k==='Pause'||k==='Nop')return
 if(k==='Ind')fail('Prima scegli il registro')
}
function error(e){stop();err=e.message||'Errore';pending=null;inv=second=false}
function run(){
 stop();if(!code.length)fail('Programma vuoto')
 if(pc>=code.length)pc=0
 running=true;let token=sequence,n=0
 function tick(){
 if(!running||token!==sequence)return
 try{
 for(let j=0;j<90&&running;j++){
 if(n++>=100000)fail('Limite passi')
 if(pc>=code.length){stop();break}
 let k=code[pc++];execute(k,true)
 if(k==='Pause') {draw();timer=setTimeout(tick,1000);return}
 }
 if(running)timer=setTimeout(tick,10)
 else{lastStep='PC '+pad(pc,3);message='';record(card.name+'  →  '+fmt(x))}
 }catch(e){error(e)}
 draw()
 }
 tick()
}
function press(index){
 if(!power)return
 let k=second&&alt[index]!=='_'?alt[index]:base[index]
 if(running){if(k==='R/S'||k==='CLR')stop();draw();return}
 if(k==='2nd'){second=!second;draw();return}
 second=false;message='';lastStep=''
 try{
 if(err){reset();if(k==='CLR'||k==='CE')return}
 if(k==='CLR'&&!learn&&pending){pending=null;set(0);stack=[];return}
 if(k==='LRN'){learn=!learn;inv=false;pending=null;if(learn&&pc>=code.length)pc=0;message='PC '+pad(pc,3);return}
 if(k==='CP'){confirmClear();return}
 if(learn){
 if(k==='SST')pc=Math.min(959,pc+1)
 else if(k==='BST')pc=Math.max(0,pc-1)
 else if(k==='Ins'){if(code.length>=960)fail('Memoria piena');while(code.length<pc)code.push('Nop');code.splice(pc,0,'Nop')}
 else if(k==='Del')code.splice(pc,1)
 else{if(pc>=960)fail('Memoria piena');while(code.length<pc)code.push('Nop');code[pc++]=k}
 save();return}
 if(k==='SST'){if(pc<code.length){let s=code[pc++];execute(s,true);message=pad(pc-1,3)+' '+s}return}
 if(k==='BST'){pc=Math.max(0,pc-1);message='PC '+pad(pc,3);return}
 lastStep=k;execute(k)
 }catch(e){error(e)}finally{draw()}
}
const dlg=$('dialog'),content=$('#content')
function modal(name){$('h2').textContent=name;content.replaceChildren();if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function add(tag,s){let el=document.createElement(tag);el.textContent=s;content.append(el);return el}
function action(s,f){let b=add('button',s);b.onclick=f;return b}
function close(){dlg.close();draw()}
function listing(){
 modal('Listato · '+code.length+'/960')
 let pre=add('pre',code.map((k,j)=>(pc===j?'▶':' ')+pad(j,3)+'   '+pad(id(k))+'   '+k).join('\n')||'Memoria vuota')
 pre.scrollTop=Math.max(0,pc-3)*22.5
 let field=add('input','');field.type='number';field.min=0;field.max=959;field.value=pc;field.style.width='82px'
 action('Modifica dal passo',()=>{pc=Math.max(0,Math.min(959,Math.trunc(+field.value)));learn=true;pending=null;close()})
 action('Esegui da 000',()=>{pc=0;learn=false;pending=null;close();press(40)})
 action('Schede',cardsPanel)
}
function confirmClear(){modal('Cancella programma');add('p','Azzerare i passi della scheda in uso? Le copie già salvate rimangono disponibili.');action('Annulla',close);action('Azzera passi',()=>{select({name:'Programma',titles:['A','B','C','D','E'],steps:[]});close()})}
function showPaper(){modal('Nastro di calcolo');let p=add('pre',tape.join('\n')||'Nessun calcolo');p.scrollTop=p.scrollHeight;action('Pulisci',()=>{tape=[];showPaper()});action('Registri',()=>{modal('Memorie');add('pre','t   '+fmt(t)+'\n'+Array.from({length:100},(_,j)=>pad(j)+'  '+fmt(mag[j]||0)).join('\n'))})}
function cardsPanel(){
 modal('Schede magnetiche')
 add('p','In uso · '+card.name+' · '+code.length+' passi')
 action('Listato',listing);action('Nuovo programma',()=>choose({name:'Programma',titles:['A','B','C','D','E'],steps:[]}))
 add('h3','Salva una copia')
 let field=add('input','');field.maxLength=23;field.value=card.name;field.placeholder='Nome scheda'
 action('Salva',()=>{cards.push({name:field.value.trim()||'Scheda',titles:[...card.titles],steps:[...code]});save();cardsPanel()})
 action('Esporta',()=>{let a=document.createElement('a');a.download='TI59-'+card.name+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify({...card,steps:code})],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)})
 action('Importa',()=>{let file=document.createElement('input');file.type='file';file.accept='.json';file.onchange=async()=>{try{if(file.files[0].size>60000)throw Error();let c=JSON.parse(await file.files[0].text());if(typeof c.name!=='string'||!Array.isArray(c.titles)||c.titles.length!==5||!c.titles.every(v=>typeof v==='string')||!Array.isArray(c.steps)||c.steps.length>960||!c.steps.every(v=>base.includes(v)||alt.includes(v)&&v!=='_'))throw Error();choose(c)}catch{add('p','Scheda non valida')}};file.click()})
 add('h3','Programmi inclusi')
 for(let c of presets)action(c.name,()=>choose(c))
 if(cards.length)add('h3','Schede salvate su questo dispositivo')
 cards.forEach((c,j)=>{action(c.name,()=>choose(c));action('×',()=>{modal('Elimina copia');add('p',c.name);action('Annulla',cardsPanel);action('Elimina',()=>{cards.splice(j,1);save();cardsPanel()})});add('br','')})
 function choose(c){let dirty=![...presets,...cards].some(a=>JSON.stringify(a.steps)===JSON.stringify(code))
 if(dirty&&code.length){modal('Conserva il programma');add('p','Hai modificato la scheda corrente.');action('Salva e cambia',()=>{cards.push(structuredClone(card));select(c);close()});action('Cambia senza salvare',()=>{select(c);close()})}
 else{select(c);close()}}
}
function help(){
 modal('TI Programmable 59')
 content.innerHTML='<b>Prova subito</b><p>Digita 5 e premi A sulla scheda Geometria. Ottieni l’area del cerchio di raggio 5. B calcola la circonferenza, C la diagonale di un quadrato dal lato, D il volume della sfera dal raggio ed E converte metri in piedi.</p><b>Calcolo scientifico</b><p>Inserisci il numero e poi la funzione. Per sin(30°) premi 30, 2nd, x². Per l’arcoseno usa INV, 2nd, x². Per scegliere gradi, radianti o gradi centesimali usa 2nd e ×, − o +. INV seguito da ln calcola eˣ.</p><b>Memorie</b><p>STO 01 salva il numero, RCL 01 lo richiama. Usa due cifre da 00 a 99. SUM somma al registro, INV SUM sottrae. x⇄t scambia il valore con il registro t.</p><b>Registra un programma</b><p>Da Schede scegli Nuovo programma. Premi LRN, x², +, 1, =, R/S e infine LRN. Premi RST, digita 4 e premi R/S per ottenere 17. SST avanza di un passo, BST torna indietro. Puoi salvare ed esportare il programma da Schede.</p><b>Programmazione</b><p>Usa 2nd SBR per Lbl, poi una lettera A–E. GTO accetta tre cifre oppure una lettera. INV SBR ritorna da una subroutine. I registri di memoria usano due cifre, i flag e Dsz una. In modalità LRN ogni tasto funzione registrato occupa un passo.</p><b>Tastiera PC</b><p>Invio per =, Esc per CLR, Backspace per CE, spazio per R/S, F2 per 2nd. Le lettere A–E avviano i programmi.</p><b>Edizione web indipendente</b><p>La memoria usa fino a 960 passi e 100 registri separati. Schede JSON e nastro virtuale sostituiscono le periferiche. I moduli ROM, il formato binario originale e alcune operazioni speciali non sono riprodotti. Op supporta 00 e 20–39. I programmi restano nel browser.</p>'
 let a=add('a','Manuale storico TI-58/59 ↗');a.href='https://www.ti59.com/ti58-59.pdf';a.target='_blank';a.rel='noopener'
}
base.forEach((k,j)=>{
 let b=document.createElement('button');b.className='key'+([5,9,24,29,34,39,44].includes(j)?' gold':j>=26&&j%5!==0?' num':'')+(j>=24&&j%5!==0?' big':'')
 let s=document.createElement('span'),v=document.createElement('b');s.textContent=alt[j]==='_'?'':alt[j];v.textContent=k;b.append(s,v);b.setAttribute('aria-label',k);b.title=k+(s.textContent?' · 2nd '+s.textContent:'');b.onclick=()=>press(j);$('#keys').append(b)
})
$('#power').onclick=()=>{power=!power;reset();learn=false;pc=0;lastStep='';draw()}
$('#program').onclick=$('#card').onclick=()=>{stop();cardsPanel()}
$('#paper').onclick=showPaper;$('#help').onclick=help;$('#close').onclick=close
document.addEventListener('keydown',e=>{
 if(dlg.open||e.altKey||e.ctrlKey||e.metaKey)return
 let k=({'/':'÷','*':'×','-':'−',Enter:'=',Escape:'CLR',Backspace:'CE',',':'.','^':'yˣ',' ':'R/S',F2:'2nd'})[e.key]||e.key.toUpperCase()
 let j=base.indexOf(k);if(j<0)return;e.preventDefault();let b=$('#keys').children[j];b.classList.add('down');setTimeout(()=>b.classList.remove('down'),120);press(j)
})
load();draw()
