const $=s=>document.querySelector(s), exp=$('#exp'),res=$('#res'),dlg=$('dialog'),body=$('#body'),out=$('#out'),m=math;
const models=[['Casio','CASIO','fx-991CW','ClassWiz','#eeeae0',''],['TI','Texas Instruments','TI-30X Pro','MathPrint','#4382aa','ti'],['Sharp','SHARP','EL-W506T','WriteView','#575b65','sh']]
let model=4,shift=false,done=false,angle='DEG',format='Norm',historyList=[],hi=-1,vars={Ans:0,A:0,B:0,C:0,D:0,E:0,F:0,M:0,x:0,y:0},last=0
try{historyList=JSON.parse(localStorage.trioH||'[]');}catch{}
// Mantieni gli indici già salvati, anche per la Casio (0).
try{const prior=localStorage.getItem('trio');if(/^[0-6]$/.test(prior))model=Number(prior)}catch{}
const chooser=$('#chooser')
function chooseModel(){
 chooser.showModal()
 $('#options .on')?.focus()
}
for(const trigger of document.querySelectorAll('.switch'))trigger.onclick=chooseModel
$('.dismiss').onclick=()=>chooser.close()
chooser.onclick=e=>{
 if(e.target!==chooser)return
 const r=chooser.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)chooser.close()
}
const vintage=$('#vintage')
vintage.onload=()=>{
 const page=vintage.contentDocument
 if(!page)return
 const css=page.createElement('style')
 css.textContent=`
 body{background:transparent;padding:4px}
 body:before,nav a{display:none}
 .top{padding-right:0}
 .top i{flex:1;margin:0 2cqw}
 .top .switch{position:relative;font:bold clamp(12px,3.2cqw,17px) Arial;color:#ffe1a5;border:1px solid #dcb87880;background:linear-gradient(#483b2d,#29251f);border-radius:1.9cqw;padding:0 1.8cqw;height:7.6cqw;white-space:nowrap;box-shadow:inset 0 1px #fff2,0 1px 2px #0008}
 .top .switch:before{content:"";position:absolute;inset:-1.1cqw 0}
 .top .switch:active{filter:brightness(.85)}
 @media(max-aspect-ratio:6/5),(min-height:601px){
  main{width:min(96vw,51dvh,510px)}
  #keys{height:min(123.5cqw,calc(100dvh - 90cqw - 10px));grid-template-rows:repeat(9,minmax(0,1fr));row-gap:min(1.15cqw,0.42dvh)}
  .key{min-height:0}
  .key span{height:39%;line-height:1;display:grid;align-items:center}
  .key b{height:60%}
 }
 @media(min-aspect-ratio:6/5) and (max-height:600px){main{width:min(96vw,149dvh)}.top{height:13cqw}.top .switch{height:12cqw;font-size:clamp(11px,4.6cqw,16px)}}
 `
 const trigger=page.importNode($('header .switch'),true)
 trigger.onclick=chooseModel
 page.querySelector('.top').append(trigger)
 page.head.append(css)
 if(model===4)vintage.contentWindow.focus()
}
function button(parent,label,fn,cl=''){let b=document.createElement('button');b.type='button';b.className=cl;b.textContent=label;b.onclick=fn;parent.append(b);return b}
models.push(['Grafica','CALC','G4','Grafica','#37dec1','g4'])
models.push(['TI-59','Texas Instruments','TI-59','#','#98623d','vintage'])
models[1][0]='TI-30X'
models.push(['Casio','CASIO','fx-991MS','S-V.P.A.M.','#485368','ms'])
models.push(['CAS 89','CAS 89','CAS 89','Algebra','#36615c','cas'])
for(const i of [4,0,5,1,2,6,3]){
 const [name,,title,,color]=models[i]
 const b=button($('#options'),['Casio fx-991CW','TI-30X Pro','Sharp EL-W506T','Grafica G4','TI-59 Programmabile','Casio fx-991MS · S-V.P.A.M.','CAS 89 · Algebra e grafici'][i],()=>{
  chooser.close()
  if(i!==model)render(i)
 })
 b.dataset.model=i;b.title=title
 b.insertAdjacentHTML('afterbegin','<i style="--sw:'+color+'"></i>')
}
const rows=[
'a⁄b|÷|aᵇ⁄c|mixed √|sqrt(|∛|cbrt( x²|^2|x³|^3 xʸ|^|ⁿ√|nthRoot( log|log10(|10ˣ|10^( ln|ln(|eˣ|e^(',
'(-)|−|abs|abs( °′″|DMS|∠|polar( hyp|Hyperboliche|arg|arg( sin|sin(|sin⁻¹|asin( cos|cos(|cos⁻¹|acos( tan|tan(|tan⁻¹|atan(',
'π|π|e|e S⇄D|frac|ENG|Eng (|(|%|% )|)|!|! x⁻¹|^(-1)|nCr|combinations( M+|M+|M−|M−']
const nums='7||STO 8||RCL 9||CLR DEL||INS AC||OFF 4||nPr|permutations( 5||nCr|combinations( 6||x!|! ×||GCD|gcd( ÷||LCM|lcm( 1||STAT|Statistica 2||MATR|Matrici 3||VECT|Vettori +||Pol|polar( −||Rec|rect( 0||Rnd|round( .||Ran#|random() ×10ˣ|×10^|π|π Ans||,|, =||≈|='.split(' ')
let alpha=false
const msRows=[
 'CALC|CALC|SOLVE|Solve ∫dx|∫_Integrale|d/dx|Derivata x⁻¹|^(-1)|x!|! nCr|combinations(|nPr|permutations( Pol(|polar(|Rec(|rect( x³|^3|∛|cbrt(',
 'aᵇ⁄c|ab|d/c|mixed √|sqrt(|∛|cbrt( x²|^2|abs|abs( ^|^|ⁿ√|nthRoot( log|log10(|10ˣ|10^( ln|ln(|eˣ|e^(',
 rows[1], 'RCL||STO ENG|Eng|S⇄D|frac (|(|%|% )|)|,|, ,|,|i|i M+||M−'
].join(' ').split(' ')
const msNums='7||CONST|Costanti 8||CONV|Conversioni 9||CLR DEL||INS AC||OFF 4||STAT|Statistica 5||REG|Regressione 6||BASE|Basi_e_logica ×||GCD|gcd( ÷||LCM|lcm( 1||MAT|Matrici 2||VCT|Vettori 3||EQN|Equazioni +||Pol|polar( −||Rec|rect( 0||Rnd|round( .||Ran#|random() EXP|×10^|π|π Ans||DRG|DRG =||%|%'.split(' ')
function msVariables(){return Object.keys(vars).filter(n=>n!=='Ans'&&exp.value.split(/[^A-Za-z]+/).includes(n))}
function msPress(action){
 if(action==='ab')return press(done?'frac':'÷')
 if(action==='DRG')return $('#angle').click()
 if(action==='CALC'){
  const names=msVariables()
  if(!names.length)return exp.value?equal():panel("Funzioni")
  panel('CALC')
  return
 }
 const title=action.replaceAll('_',' ')
 if(Object.hasOwn(forms,title)||action==='Costanti') {
  panel(title)
  if(['Solve','Derivata','∫ Integrale'].includes(title)&&exp.value.includes('x'))body.querySelector('input').value=exp.value
  return
 }
 if(['combinations(','permutations('].includes(action)&&exp.value&&exp.selectionStart===exp.value.length&&/[0-9)]$/.test(exp.value)){
  exp.value=action+(done?'Ans':exp.value)+',';preview();return
 }
 press(action)
}
function render(i){
 if(i!==model){shift=alpha=false;mode()}
 if((i!==3&&location.hash==='#grafica')||(i!==5&&location.hash==='#svpam')||(i!==6&&location.hash==='#cas89'))history.replaceState(null,'',location.pathname+location.search)
 model=i;try{localStorage.trio=i}catch{}
 document.body.classList.toggle('g4',i===3)
 document.body.classList.toggle('retro',i===4)
 document.body.classList.remove('expanded')
 $('#graph').hidden=i!==3;$('article').hidden=i===3||i===4||i===6;vintage.hidden=i!==4
 document.body.classList.toggle('cas89',i===6)
 $('#casBox').hidden=i!==6
 for(const b of $('#options').children){
  const selected=Number(b.dataset.model)===i
  b.classList.toggle('on',selected);b.setAttribute('aria-pressed',selected)
 }
 if(i===6){
  const frame=$('#casFrame')
  window.openCas89?.()
  return
 }
 if(i===4){
  if(!vintage.hasAttribute('src'))vintage.src='../ti59/'
  else vintage.contentWindow.focus()
  return
 }
 if(i===3){requestAnimationFrame(()=>{if(model===3)window.graphOpen?.()});return}
 let [name,logo,id,brand,color,cl]=models[i];$('article').className=cl;$('strong').textContent=logo;$('small').textContent=id;$('.brand').textContent=brand

 $('.row button').textContent=shift?'2nd ✓':i===1?'2nd':i===2?'2ndF':'SHIFT';$('.row button').classList.toggle('held',shift)
 const ms=i===5,[,al,menu,on]=document.querySelectorAll('.row>button')
 al.textContent=ms?'ALPHA':'VAR';al.classList.toggle('held',alpha)
 al.onclick=()=>{if(!ms)return panel('Memoria');alpha=!alpha;shift=false;render(i);mode()}
 menu.textContent=ms?'MODE':'MENU';on.textContent=ms?'ON':'ƒ(x)'
 on.onclick=()=>ms?press('AC'):panel('Funzioni')
 $('.pad button:nth-child(3)').textContent=ms?'REPLAY':'OK'
 let keys=rows.join(' ').split(' '),order=[[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17],[12,9,10,11,4,5,16,2,3,1,0,8,7,14,15,6,13,17],[2,3,1,16,4,5,8,9,10,11,14,15,0,13,12,7,6,17]][i]
 for(let [el,arr] of [[$('#sci'),ms?msRows:order.map(n=>keys[n])],[$('#nums'),ms?msNums:nums]]){
 el.replaceChildren();arr.forEach((key,j)=>{let [a,b,c,d]=key.split('|');b=b||a;d=d||c
 const variable=ms&&el.id==='sci'?({12:'A',13:'B',14:'C',15:'D',16:'E',17:'F',21:'x',22:'y',23:'M'})[j]:null
 let btn=button(el,'',()=>{let action=alpha&&variable?variable:shift?d:b;if(shift)toggleShift();if(alpha){alpha=false;render(i);mode()};if(ms)msPress(action);else press(action)},'k '+(['DEL','AC'].includes(a)?'hot':['×','÷','+','−'].includes(a)?'op':a==='='?'eq':a.length>1?'sm':''))
 let s=document.createElement('span'),k=document.createElement('b');s.textContent=shift?a:c;k.textContent=alpha&&variable?variable:shift?c:a;
 if(variable){let v=document.createElement('em');v.textContent=variable;s.append(v)}
 if(k.textContent.length>=4)k.style.fontSize='3.3cqw';btn.append(s,k)})
 }
}
function toggleShift(){alpha=false;shift=!shift;render(model);mode()}
function mode(){ $('#mode').textContent=(vars.M?'M ':'')+(shift?'S':alpha?'A':'');$('#angle').textContent=angle;$('#fmt').textContent=format }
$('#angle').onclick=()=>{angle=({DEG:'RAD',RAD:'GRAD',GRAD:'DEG'})[angle];mode();preview()}
$('#fmt').onclick=()=>{format=({Norm:'Sci',Sci:'Eng',Eng:'Fix2',Fix2:'Norm'})[format];mode();show(last)}
function factor(){return angle==='DEG'?Math.PI/180:angle==='GRAD'?Math.PI/200:1}
function scope(extra={},f=factor()){
 let o={...vars,...extra,π:Math.PI,polar:(a,b)=>[Math.hypot(a,b),Math.atan2(b,a)/f],rect:(r,a)=>[r*Math.cos(a*f),r*Math.sin(a*f)],logb:(a,b)=>m.log(a,b)}
 for(let k of ['sin','cos','tan','sec','csc','cot']){
 o[k]=x=>{let t=m.multiply(x,f);if(typeof t==='number'){if(['tan','sec'].includes(k)&&Math.abs(Math.cos(t))<1e-14||['cot','csc'].includes(k)&&Math.abs(Math.sin(t))<1e-14)throw Error('Angolo non definito');if(Math.abs(m[k](t))<1e-15)return 0}return m[k](t)}
 o['a'+k]=x=>m.divide(m['a'+k](x),f)}
 return o
}
const allowed='sin cos tan sec csc cot asin acos atan asec acsc acot sinh cosh tanh asinh acosh atanh log log10 log2 logb exp sqrt cbrt nthRoot abs arg conj re im complex polar rect round floor ceil fix sign mod gcd lcm permutations combinations factorial random randomInt mean median std variance sum prod min max det inv transpose dot cross norm trace eigenvalues rank size bin oct hex erf gamma'.split(' ')
function compile(raw,unit){
 let s=raw.replace(/([a-zA-Z0-9)])²/g,'$1^2').replace(/([a-zA-Z0-9)])³/g,'$1^3').replace(/\bln\(/g,'log(').replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-').replaceAll('√','sqrt').replaceAll('π',' pi ').replace(/(\d)²/g,'$1^2').replace(/(\d)³/g,'$1^3').trim()
 if(!s||s.length>450)throw Error('Controlla l’espressione')
 let n=s.split('(').length-s.split(')').length
 if(n>0)s+=')'.repeat(n)
 let tree=m.parse(s)
 let symbols=new Set([...Object.keys(vars),'pi','i','e','tau','phi',...allowed])
 
 tree.traverse(node=>{if(node.isSymbolNode&&!symbols.has(node.name)||!['OperatorNode','FunctionNode','SymbolNode','ConstantNode','ParenthesisNode','ArrayNode'].includes(node.type)||node.isFunctionNode&&!allowed.includes(node.name)||node.isConstantNode&&typeof node.value!=='number'||node.isOperatorNode&&[':','to'].includes(node.op))throw Error('Espressione non ammessa')})
 let c=tree.compile(),context=scope({},unit);return(extra)=>{let v=c.evaluate(extra?Object.assign(context,extra):context);if(typeof v==='function'||v===undefined||/NaN|Infinity/.test(String(v)))throw Error('Risultato non definito');return v}
}
function calc(s){return compile(s)()}
function fmt(v){return m.format(v,{precision:12})}
function show(v){let str=typeof v==='string'?v:typeof v==='number'&&format!=='Norm'?format==='Fix2'?v.toFixed(2):m.format(v,{notation:format==='Sci'?'exponential':'engineering',precision:9}):fmt(v);res.textContent=str;res.style.fontSize=Math.min(10,Math.max(4,119/str.length))+'cqw';res.scrollLeft=res.scrollWidth;mode()}
function preview(){done=false;try{last=exp.value?calc(exp.value):0;show(last)}catch{show('…')}}
function put(s,pos=s.length){if(done&&!/^([+×÷^!%*/]|−$)/.test(s))exp.value=''
 if(done&&exp.value){exp.value='Ans';exp.setSelectionRange(3,3)}
 let a=exp.selectionStart,b=exp.selectionEnd;exp.setRangeText(s,a,b,'end');exp.setSelectionRange(a+pos,a+pos);exp.scrollLeft=exp.scrollWidth;preview()}
function equal(){if(!exp.value||done)return;try{let v=calc(exp.value);last=vars.Ans=v;show(v);historyList.unshift([exp.value,fmt(v),angle]);historyList=historyList.slice(0,80);hi=-1;done=true;try{localStorage.trioH=JSON.stringify(historyList)}catch{}}catch{show('Errore di calcolo');done=false}}
function hist(d){hi=Math.min(historyList.length-1,Math.max(-1,hi+d));exp.value=historyList[hi]?.[0]||'';preview()}
function move(d){done=false;let p=Math.max(0,exp.selectionStart+d);exp.focus();exp.setSelectionRange(p,p)}
function fraction(mix){let f=m.fraction(last);if(f.d>1000000n)return show('≈ '+fmt(last));let n=f.n,d=f.d;show((f.s<0?'−':'')+(mix&&n>d&&d!=1?String(n/d)+' ':'')+(mix&&d!=1?n%d:n)+(d==1?'':'/'+d))}
function press(k){
 try{
 if(k==='AC'||k==='CLR'){exp.value='';hi=-1;preview();return}
 if(k==='random()')return put(String(Math.random()))
 if(k==='OFF'){exp.value='';preview();show('');return}
 if(k==='DEL'){let a=exp.selectionStart,b=exp.selectionEnd;exp.setRangeText('',a===b?Math.max(0,a-1):a,b,'end');preview();return}
 if(k==='INS'){panel('Funzioni');body.querySelector('input').focus();return}
 if(k==='=')return equal()
 if(k==='frac'||k==='mixed'){if(!exp.value)return;if(!done)last=calc(exp.value);if(res.textContent.includes('/'))return show(last);return fraction(k==='mixed')}
 if(k==='Eng'){format='Eng';return show(last)}
 if(k==='DMS'){if(!done)last=real(calc(exp.value));let a=Math.round(Math.abs(last)*3600000);return show((last<0?'−':'')+Math.floor(a/3600000)+'° '+Math.floor(a/60000)%60+'′ '+a%60000/1000+'″')}
 if(k==='M+'||k==='M−'){vars.M=m.add(vars.M,m.multiply(k==='M+'?1:-1,exp.value?calc(exp.value):vars.Ans));mode();return}
 if(k==='STO'||k==='RCL')return panel('Memoria')
 if(['Statistica','Matrici','Vettori','Hyperboliche'].includes(k))return panel(k)
 put(k)
 }catch{show('Dato non valido')}
}
exp.oninput=preview;exp.onclick=()=>done=false
document.addEventListener('keydown',e=>{if(chooser.open||model===3||model===4||model===6||dlg.open||e.metaKey||e.ctrlKey||e.altKey)return;let k=e.key;if(k==='Enter'||k==='='){e.preventDefault();equal();return}
 if(k==='Escape'){press('AC');return}
 if(k==='ArrowUp'||k==='ArrowDown'){e.preventDefault();hist(k==='ArrowUp'?1:-1);return}
 if(k==='ArrowLeft'||k==='ArrowRight'){e.preventDefault();move(k==='ArrowLeft'?-1:1);return}
 if(k==='Backspace'){e.preventDefault();press('DEL');return}
 if(k.length===1&&/[\w.,+*/^!%()\[\] -]/.test(k)){e.preventDefault();put(k==='-'?'−':k)}})
render(location.hash==='#grafica'?3:location.hash==='#svpam'?5:location.hash==='#cas89'?6:model);mode()
function list(s){return s.trim().split(/[ ,;]+/).map(x=>real(calc(x)))}
function real(x){if(typeof x!=='number'||!Number.isFinite(x))throw Error('Inserisci numeri reali');return x}
function matrix(s){let a=s.split(';').map(list);if(a.some(r=>r.length!==a[0].length)||a.length>10||a[0].length>10)throw Error('Controlla le dimensioni della matrice');return a}
function roots(s){
 let a=list(s);if(!a[0]||a.length<3||a.length>5)throw Error('Usa un polinomio di grado da 2 a 4')
 if(a.length<5)return m.polynomialRoot(...a.reverse())
 let [,b,c,d,e]=a.map(x=>x/a[0]),p=c-3*b*b/8,q=b**3/8-b*c/2+d,r=-3*b**4/256+b*b*c/16-b*d/4+e
 let sol=[]
 if(Math.abs(q)<1e-14){for(let t of [1,-1]){let z=m.sqrt(m.divide(m.add(-p,m.multiply(t,m.sqrt(p*p-4*r))),2));sol.push(z,m.unaryMinus(z))}}
 else{let z=m.polynomialRoot(-q*q,p*p-4*r,2*p,1).sort((a,b)=>m.re(b)-m.re(a))[0],u=Math.sqrt(m.re(z));for(let t of [1,-1])sol.push(...m.polynomialRoot((p+u*u-t*q/u)/2,t*u,1))}
 return sol.map(x=>m.subtract(x,b/4))
}
function solver(s,start){
 let f=compile(s),x=real(calc(start)),y=t=>real(f({x:t}))
 for(let i=0;i<80;i++){let h=1e-6*Math.max(1,Math.abs(x)),v=y(x);if(Math.abs(v)<1e-11)return x;x-=v*2*h/(y(x+h)-y(x-h))}
 throw Error('Prova un altro valore iniziale')
}
function operation(type,s,a,b){
 let fn=compile(s),f=x=>real(fn({x})),l=real(calc(a)),h=real(calc(b))
 if(type==='∫ Integrale'){let n=1024,step=(h-l)/n,v=f(l)+f(h);for(let i=1;i<n;i++)v+=(i%2?4:2)*f(l+i*step);return v*step/3}
 if(!Number.isInteger(l)||!Number.isInteger(h)||h<l||h-l>5000||Math.abs(l)>1e9)throw Error('Intervallo intero non valido')
 let v=type==='Σ Somma'?0:1;for(let i=l;i<=h;i++)v=type==='Σ Somma'?v+f(i):v*f(i);return v
}
function stats(s){let x=list(s),v=[['n',x.length],['Somma',m.sum(x)],['Media',m.mean(x)],['Mediana',m.median(x)],['Min',m.min(x)],['Max',m.max(x)],['σ',m.std(x,'uncorrected')],['Varianza',m.variance(x,'uncorrected')]];if(x.length>1)v.push(['s',m.std(x)]);return v.map(([k,a])=>k+' = '+fmt(a)).join('\n')}
function regression(kind,s,t){
 let a=list(s),b=list(t);if(a.length!==b.length||a.length<2)throw Error('Verifica le coppie x e y')
 let x=['Logaritmica','Potenza'].includes(kind)?a.map(Math.log):kind==='Inversa'?a.map(v=>1/v):a,y=['Esponenziale','Potenza'].includes(kind)?b.map(Math.log):b
 let X=x.map(v=>kind==='Quadratica'?[1,v,v*v]:[1,v]),T=m.transpose(X),w=m.flatten(m.lusolve(m.multiply(T,X),m.multiply(T,y))),pred=m.multiply(X,w)
 let r=1-m.sum(y.map((v,i)=>(v-pred[i])**2))/m.sum(y.map(v=>(v-m.mean(y))**2))
 return ({Lineare:'y = a + bx',Quadratica:'y = a + bx + cx²',Logaritmica:'y = a + b ln(x)',Esponenziale:'y = exp(a + bx)',Potenza:'y = exp(a) x^b',Inversa:'y = a + b/x'})[kind]+'\n'+w.map((v,i)=>'abc'[i]+' = '+fmt(real(v))).join('\n')+'\nR² = '+fmt(r)
}
function dist(kind,s,t,u){
 let x=+s,a=+t,b=+u,normal=z=>(1+m.erf((z-a)/b/Math.SQRT2))/2
 if(kind.startsWith('Normale')){if(!(b>0))throw Error('σ deve essere positiva');if(kind.endsWith('PDF'))return Math.exp(-.5*((x-a)/b)**2)/(b*Math.sqrt(2*Math.PI));if(kind.endsWith('CDF'))return normal(x);if(!(x>0&&x<1))throw Error('Probabilità tra 0 e 1');let l=a-10*b,h=a+10*b;for(let i=0;i<80;i++){let z=(l+h)/2;if(normal(z)<x)l=z;else h=z}return (l+h)/2}
 let bin=kind.startsWith('Bin');if(!Number.isInteger(x)||x<0||x>5000||a<0||bin&&(!Number.isInteger(a)||a<x||b<0||b>1))throw Error('Controlla i parametri')
 let sum=0,log=0;for(let i=0;i<=x;i++){if(i)log+=Math.log(bin?(a-i+1)/i:a/i);if(i===x||kind.endsWith('CDF'))sum+=bin?b===0?+(i===0):b===1?+(i===a):Math.exp(log+i*Math.log(b)+(a-i)*Math.log1p(-b)):Math.exp(log-a)}return sum
}
const fx='Funzione di x|x^2',lo='Da|0',up='A|2',mx='Matrice A · righe separate da ;|1 2; 3 4',data='Valori separati da spazi|2 4 5 7 9'
const forms={
'Equazioni':[['Coefficienti dal grado più alto al termine noto|1 -5 6'],s=>roots(s).map((x,i)=>'x'+(i+1)+' = '+fmt(x)).join('\n')],
'Sistemi':[['Coefficienti · una riga per equazione|2 1; 1 -1','Termini noti|7 2'],(s,t)=>m.flatten(m.lusolve(matrix(s),list(t)))],
'Solve':[['f(x) = 0|cos(x)-x','Valore iniziale|1'],solver],
'∫ Integrale':[[fx,lo,up],(...a)=>operation('∫ Integrale',...a)],
'Derivata':[[fx,'Punto x|2'],(s,t)=>{let f=compile(s),x=real(calc(t)),h=1e-5*Math.max(1,Math.abs(x));return (real(f({x:x+h}))-real(f({x:x-h})))/(2*h)}],
'Σ Somma':[[fx,lo,up],(...a)=>operation('Σ Somma',...a)],
'Π Prodotto':[[fx,'Da|1','A|5'],(...a)=>operation('Π Prodotto',...a)],
'Tabella':[[fx,lo,'A|10','Passo|1'],(s,a,b,c)=>{let f=compile(s),x=+a,n=Math.floor((b-x)/c+1e-9);if(!(n>=0&&n<=250))throw Error('Massimo 251 righe. Verifica il passo.');return 'x          f(x)\n'+Array.from({length:n+1},(_,i)=>{let t=x+i*c;return fmt(t).padEnd(11)+fmt(f({x:t}))}).join('\n')}],
'Statistica':[[data],stats],
'Regressione':[[['Lineare','Quadratica','Logaritmica','Inversa','Esponenziale','Potenza'],'x|1 2 3 4','y|2 4 5 8'],regression],
'Distribuzioni':[[['Normale PDF','Normale CDF','Normale inversa','Binomiale PDF','Binomiale CDF','Poisson PDF','Poisson CDF'],'x oppure probabilità|1','Media, n oppure λ|0','σ oppure p · ignorato per Poisson|1'],dist],
'Matrici':[[['det A','Inversa','Trasposta','Traccia','Autovalori','A × B','A + B','A − B','A²'],mx,'Matrice B · per operazioni binarie|2 0; 0 2'],(k,s,t)=>{let a=matrix(s);return ({'det A':()=>m.det(a),Inversa:()=>m.inv(a),Trasposta:()=>m.transpose(a),Traccia:()=>m.trace(a),Autovalori:()=>m.eigs(a).values,'A × B':()=>m.multiply(a,matrix(t)),'A + B':()=>m.add(a,matrix(t)),'A − B':()=>m.subtract(a,matrix(t)),'A²':()=>m.multiply(a,a)})[k]()}],
'Vettori':[[['Prodotto scalare','Prodotto vettoriale','Modulo','Angolo','Somma','Differenza','Versore'],'u|1 2 3','v|4 5 6'],(k,s,t)=>{let a=list(s),b=list(t);return({'Prodotto scalare':()=>m.dot(a,b),'Prodotto vettoriale':()=>m.cross(a,b),Modulo:()=>m.norm(a),Angolo:()=>Math.acos(m.dot(a,b)/m.norm(a)/m.norm(b))/factor(),Somma:()=>m.add(a,b),Differenza:()=>m.subtract(a,b),Versore:()=>m.divide(a,m.norm(a))})[k]()}],
'Basi e logica':[[['DEC','BIN','OCT','HEX'],['Converti','AND','OR','XOR','NOT','<<','>>'],'Numero A|15','Numero B|3'],(base,k,s,t)=>{let r={DEC:10,BIN:2,OCT:8,HEX:16}[base],parse=x=>{let v=parseInt(x,r);if(!Number.isSafeInteger(v)||Array.from(x.toLowerCase().replace(/^-/,'')).some(c=>!(parseInt(c,36)<r)))throw Error('Numero non valido');return v},a=parse(s),b=['Converti','NOT'].includes(k)?0:parse(t),v={Converti:a,AND:a&b,OR:a|b,XOR:a^b,NOT:~a,'<<':a<<b,'>>':a>>b}[k];return 'DEC  '+v+'\nBIN  '+v.toString(2)+'\nOCT  '+v.toString(8)+'\nHEX  '+v.toString(16).toUpperCase()}],
'Conversioni':[['Valore|1','Unità di partenza|km/h','Unità di arrivo|m/s'],(v,a,b)=>m.unit(real(calc(v)),a).toNumber(b)],
'Complessi':[[['Forma algebrica','Forma polare','Coniugato','Modulo','Parte reale','Parte immaginaria'],'Espressione|3+4i'],(k,s)=>{let z=calc(s);return({'Forma algebrica':()=>z,'Forma polare':()=>fmt(m.abs(z))+' ∠ '+fmt(m.arg(z)/factor())+' '+angle,Coniugato:()=>m.conj(z),Modulo:()=>m.abs(z),'Parte reale':()=>m.re(z),'Parte immaginaria':()=>m.im(z)})[k]()}],
'Fattori primi':[['Intero da 2 a 10¹²|360'],s=>{let x=+s,a=[];if(!(Number.isInteger(x)&&x>=2&&x<=1e12))throw Error('Intero non valido');for(let i=2;i*i<=x;i++)while(x%i===0){a.push(i);x/=i}if(x>1)a.push(x);return a.join(' × ')}],
'Rapporti':[['a|2','b|3','c|8'],(a,b,c)=>real(calc(b)*calc(c)/calc(a))],
'Gradi DMS':[['Gradi|45','Primi|30','Secondi|0'],(a,b,c)=>+a+(a.startsWith('-')?-1:1)*(b/60+c/3600)]
}
function panel(title='Menu'){
 body.replaceChildren();out.textContent='';$('h2').textContent=title
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
 function note(s){let p=document.createElement('p');p.textContent=s;body.append(p)}
 function grid(){let g=document.createElement('div');g.className='grid';body.append(g);return g}
 function insert(s){dlg.close();put(s)}
 if(title==='CALC'){
 const names=msVariables(),form=document.createElement('form');body.append(form)
 const inputs=names.map(n=>{const label=document.createElement('label'),input=document.createElement('input');label.textContent=n;input.value=fmt(vars[n]);label.append(input);form.append(label);return input})
 button(form,'Calcola',null).type='submit'
 form.onsubmit=e=>{e.preventDefault();try{const values=Object.fromEntries(names.map((n,j)=>[n,calc(inputs[j].value)]));compile(exp.value)(values);Object.assign(vars,values);dlg.close();done=false;equal()}catch{out.textContent='Verifica i valori e la formula.'}}
 }else if(title==='Menu'){
 let g=grid();for(let key of ['Cronologia','Memoria','Funzioni','Costanti','Foglio di calcolo',...Object.keys(forms),'Guida'])button(g,key,()=>panel(key))
 }else if(title==='Foglio di calcolo'){spreadsheet()}else if(title==='Guida'){
 note('CALC · Sette interfacce. CAS 89 integra il calcolo simbolico. I tasti e i menu sono adattati al web. Le funzioni disponibili sono condivise. La TI-59 ha una propria guida e schede programmabili. Grafica G4 aggiunge un piano cartesiano interattivo.')
 note('SHIFT, 2nd o 2ndF attivano le scritte sopra i tasti. Tocca DEG per passare a radianti o gradi centesimali. Norm cambia il formato del risultato.')
 note('Inserisci i decimali con il punto. Separa gli argomenti con una virgola. Le parentesi finali si chiudono automaticamente. Per esempio nthRoot(27,3).')
 note('Usa le frecce verticali per la cronologia. Con la tastiera del PC premi Invio per calcolare, Esc per cancellare. I risultati numerici sono approssimati. Integrale, derivata e Solve dipendono dall’intervallo o dal punto scelto.')
 note('La cronologia è locale a questo browser. Motore matematico Math.js.')
 }else if(title==='Cronologia'){
 if(!historyList.length)note('Premi = per salvare il primo calcolo.')
 for(let [s,v,a] of historyList){let b=button(body,s+' = '+v+'  ·  '+a,()=>{angle=a;exp.value=s;preview();dlg.close()});b.style='width:100%;margin-bottom:6px;overflow-wrap:anywhere;text-align:left'}
 if(historyList.length)button(body,'Cancella cronologia',()=>{historyList=[];hi=-1;try{localStorage.removeItem('trioH')}catch{}panel(title)})
 }else if(title==='Memoria'){
 note('Tocca una variabile per inserirla. STO salva il calcolo attuale nella variabile.')
 let g=grid();for(let name of Object.keys(vars).slice(1)){button(g,name+' = '+fmt(vars[name]),()=>insert(name));button(g,'STO → '+name,()=>{try{vars[name]=exp.value?calc(exp.value):vars.Ans;mode();panel(title)}catch{out.textContent='Controlla il calcolo'}})}
 button(g,'Azzera memorie',()=>{for(let k in vars)if(k!=='Ans')vars[k]=0;mode();panel(title)})
 }else if(title==='Costanti'){
 let g=grid();for(let [n,v] of Object.entries({'π':'π','e':'e','c · m/s':'299792458','g₀ · m/s²':'9.80665','G · SI':'6.67430e-11','h · J s':'6.62607015e-34','ℏ · J s':'1.054571817e-34','k · J/K':'1.380649e-23','Nₐ · mol⁻¹':'6.02214076e23','R · J/(mol K)':'8.314462618','qₑ · C':'1.602176634e-19','mₑ · kg':'9.1093837139e-31','mₚ · kg':'1.67262192595e-27'}))button(g,n,()=>insert(v))
 }else if(title==='Funzioni'||title==='Hyperboliche'){
 note('Scrivi la formula oppure scegli un simbolo. Usa la virgola tra argomenti e il punto per i decimali.')
 let field=document.createElement('input');field.value=exp.value;field.placeholder='Es. logb(81,3)';body.append(field)
 button(body,'Usa formula',()=>{exp.value=field.value;preview();dlg.close()})
 let g=grid();g.style.marginTop='12px'
 for(let k of title==='Hyperboliche'?['sinh','cosh','tanh','asinh','acosh','atanh']:[',','i','x','y','[',']','%','!',...allowed.filter(k=>!['eigenvalues','rank'].includes(k))])button(g,k,()=>{let s=k+(k.length>1?'(':'');if(field.value===exp.value)insert(s);else field.setRangeText(s,field.selectionStart,field.selectionEnd,'end')})
 }else{
 let [fields,run]=forms[title],form=document.createElement('form');body.append(form)
 if(title==='Rapporti')note('a : b = c : x')
 if(title==='Conversioni')note('Esempi di unità compatibili: cm e inch, m^2 e ha, degC e degF, kg e lb.')
 if(['Solve','Derivata','∫ Integrale','Tabella','Σ Somma','Π Prodotto'].includes(title))note('Angoli in '+angle+'. Usa x come variabile e il punto per i decimali.')
 let inputs=fields.map(f=>{let l=document.createElement('label'),arr=Array.isArray(f),el=document.createElement(arr?'select':'input');if(arr)f.forEach(v=>el.add(new Option(v,v)));else{let [n,v]=f.split('|');l.textContent=n;el.value=v;el.autocomplete='off';el.spellcheck=false;el.maxLength=450}l.append(el);form.append(l);return el})
 let submit=button(form,'Calcola',null);submit.type='submit'
 form.onsubmit=e=>{e.preventDefault();try{let v=run(...inputs.map(el=>el.value));if(/NaN|Infinity/.test(String(v)))throw Error('Risultato non definito');out.textContent=typeof v==='string'?v:fmt(v);if(typeof v!=='string'){out.append('\n');button(out,'Usa risultato',()=>{last=vars.Ans=v;exp.value='Ans';show(v);done=true;dlg.close()})}}catch(e){out.textContent=/^[A-ZÀ-Ú][a-zà-ú]+ /.test(e.message)&&!/(Cannot|Unexpected|Invalid|Value|Undefined|Function|Matrix|Dimension|No |Too |Unit|Syntax|Index|Parameter|Arguments)/.test(e.message)?e.message:'Verifica i dati e il dominio della funzione.'}out.scrollIntoView({block:'nearest'})}
 }
 if(title!=='Menu')button(body,'‹ Menu',()=>panel()).style.marginTop='14px'
}
dlg.onclick=e=>{if(e.target===dlg){let r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}}
forms['Disequazioni']=[[['> 0','< 0','≥ 0','≤ 0'],'Coefficienti in ordine decrescente|1 0 -4'],(op,s)=>{
 let a=list(s),z=roots(s).filter(v=>Math.abs(m.im(v))<1e-8).map(v=>m.re(v)).sort((a,b)=>a-b).filter((v,i,b)=>!i||Math.abs(v-b[i-1])>1e-9)
 let ans=[],sign=['> 0','≥ 0'].includes(op)?1:-1
 for(let i=0;i<=z.length;i++){
 let l=z[i-1],r=z[i],x=l==null?r==null?0:r-1:r==null?l+1:(l+r)/2
 if(sign*a.reduce((v,t)=>v*x+t,0)>0)ans.push((l==null?'(−∞':'('+fmt(l))+', '+(r==null?'+∞)':fmt(r)+')'))
 if(r!=null&&/[≥≤]/.test(op))ans.push('{'+fmt(r)+'}')
 }
 return ans.join(' ∪ ')||'∅'
}]
forms['Verifica']=[['Primo membro|sin(30)',['=','≠','>','<','≥','≤'],'Secondo membro|1/2'],(l,k,r)=>{let a=calc(l),b=calc(r);return m[{'=':'equal','≠':'unequal','>':'larger','<':'smaller','≥':'largerEq','≤':'smallerEq'}[k]](a,b)?'Vero':'Falso'}]
forms['Simulazione']=[[['Dado','Moneta'],'Numero di lanci|100'],(k,s)=>{let n=+s,a=k==='Dado'?[0,0,0,0,0,0]:[0,0];if(!Number.isInteger(n)||n<1||n>1e5)throw Error('Da 1 a 100000 lanci');while(n--)a[Math.floor(Math.random()*a.length)]++;return a.map((v,i)=>(a.length===2?['Testa','Croce'][i]:i+1)+'   '+v+'   ('+(100*v/s).toFixed(2)+'%)').join('\n')}]
const sheet={}
function spreadsheet(){
 note('5 colonne × 45 righe. Inserisci numeri o formule come =A1+B1 oppure =sum(A1:A5). I dati restano disponibili durante la sessione.')
 let wrap=document.createElement('div');wrap.style='overflow:auto;max-height:46dvh;margin:12px 0';let table=document.createElement('table');wrap.append(table);body.append(wrap)
 table.innerHTML='<thead style="position:sticky;top:0;background:#24272e"><tr><th></th>'+[...'ABCDE'].map(k=>'<th>'+k+'</th>').join('')+'</tr></thead>'
 let cells={},values={}
 function read(k,path=[]){
 if(path.includes(k)||!cells[k])throw Error('Riferimento non valido')
 if(k in values)return values[k]
 let s=sheet[k]||'0';s=s.replace(/^=/,'').replace(/([A-E])(\d+):([A-E])(\d+)/g,(_,a,b,c,d)=>{if(a!==c||+d>45||+d<+b)throw Error();return '['+Array.from({length:d-b+1},(_,i)=>a+(+b+i)).join(',')+']'}).replace(/\b[A-E]\d+\b/g,r=>'('+read(r,[...path,k])+')')
 return values[k]=real(calc(s))
 }
 function update(){values={};for(let [k,v] of Object.entries(cells))try{v.value=sheet[k]?fmt(read(k)):''}catch{v.value='Errore'}}
 for(let i=1;i<=45;i++){let tr=table.insertRow();tr.insertCell().textContent=i;for(let col of 'ABCDE'){let k=col+i,el=document.createElement('input');cells[k]=el;el.style='width:82px;padding:5px;margin:0;font-size:16px';el.setAttribute('aria-label',k);el.onfocus=()=>el.value=sheet[k]||'';el.onblur=()=>{sheet[k]=el.value;update()};el.onkeydown=e=>{if(e.key==='Enter')el.blur()};tr.insertCell().append(el)}}
 update()
}

window.addEventListener('hashchange',()=>{if(location.hash==='#svpam')render(5);if(location.hash==='#cas89')render(6)})
