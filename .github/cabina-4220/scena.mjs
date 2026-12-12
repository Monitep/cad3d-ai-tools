// Cabina esterna 4220 • modello in metri, asse Z dal mare all'ingresso
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const V=T.Vector3, pi=Math.PI, hpi=pi/2, {cos,sin,abs,pow,ceil,min,max}=Math
export const spots=[[-.84,1.08],[-1.01,2.52],[.87,3.55],[-.50,4.6],[-.49,6.83],[.57,5.83],[.91,6.74]]
export const mirrors=[[-1.275,1.45,3.90,.92,1.25,hpi,'desk'],[.229,1.09,4.794,.757,2.014,pi,'closet'],[1.359,1.517,6.715,.736,1.21,-hpi,'bath'],[-1.281,1.386,1.58,1.096,.621,hpi,'tv']]
export function build(){
 const buckets=new Map()
 let gr='all'
 const col=c=>new T.Color('#'+c)
 function add(g,m,x=0,y=0,z=0,r=null){
  let [color,tex='plain']=m.split('/')
  if(r)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...r)))
  g.translate(x,y,z)
  const p=g.attributes.position
  if(!g.index){let a=[];for(let i=0;i<p.count;i++)a.push(i);g.setIndex(a)}
  if(!g.attributes.normal)g.computeVertexNormals()
  const rgb=col(color), a=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++)rgb.toArray(a,i*3)
  g.setAttribute('color',new T.BufferAttribute(a,3))
  if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(2*p.count),2))
  const uv=g.attributes.uv,n=g.attributes.normal
  if(['wood','fabric','stone','rug','tiles','grain','curtain','deck'].includes(tex)){
    for(let i=0;i<p.count;i++){
      let x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=abs(n.getX(i)),ny=abs(n.getY(i)),nz=abs(n.getZ(i))
      let u=nx>nz?z:x,v=y
      if(ny>max(nx,nz)){u=x;v=z}
      if(tex==='rug'){u=(x+1.39)/2.78;v=1-z/7.56}
      if(tex==='tiles'){u=x/.65;v=z/.65}
      if(tex==='grain'){let t=u;u=v;v=t}
      if(tex==='fabric'){u*=3;v*=3}
      if(tex==='curtain'){u=(x+z)*1.8;v=y*1.8}
      uv.setXY(i,u,v)
    }
  }
  let key=gr+'|'+tex
  if(!buckets.has(key))buckets.set(key,[])
  buckets.get(key).push(g)
 }
 function bevel(w,h,d,r){
  r=min(w*.499,h*.499,d*.499,r)
  let steps=r>.022?3:2,span=[w,h,d],n=span.map(x=>ceil((x-2*r)/.063)+2*steps)
  let g=new T.BoxGeometry(1,1,1,...n),p=g.attributes.position,q=g.attributes.normal
  for(let i=0;i<p.count;i++){
   let c=[0,0,0],v=[0,0,0]
   for(let j=0;j<3;j++){
    let l=span[j]/2-r,k=Math.round((p.getComponent(i,j)+.5)*n[j])
    c[j]=max(-l,min(l,-l+(k-steps)/(n[j]-steps*2)*2*l))
    v[j]=min(0,k-steps)+max(0,k-n[j]+steps)
   }
   let a=new V(...v).normalize();q.setXYZ(i,a.x,a.y,a.z)
   p.setXYZ(i,c[0]+r*a.x,c[1]+r*a.y,c[2]+r*a.z)
  }
  return g
 }
 function box(m,x,y,z,w,h,d,r=0,rot=null,sub=0){
  const div=l=>sub?max(1,ceil(l/sub)):1
  let g=r?bevel(w,h,d,r):new T.BoxGeometry(w,h,d,div(w),div(h),div(d))
  add(g,m,x,y,z,rot)
 }
 function panel(m,x,y,z,w,h,ang=0,angX=0,res=.045){add(new T.PlaneGeometry(w,h,ceil(w/res),ceil(h/res)),m,x,y,z,[angX,ang,0,'YXZ'])}
 function tube(m,pts,r,steps=0,closed=false,N=8){
  let a=pts.map(p=>new V(...p))
  let path=steps?new T.CatmullRomCurve3(a,closed):new T.LineCurve3(a[0],a[1])
  add(new T.TubeGeometry(path,steps||1,r,N,closed),m)
 }
 function cyl(m,x,y,z,r,h,rot=null,bot=r,N=24){add(new T.CylinderGeometry(r,bot,h,N),m,x,y,z,rot)}
 function ball(m,x,y,z,w,h=w,d=w,rot=null){add(new T.SphereGeometry(1,24,16).scale(w,h,d),m,x,y,z,rot)}
 function torus(m,x,y,z,r,a,rot=null){add(new T.TorusGeometry(r,a,8,36),m,x,y,z,rot)}
 function grid(m,A,B,fn,rev=false,smooth=true){
  let p=[],i=[],uv=[]
  for(let b=0;b<=B;b++)for(let a=0;a<=A;a++){
   let k=p.length/3, l=k+A+1
   p.push(...fn(a/A,b/B));uv.push(a/A,b/B)
   if(b<B&&a<A)i.push(...(rev?[k,l,k+1,k+1,l,l+1]:[k,k+1,l,k+1,l+1,l]))
  }
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(i)
  if(smooth)g.computeVertexNormals()
  add(g,m)
 }
 const bronze='936846/metal',chrome='f2f6f7/metal',inox='c1bdb7/metal',dark='382426',gold='f4b770/metal',oak='deb999/wood',ash='e0c5ad/wood',wal='82523c/wood',white='fffefa',lit='ffefd2/light',horiz=[0,0,hpi],axz=[hpi,0,0], H=2.22
 const trim='955233/grain'
 // Involucro e finiture
 gr='base'
 box('ad8669',0,-.076,3.78,2.87,.15,7.61)
 panel('ffffff/rug',0,0,3.78,2.78,7.56,0,-hpi,.035)
 gr='roof'
 panel('fff7ea',0,H,3.78,2.78,7.56,0,hpi,.052)
 for(let z=.56;z<7.5;z+=.91)box('dbd3c4',0,H-.001,z,2.78,.002,.003)
 for(let [x,z] of spots){
  let r=z>5?.052:.034
  cyl(inox,x,H-.004,z,r,.007);cyl(lit,x,H-.009,z,r*.82,.006);torus(gold,x,H-.009,z,r*.95,.003,axz)
 }
 for(let z of [1.71,4.07,6.25]){
  cyl('faf5ed',-.04,2.205,z,.085,.027)
  cyl('ede8db',-.04,2.184,z,.071,.023)
  for(let i=0;i<24;i++)box('a29f98',-.04+.071*cos(i*pi/12),2.185,z+.071*sin(i*pi/12),.002,.01,.006,0,[0,-i*pi/12,0])
  cyl(white,-.04,2.168,z,.057,.01)
 }
 for(let z of [2.4,3.16]){cyl(chrome,.11,2.2,z,.028,.022);cyl(chrome,.11,2.174,z,.009,.038)}
 gr='left'
 panel(ash,-1.39,H/2,3.78,7.56,H,hpi)
 box(trim,-1.38,.036,3.78,.02,.072,7.56)
 gr='right'
 panel('ddd0bd',1.39,H/2,2.45,4.9,H,-hpi)
 box(trim,1.38,.036,2.45,.02,.072,4.9)
 // Testiera a coste e parete del divano
 for(let i=0;i<13;i++){
  let z=.106+i*.213
  box('ddc6ae/fabric',1.354,1.119,z,.071,2.202,.212,.013)

 }
 box('e1cbb3/wood',1.3,1.11,2.778,.174,2.22,.062)
 panel('ffffff/diamonds',1.211,H/2,3.833,2.101,H,-hpi,0,.034)
 box(trim,1.203,.034,3.832,.02,.068,2.105)
 gr='end'
 // Finestra, controtelaio e guarnizioni
 const wx=-.15,wy=1.394
 function contour(t,w,h,r){
   let j=Math.min(3,Math.floor(t*4)),f=t*4-j,a=(j+f)*hpi
   let x=(j===0||j===3?1:-1)*(w/2-r),y=(j<2?1:-1)*(h/2-r)
   return [wx+x+cos(a)*r,wy+y+sin(a)*r]
 }
 function rim(A,B,m,n=24){
  let pts=(a,i)=>{let [w,h,r,z]=a,j=Math.min(3,Math.floor(i/(n+1))),k=i-j*(n+1),t=(j+k/n)*hpi
   let x=(j===0||j===3?1:-1)*(w/2-r),y=(j<2?1:-1)*(h/2-r)
   return [wx+x+cos(t)*r,wy+y+sin(t)*r,z]}
  let N=(n+1)*4
  grid(m,N,5,(u,v)=>{let i=Math.round(u*N)%N,a=pts(A,i),b=pts(B,i);return a.map((q,k)=>q*(1-v)+v*b[k])},false)
 }
 let R=[[2.48,1.652,.001,.169],[1.84,1.392,.334,.169],[1.772,1.33,.327,.15],[1.691,1.252,.304,.015],[1.684,1.245,.302,.038],[1.62,1.188,.286,.038],[1.597,1.166,.275,.032],[1.567,1.136,.262,.015],[1.551,1.12,.256,-.006],[1.528,1.097,.244,-.022]]
 ;['e5dfd3','fcf5e9','fff9ee','899298/metal','e9edef/metal','69737a','262a2e','171f25',chrome].forEach((m,i)=>rim(R[i],R[i+1],m))
 box(ash,1.24,1.11,.07,.30,2.22,.15)
 box('e3dbcd',-.15,.284,.071,2.48,.573,.181)
 for(let s of [-1,1]){
  let x=wx+s*.254
  box('edf1f0/metal',x,wy,.019,.058,1.16,.045,.006)
  box('f0f3f4',x,wy,.044,.049,1.151,.003)
  for(let j=0;j<=10;j++)cyl(inox,x,wy-.51+j*.102,.048,.005,.006,axz,.006,8)
  for(let j=-5;j<=5;j++)cyl(inox,wx+j*.105,wy+s*.606,.041,.005,.005,axz,.005,8)
  for(let j=-3;j<=3;j++)cyl(inox,wx+s*.824,wy+j*.103,.041,.005,.005,axz,.005,8)
 }
 for(let j=0;j<4;j++)for(let k=0;k<5;k++){let [x,y]=contour((j+(k+.5)/5)/4,1.646,1.214,.292);cyl(inox,x,y,.041,.005,.006,axz,.005,8)}
 // Seduta finestra
 gr='all'
 box('b4a694/wood',-.02,.21,.272,2.7,.415,.527,.018)
 for(let i=0;i<3;i++){
   let x=-.93+i*.898
   box('f5ecde/fabric',x,.45,.34,.894,.112,.44,.025)
   box('f3e8d4/fabric',x,.632,.223,.894,.253,.107,.022)
 }
 gr='end'
 box('dfd6c6',0,2.153,.29,2.78,.128,.595,.014)
 box('968d83',0,2.086,.416,2.7,.007,.033)
 function drape(x,y,z,w,h,b,mat,n){
  grid(mat,n*14,40,(u,v)=>{
   let a=u*2*pi*n+.28*sin(v*4+u*5)+.2*cos(7*u+v*5)
   return [x+w*(u-.5)*(1+.18*(1-v))+.007*sin(a*2),y+v*h+.013*(1-v)*sin(a+1),z+b*(cos(a)+.21*cos(2*a))+.019*sin(u*7+6*v)]
  },z>1)
 }
 drape(.92,.513,.356,.41,1.566,.046,'eeebe3/curtain',7)
 drape(.911,.509,.443,.408,1.566,.06,'d3ccc5/curtain',6)
 // Mobile TV e decorazione a tutta parete
 gr='left'
 box('98765b/wood',-1.355,1.461,1.876,.068,1.506,2.72)
 panel('ffffff/mural',-1.319,1.461,1.876,2.72,1.506,hpi,0,.04)
 box('18171a',-1.302,1.386,1.58,.04,.661,1.145,.009)
 box('514b44/metal',-1.277,1.063,1.58,.007,.007,.054)
 box('e22e1f/light',-1.276,1.064,1.108,.005,.004,.006)
 // Sommier, materasso e piumino
 gr='all'
 const bz=1.555
 for(let x of [-.57,1.15])for(let z of [bz-.74,bz+.74]){
   cyl(gold,x,.16,z,.035,.317,null,.022);cyl(dark,x,.012,z,.024,.021)
 }
 box(wal,.304,.315,bz,2.018,.107,1.712,.016)
 box('fffcf8/fabric',.305,.477,bz,2.009,.257,1.709,.065)
 const sp=(v,p)=>Math.sign(v)*pow(abs(v),p)
 function cushion(m,x,y,z,len,w,h,ang,p=.50){
   function fn(u,v){
    let a=u*2*pi,t=(v-.5)*pi,k=sp(cos(t),p), xx=sp(cos(a),p),zz=sp(sin(a),p)
    let e=sin(23*xx+4*zz)+.75*sin(17*zz+6*xx)+.4*sin(43*zz)
    let X=xx*(len/2*k+.007*e*k),Y=h/2*sp(sin(t),.67)*(1+.046*e*k**3),Z=zz*(w/2*k+.004*e*k)
    return [x+cos(ang)*X-sin(ang)*Y,y+sin(ang)*X+cos(ang)*Y,z+Z]
   }
   grid(m,64,28,fn,true)
   tube('ece7e0/fabric',Array.from({length:72},(_,i)=>fn(i/72,.5)),.003,92,true,5)
 }
 for(let j of [-1,1]){
  cushion('fffdf6/fabric',1.148,.785,bz+j*.415,.524,.805,.17,1.15)
  cushion('fffefb/fabric',.976,.758,bz+j*.399,.486,.766,.191,.97)
 }
 // Piumino con pieghe e risvolto
 function cloth(u,v,fold){
   let a=fold?1+u*.36:u*1.848-.241,b=(v-.5)*(fold?2.185:2.165), f=max(0,-a),l=max(0,abs(b)-.807)
   let x=-.659+max(0,a)-.099*(1-Math.exp(-f*14)),z=Math.sign(b)*(min(.807,abs(b))+.101*(1-Math.exp(-14*l)))
   let crease=(.004*sin(15*b+sin(x*5)+x*4)+.003*cos(x*16+sin(b*4))+.002*sin(31*b-7*x)+.001*cos(44*b+9*x)+.005*sin(x*5+b*4))
   let s=fold?.044+.012*cos(v*5)+.011*sin(pi*u):0
   if(fold)x=.481+u*.36+.011*sin(4*b)
   let y=.665-Math.sqrt(f*f+l*l)*.81+.028*(f+l)+crease+s-.017*pow(Math.max(0,1-(1-u)*30),2)
   let c=sin(32*b-7*x)+.49*cos(64*b-5*x)
   x-=f*(.018*c+.064*sin(9*b))+.05*l*f*3
   z+=Math.sign(b)*l*(.024*sin(25*x)+.014*cos(46*x-7*b)+.16*f)
   y+=.0018*sin(48*x+7*b)*sin(b*9)+.003*c*pow(abs(b)/1.1,5)
   return [x,y,z+bz]
 }
 grid('faf9fc/fabric',100,126,(u,v)=>cloth(u,v,false),true)
 grid('fdfcfd/fabric',28,126,(u,v)=>cloth(u,v,true),true)
 for(let f of [false,true])for(let i=0;i<4;i++){
   let row=i<2
   tube('f9f6f2/fabric',Array.from({length:81},(_,k)=>cloth(row?k/80:i-2,row?i:k/80,f)),f?.007:.005,92,false,8)
 }
 grid('faf6f0/fabric',2,96,(u,v)=>{let [x,y,z]=cloth(0,v,true);return [x-.012*sin(pi*u),y-u*.047,z]},true)
 // Testiera con applique e interruttori
 gr='right'
 box('fff4d8/light',1.307,1.368,bz,.022,.241,.414,.008)
 for(let j of [-1,1]){
  let z=bz+j*.195
  let m='926244/bronze'
  grid(m,24,5,(u,v)=>[1.199+.096*v,1.368+.118*cos(u*pi),z-j*.145*sin(u*pi)],j>0)
  grid(m,24,6,(u,v)=>[1.199,1.368+.118*cos(u*pi),z-j*.145*v*sin(u*pi)],j>0)
  box('67462e/bronze',1.246,1.368,z,.093,.233,.005)
  tube('ad7f56/metal',Array.from({length:25},(_,i)=>[1.198,1.368+.118*cos(i*pi/24),z-j*.145*sin(i*pi/24)]),.0025,32)
 }
 function switches(x,y,z,n=2){
  box('ab9986/metal',x,y,z,.015,.083*n,.09,.003)
  for(let i=0;i<n;i++)box('d5c6b7/metal',x-.012,y+(i-(n-1)/2)*.079,z,.012,.075,.079,.003)
 }
 switches(1.303,1.122,bz)
 gr='all'
 for(let z of [.637,2.569]){
  box('48312b/wood',1.115,.49,z,.402,.051,.285,.017)
  box(wal,1.239,.299,z,.066,.379,.262,.008)
 }
 box('292526',1.1,.55,2.574,.208,.072,.16,.019)
 for(let j=0;j<4;j++)for(let i=0;i<3;i++)box('cecac2',1.063+j*.023,.589,2.523+i*.023,.018,.006,.017)
 box('efeee5',1.158,.587,2.548,.061,.005,.071)
 box('1c1a19',1.096,.604,2.626,.216,.041,.047,.015)
 for(let x of [1.011,1.18])box('242122',x,.585,2.626,.052,.045,.048,.014)
 // Dormeuse
 gr='all'
 for(let x of [.503,1.102])for(let z of [2.935,4.548])cyl(gold,x,.087,z,.024,.169,null,.014)
 box('74472c',.845,.156,3.778,.723,.073,1.861,.028)
 const saffron='f3b734/fabric'
 box(saffron,.824,.319,3.749,.763,.292,1.855,.075)
 box('f7bf3a/fabric',1.12,.582,3.74,.172,.51,1.87,.066,[0,0,-.08])
 box(saffron,.829,.428,4.686,.758,.566,.109,.04)
 for(let y of [.222,.414])tube('e7a52f/fabric',[[.438,y,2.887],[.438,y,4.616]],.003)
 cyl(bronze,1.193,1.159,4.046,.058,.033,horiz)
 tube(bronze,[[1.192,1.159,4.046],[1.128,1.16,4.043],[1.08,1.119,4.002]],.012,8)
 cyl('714529/metal',1.07,1.09,3.983,.039,.096,[-.54,0,-.37],.047)
 cyl(lit,1.051,1.05,4.006,.04,.01,[-.54,0,-.37])
 // Scrittoio, contenitore e sedia curva
 gr='left'
 box('c8ab88/wood',-1.339,1.455,3.90,.114,1.424,1.114,.012)
 box('695347/metal',-1.289,1.45,3.9,.024,1.28,.947)
 gr='all'
 box(ash,-1.083,.773,3.773,.601,.057,1.398,.028)
 box('b78d6d/wood',-1.097,.701,3.945,.532,.108,1.026,.018)
 box('e6c6a9/grain',-.825,.701,3.945,.024,.094,.993,.01)
 box('71513c',-.812,.731,3.945,.012,.008,.36)
 box(ash,-1.113,.647,3.264,.541,.022,.304,.007)
 box('d1b092/grain',-1.115,.713,3.124,.536,.129,.026,.008)
 for(let z of [3.28,4.52]){
   box('a49786/metal',-1.303,.966,z,.026,.114,.121,.005)
   cyl('342722',-1.283,.966,z,.033,.019,horiz)
   for(let j of [-1,1])cyl(inox,-1.271,.966,z+j*.013,.005,.009,horiz)
 }
 gr='all'
 const dx=-1.05,dz=4.238
 cyl(chrome,dx,.831,dz,.107,.041,null,.127)
 cyl(inox,dx,1.087,dz,.018,.5)
 cyl('faf0dc/glass',dx,1.109,dz,.035,.552)
 cyl(lit,dx,1.376,dz,.11,.21,null,.073,48)
 cyl('fbefdb/glass',dx,1.329,dz,.116,.308,null,.188,48)
 torus(chrome,dx,1.487,dz,.115,.003,axz)
 torus(chrome,dx,1.176,dz,.187,.003,axz)
 cyl(inox,-1.15,.152,4.254,.127,.299,null,.106)
 cyl('392f2c',-1.15,.302,4.254,.121,.005)
 torus(chrome,-1.15,.307,4.254,.123,.006,axz)
 const cx=-.561,cz=3.665
 for(let x of [-1,1])for(let z of [-1,1])box('4f3026/wood',cx+x*.201,.226,cz+z*.197,.04,.45,.042,.005,[.06*-z,0,x*.064])
 box(wal,cx,.432,cz,.483,.064,.504,.031)
 box('c8ad93/fabric',cx,.481,cz,.476,.066,.493,.032)
 function chair(u,v,r=0){
  let a=(u-.5)*pi*.94,rad=.26+.057*v+r
  return [cx+rad*cos(a),.432+(.428-.136*abs(a)**2)*v,cz+(.259+r)*sin(a)]
 }
 for(let r of [-.018,.018])grid('b09881/fabric',42,12,(u,v)=>chair(u,v,r),r>0)
 for(let v of [0,1])tube('c5a889/fabric',Array.from({length:27},(_,j)=>chair(j/26,v)),.018,44)
 for(let u of [0,1])tube('c5a889/fabric',[chair(u,0),chair(u,1)],.018)
 // Armadio a specchio e pouf
 gr='ward'
 box('a78971/wood',.597,1.106,5.323,1.575,2.214,.062,0,null,.105)
 for(let x of [-.168,1.363,.601])box(ash,x,1.107,5.066,.041,2.214,.5)
 box(ash,.605,.057,5.044,1.565,.107,.48)
 box(trim,.605,.042,4.808,1.562,.075,.026)
 box('bba28a/grain',.604,2.15,5.044,1.564,.14,.56)
 box('665748',.604,2.15,4.76,1.18,.094,.012)
 for(let i=0;i<6;i++)box('c3b4a1/metal',.604,2.106+i*.0173,4.748,1.185,.007,.015)
 box('65534d/metal',.23,1.089,4.813,.773,2.032,.034)
 box(ash,.977,.618,5.049,.744,.142,.494,.009)
 box('ac8b70/grain',.977,.614,4.801,.71,.003,.012)
 box('cc9157/fabric',.97,.298,5.019,.447,.39,.39,.044)
 cyl(chrome,.984,1.985,5.024,.013,.744,horiz)
 drape(1.202,.691,4.99,.251,1.29,.032,'e5e3de/curtain',5)
 box('fff6e5/fabric',.808,.727,5.006,.289,.059,.329,.024)
 box('fff9ef/fabric',.81,.778,5.01,.283,.053,.324,.02)
 // Ingresso: armadio su misura e cassaforte
 gr='all'
 box(oak,-1.379,1.114,6.314,.027,2.22,2.472)
 for(let z of [5.06,5.624,6.188,6.739,7.456])box(oak,-1.167,1.105,z,.446,2.215,.028)
 for(let y of [.072,2.16])box(oak,-1.163,y,6.26,.45,.124,2.423)
 for(let z of [5.34,5.903,6.463,7.1]){
   if(z===6.463)continue
   box('d2aa84/wood',-.919,1.138,z,.04,2.15,z>7?.708:.555,.006)
   cyl(gold,-.887,1.074,z+(z===5.34?.211:-.211),.014,.042,horiz)
   cyl(bronze,-.862,1.074,z+(z===5.34?.211:-.211),.041,.014,horiz)
 }
 for(let y of [.52,.876,1.286,1.7])box(ash,-1.171,y,6.457,.412,.035,.524)
 box('1b1b20',-1.173,1.034,6.454,.384,.277,.488,.018)
 box('302e32',-.976,1.037,6.456,.02,.223,.412,.012)
 box('1e1d1e',-.963,1.038,6.456,.017,.155,.299,.008)
 for(let i=0;i<3;i++)for(let j=0;j<4;j++)cyl(inox,-.949,1.084-j*.029,6.339+i*.032,.01,.006,horiz)
 box('807771/metal',-.94,1.033,6.519,.044,.1,.118,.016)
 for(let y of [1.761,1.452,1.208])box('eadac5',-.873,y,7.308,.054,.127,.126,.008)
 box('b6a48e/metal',-.841,1.444,7.308,.01,.037,.096)
 box('817868/metal',-.843,1.233,7.308,.01,.009,.088)
 gr='door'
 box(ash,0,1.11,7.594,2.78,2.22,.063)
 box('986f52/wood',-.511,1.048,7.535,.824,2.093,.054)
 panel('dbb694/wood',-.511,1.029,7.503,.785,2.034,pi)
 function handle(x,y,z,sg){
  cyl(chrome,x,y,z,.04,.024,axz)
  tube(chrome,[[x,y,z],[x,y,z-.048],[x+sg*.023,y,z-.059],[x+sg*.134,y,z-.059]],.014,12)
  ball(chrome,x+sg*.134,y,z-.059,.014)
 }
 handle(-.219,1,7.47,-1)
 box('272429',-.219,1.179,7.479,.103,.151,.041,.013)
 cyl(chrome,-.511,1.588,7.495,.014,.025,axz)
 box(inox,-.693,1.99,7.461,.244,.065,.067,.007)
 tube(inox,[[-.734,1.988,7.438],[-.486,2.035,7.348],[-.644,2.053,7.467]],.01,12)
 panel('fffdfa/placard',-.516,1.336,7.496,.28,.353,pi,0,.1)
 box(trim,-.496,.015,7.44,.834,.03,.127)
 // Bagno, porta aperta sul disimpegno
 gr='partition'
 for(let [z,d] of [[5.716,.767],[7.176,.767]]){
  box(ash,-.141,1.11,z,.091,2.22,d)
  panel('eee9e2/stone',-.094,1.11,z,d,2.22,hpi)
 }
 box(ash,-.14,2.111,6.442,.101,.218,.713)
 box(inox,-.141,.036,6.446,.122,.075,.706)
 for(let z of [6.097,6.798])box('b09c88/metal',-.14,1.003,z,.113,2.006,.021)
 box('e3c4a4/wood',-.235,1.011,7.143,.038,1.963,.666,0,null,.07)
 cyl(chrome,-.271,1.06,7.373,.036,.064,horiz)
 tube(chrome,[[-.298,1.06,7.373],[-.298,1.06,7.251]],.014)
 // Rivestimento e mosaico
 gr='all'
 box('e6dcd0',.648,.031,6.477,1.479,.061,2.166)
 panel('ffffff/tiles',.648,.063,6.472,1.479,2.166,0,-hpi,.035)
 gr='right'
 panel('fbf7f2/stone',1.387,1.11,6.47,2.18,H,-hpi)
 gr='ward'
 panel('f2eee8/stone',.649,1.11,5.369,1.483,H)
 gr='door'
 panel('faf8f6/stone',.651,1.11,7.553,1.48,H,pi)
 // Box doccia con doccetta e ripiano
 gr='all'
 box('f1f0ee',.639,.087,5.786,1.443,.055,.796,.026)
 cyl(inox,1.113,.119,5.692,.054,.009)
 for(let z of [5.385,6.147])box(chrome,.721,.134,z,1.306,.04,.02)
 for(let x of [.186,.722,1.37])cyl(chrome,x,1.092,6.147,.013,1.94)
 box('a9d8df/glass',.784,1.101,6.148,1.174,1.906,.009)
 box(chrome,.781,2.048,6.147,1.203,.021,.022)
 box('bce3ed/glass',.447,1.102,6.169,.48,1.908,.01)
 tube(chrome,[[.669,1.019,6.164],[.669,1.035,6.215],[.669,1.308,6.215],[.669,1.321,6.166]],.011,14)
 cyl(chrome,.923,1.503,5.453,.016,.807)
 for(let y of [1.117,1.899])cyl(inox,.923,y,5.421,.028,.102,axz)
 cyl(chrome,.916,.998,5.466,.034,.364,horiz)
 for(let x of [.807,1.03])cyl(chrome,x,.998,5.423,.022,.104,axz)
 tube(chrome,[[.917,.979,5.467],[.91,.56,5.514],[.699,.426,5.575],[.655,.846,5.59],[.896,1.606,5.532]],.011,38)
 tube(chrome,[[.903,1.59,5.539],[.894,1.679,5.555],[.845,1.753,5.692]],.021,12)
 cyl(chrome,.841,1.757,5.705,.074,.042,[.72,0,0])
 cyl('90999b',.841,1.738,5.685,.065,.008,[.72,0,0])
 tube(chrome,[[1.377,.997,5.828],[1.319,1.023,5.829],[1.311,1.407,5.829],[1.377,1.428,5.829]],.016,12)
 box(inox,1.218,1.116,5.52,.307,.019,.244,.009)
 for(let y of [1.136,1.174])tube(chrome,[[1.054,y,5.374],[1.058,y,5.621],[1.378,y,5.644]],.006,11)
 cyl(chrome,.359,1.224,5.448,.052,.245)
 cyl('eee9df',.359,1.228,5.442,.055,.155)
 // Lavabo, specchiera e sanitari
 gr='right'
 box(inox,1.374,1.517,6.715,.028,1.23,.758,.013)
 for(let z of [6.302,7.123])box(lit,1.344,1.54,z,.043,1.144,.049,.015)
 gr='all'
 box('fffbf5',1.146,.801,6.833,.465,.128,1.189,.021)
 box(white,.951,.866,6.837,.077,.055,1.178,.018)
 box(white,1.316,.866,6.837,.116,.055,1.178,.018)
 for(let z of [6.29,7.166])box(white,1.13,.862,z,.305,.066,z>7?.519:.108,.016)
 cyl(inox,1.165,.871,6.627,.037,.01)
 cyl(chrome,1.293,.991,6.903,.031,.208)
 tube(chrome,[[1.294,1.05,6.903],[1.256,1.05,6.879],[1.162,1.05,6.821],[1.149,1.033,6.816]],.019,13)
 box(chrome,1.259,1.119,6.881,.122,.019,.034,.007)
 cyl(chrome,1.16,.403,6.702,.042,.68)
 cyl(inox,1.211,.418,6.409,.102,.329)
 for(let y of [.442,.483])tube(chrome,[[1.378,y,6.828],[1.147,y,6.838],[1.147,y,7.418],[1.378,y,7.42]],.009,15)
 for(let i=0;i<2;i++){
  cyl('faf6ea',1.222,.506,7.19+i*.119,.057,.105)
  cyl('9e8a73',1.222,.559,7.19+i*.119,.019,.005)
  cyl(chrome,1.321,1.303,7.231+i*.108,.039,.127)
  cyl('ffffff',1.321,1.281,7.231+i*.108,.036,.13)
 }
 tube(chrome,[[1.263,1.507,7.545],[1.254,1.507,7.368],[1.079,1.507,7.412],[1.052,1.507,7.378]],.009,9)
 cyl('d9dddd/metal',1.052,1.53,7.342,.105,.013,[hpi,0,.42])
 torus(inox,1.052,1.53,7.339,.105,.006,[0,.42,0])
 gr='all'
 box('fcfbf7',.536,.351,7.443,.351,.255,.212,.059)
 ball('fffdf7',.536,.341,7.266,.193,.144,.284)
 ball('eeeae4',.536,.453,7.261,.197,.038,.291)
 ball('fffefa',.536,.491,7.257,.194,.028,.286)
 gr='door'
 box('cac7c4/metal',.536,1.099,7.535,.217,.151,.021,.007)
 for(let i=0;i<2;i++)cyl(chrome,.483+i*.096,1.1,7.517,.035,.022,axz)
 return Array.from(buckets,([key,arr])=>{let [group,tex]=key.split('|');return {group,tex,geo:mergeGeometries(arr)}})
}
