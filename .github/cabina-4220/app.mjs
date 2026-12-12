import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {build,spots,mirrors} from './scena.mjs'
const $=s=>document.querySelector(s),pi=Math.PI, {sin,cos,min,max,hypot}=Math
let seed=1786
const ran=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function pattern(w,h,draw,grain=0){
 const a=document.createElement('canvas');a.width=w;a.height=h
 const c=a.getContext('2d',{willReadFrequently:true})
 function rect(color,x=0,y=0,W=w,H=h){c.fillStyle=color;c.fillRect(x,y,W,H)}
 draw(c,rect)
 if(grain){
  let pic=c.getImageData(0,0,w,h),d=pic.data
  for(let i=0;i<d.length;i+=4){let f=1-grain*(ran()+ran()-.87);for(let j=0;j<3;j++)d[i+j]*=f}
  c.putImageData(pic,0,0)
 }
 let t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
function fabrics(){
 let tex={}
 tex.wood=tex.grain=pattern(512,512,(c,r)=>{
   r('#fdfbf9')
   for(let j=0;j<990;j++){
    c.strokeStyle='rgba(99,64,42,'+ran()*.14+')';c.lineWidth=.25+ran()*1.74;c.beginPath()
    let x=ran()*512,y=ran()*690-240,l=130+ran()*300,a=ran()*6
    for(let i=0;i<14;i++)c.lineTo(x+.72*sin(i*.36+a)+1.4*sin((i*l/14+y)*.021+x*.05),y+i*l/14)
    c.stroke()
   }
 },.042)
 tex.fabric=pattern(384,384,(c,r)=>{r('#fffefd');for(let i=0;i<384;i+=3){r('#edeae8',0,i,384,1);r('#eeeeee',i,0,1,384)}},.104)
 tex.curtain=pattern(256,256,(c,r)=>{
  r('#fff')
  c.strokeStyle='#a5a3a2';c.lineWidth=1.2
  for(let i=-1;i<5;i++)for(let j=-1;j<5;j++){
   let x=i*64+(j%2)*32,y=64*j
   c.beginPath();c.moveTo(x,y);c.lineTo(x+32,y+22);c.lineTo(x+32,y+64);c.lineTo(x+64,y+86);c.stroke()
  }
 },.09)
 tex.rug=pattern(512,1536,(c,r)=>{
   r('#d07641')
   r('#eda842',89,0,423,681);r('#ef8a55',0,0,89,699);r('#f29a4f',130,460,382,344)
   r('#9aa990',0,640,512,346);r('#90a295',0,678,306,275);r('#b7b589',180,641,145,176)
   r('#aeadaa',0,489,116,237);r('#aa9f83',0,726,116,201);r('#b9b19f',0,938,512,102)
   r('#e49b62',0,1028,512,508)
 },.179)
 tex.diamonds=pattern(1024,1024,(c,r)=>{
  r('#f2eada')
  const w=1024/9,h=1024/5
  function poly(color,...p){c.beginPath();for(let j=0;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);c.closePath();c.fillStyle=color;c.strokeStyle=color;c.lineWidth=1.4;c.stroke();c.fill()}
  for(let i=-2;i<12;i++)for(let j=-2;j<7;j++){
    let a=w*i,b=h*j
    poly('#9f532c',a,b,a+w/2,b-h/2,a+w,b,a+w/2,b+h/2)
    poly('#6cb9b7',a,b,a+w/2,b+h/2,a+w/4,b+h*.75,a-w/4,b+h*.25)
  }
 },.066)
 tex.tiles=pattern(512,512,(c,r)=>{
  r('#ccc6b8')
  for(let i=0;i<10;i++)for(let j=0;j<10;j++)r((i+j)%2?'#302e30':'#f9f8ef',i*51.2+1.6,j*51.2+1.6,48,48)
 },.04)
 tex.stone=pattern(512,512,(c,r)=>{
  let v=Array.from({length:256},()=>ran())
  function noise(x,y,n){
    let u=x*n,w=y*n,a=Math.floor(u),b=Math.floor(w),l=u-a,h=w-b
    l*=l*(3-2*l);h*=h*(3-2*h)
    let f=(i,j)=>v[(((i+n)%n)*29+((j+n)%n)*47)&255]
    return (1-l)*((1-h)*f(a,b)+h*f(a,b+1))+l*((1-h)*f(a+1,b)+h*f(a+1,b+1))
  }
  let im=c.createImageData(512,512)
  for(let i=0;i<512*512;i++){
   let x=(i%512)/512,y=(i>>9)/512
   let f=0;for(let j=2;j<256;j*=2)f+=noise(x,y,j)/j
   let d=Math.abs(sin(pi*(x*2+y+f*2.7+.23*noise(x,y,16))))
   let u=250-43*Math.exp(-33*d)-24*Math.exp(-7*d)-f*12
   im.data.set([u+2,u,u-1,255],i*4)
  }
  c.putImageData(im,0,0)
 },.023)
 tex.placard=pattern(128,176,(c,r)=>{r('#eee5d2');r('#247660',9,10,26,22);for(let i=0;i<13;i++)r('#817869',42,10+i*2,53+ran()*23,1);for(let j=0;j<2;j++){r('#796b61',10,46+32*j,107,18);r('#e5dcc6',11,47+32*j,105,16);for(let i=0;i<21;i++)r('#877568',12+i*5,47+32*j,1,6)}for(let i=0;i<14;i++)r('#807464',10,110+3*i,85+ran()*23,1)})
 tex.mural=pattern(1400,784,panorama,.133);tex.mural.wrapS=tex.mural.wrapT=T.ClampToEdgeWrapping
 return tex
}
// Capriccio architettonico, con portico e campanile ispirati alla carta da parati
function panorama(c,r){
 let g=c.createLinearGradient(0,0,0,784)
 g.addColorStop(0,'#a5bac1');g.addColorStop(.55,'#fff2dc');g.addColorStop(1,'#ffb068');r(g)
 function stone(x,y,w,h,tone){
  r(tone,x,y,w,h)
  for(let j=0;j<h;j+=11)for(let k=0;k<w;k+=29)r('rgba(70,35,28,'+(ran()*.17)+')',x+k,y+j,min(w-k,28),min(h-j,10))
  r('#fff3cd99',x,y,5,h)
 }
 function cornice(x,y,w){
   r('#69473a',x,y,w,12);r('#d6a472',x-3,y-3,w+6,10);r('#f7d6a5',x-7,y-5,w+14,4)
   for(let i=0;i<w-9;i+=12)r('#8f6249',x+i,y+4,6,6)
 }
 function arch(x,y,w,h){
  for(let j=3;j>=0;j--){
   c.beginPath();c.fillStyle=['#492d26','#cf9963','#926042','#f7d6a1'][j]
   let R=w*.5+j*3
   c.arc(x,y,R,Math.PI,0);c.lineTo(x+R,y+h);c.lineTo(x-R,y+h);c.closePath();c.fill()
  }
  r('#c38857',x-w*.5-5,y-5,w+10,5);r('#352520',x-w*.5+3,y+1,w-5,h-2)
  r('#b58059',x-3,y-1,6,h)
 }
 function tower(x,y,s){
  c.save();c.translate(x,y);c.scale(s,s)
  stone(-74,0,148,690,'#e1ae77');stone(50,0,34,690,'#925435')
  c.fillStyle='#653a32';c.beginPath();c.moveTo(-77,0);c.lineTo(-8,-139);c.lineTo(84,0);c.fill()
  for(let k=0;k<4;k++){
    let t=k*152
    for(let j=0;j<3;j++)arch(-49+j*42,t+54,22,65)
    cornice(-79,t,170);cornice(-79,t+132,170)
  }
  c.restore()
 }
 for(let i=0;i<42;i++)stone(i*36,437+ran()*90,42,270,'#d3a877')
 tower(276,199,.91);tower(699,320,.63)
 stone(318,388,884,389,'#e1b580')
 for(let i=0;i<16;i++)arch(354+i*54,449,23,56)
 cornice(310,385,889);cornice(310,537,889)
 tower(1109,158,1.14);tower(1309,69,1.34)
 for(let i=0;i<26;i++)arch(28+i*55,604,36,91)
 cornice(0,556,1400);cornice(0,702,1400)
 function tree(x,y,w,h){
   r('#4d3327',x-5,y,11,h)
   for(let i=0;i<1250;i++){
    let a=ran()*pi*2,l=Math.sqrt(ran()),u=cos(a)*l,v=sin(a)*l
    c.fillStyle=['#433a25','#6b602f','#7d7237','#af8a3c','#dbc36a'][max(0,min(4,Math.floor(ran()*2.9+.43-u*.92-v*.72)))]
    c.beginPath();c.arc(x+u*w,y+v*h,2+ran()*6,0,2*pi);c.fill()
   }
 }
 for(let i=0;i<5;i++){tree(28+57*i,480+15*i,36,241-i*29);tree(922+i*54,667,44,68)}
 for(let i=0;i<4400;i++)r(['#737035','#9b7f3e','#d1b356','#453929'][Math.floor(ran()*4)],ran()*1400,719+ran()*62,5+ran()*8,8+ran()*11)
 cornice(0,762,1400);r('#9e603a',0,775,1400,12)
}
const stage=$('#stage'), loader=$('#loader'), caption=$('#caption'), buttons=[...document.querySelectorAll('nav button')]
const clamp=(a,b,c)=>max(b,min(c,a))
const views=[
 [-.474,1.38,4.649,.17,-.223,.925],
 [-1.11,1.348,1.076,2.69,-.216,.905],
 [-.884,1.353,2.021,.312,-.028,1],
 [-.585,1.415,6.44,1.55,-.258,.827],
 [-.408,1.382,4.22,-3.012,-.19,.9]
]
const scene=new T.Scene(),eye=new T.PerspectiveCamera(70,1,.022,64)
const mapCam=new T.OrthographicCamera(-1,1,1,-1,.01,64)
let renderer,groups={},which=0,state=[...views[0]],overview=false,az=-.32,el=1.03,scale=1
let frame=0,tween=null,ready=false,low=matchMedia('(prefers-reduced-motion: reduce)').matches
const held=new Set(),topBtn=$('#overview'),info=$('#info'),dialog=$('dialog')
let simple=new URLSearchParams(location.search).has('panorama')
// Proiezione prospettica su Canvas 2D delle sei facce renderizzate dal modello
let prev=-1,faceSet=null,active=-1,refresh
const pano=$('#pano'),surface=pano.getContext('2d',{alpha:false})
function panoramaMode(){
 simple=true
 stage.width=1;stage.height=1;stage.style.opacity=0
 document.body.classList.add('panoramic')
 $('#walk').textContent='Scegli una delle cinque viste. Allarga due dita per avvicinarti.'
 $('#bird').textContent='Il cubo apre lo spaccato della cabina. Toccalo di nuovo per rientrare.'
 $('#keys').textContent='In modalità panoramica puoi cambiare posizione con i tasti da 1 a 5, orientarti con le frecce e usare la rotellina per lo zoom.'
 $('#mode').href='./'
 $('#mode').textContent='Prova la modalità 3D'
 addEventListener('resize',()=>{eye.aspect=stage.clientWidth/stage.clientHeight;request()})
 eye.aspect=stage.clientWidth/stage.clientHeight
 ready=true;mark();request()
}
function renderPano(){
 let k=overview?5:which
 if(prev!==k){
  prev=k
  let img=new Image(),url='./pano/'+k+'.webp'
  img.onload=()=>{
   if(k!==prev)return
   if(k!==5){
    let temp=document.createElement('canvas'),c=temp.getContext('2d',{willReadFrequently:true,alpha:false})
    temp.width=img.width;temp.height=img.height
    c.drawImage(img,0,0)
    faceSet=new Uint32Array(c.getImageData(0,0,img.width,img.height).data.buffer)
    temp.width=temp.height=1
   }else $('#cut').src=url
   $('#cut').hidden=k!==5;pano.hidden=k===5
   loader.hidden=true;active=k;request()
   if(!document.body.classList.contains('ready')){document.body.classList.add('ready');hint('Trascina per guardarti intorno',3900)}
  }
  img.onerror=()=>{if(prev!==k)return;loader.hidden=false;loader.innerHTML='<div>Impossibile caricare la vista.</div><button onclick="location.reload()">Riprova</button>'}
  img.src=url
 }
 if(k!==active||overview||!faceSet)return
 clearTimeout(refresh)
 let moving=pointers.size>0||held.size>0
 if(moving)refresh=setTimeout(()=>{if(!pointers.size&&!held.size)request()},140)
 let w=stage.clientWidth,h=stage.clientHeight
 const ratio=Math.min(devicePixelRatio,Math.sqrt((moving?246000:1740000)/(w*h)))
 w=Math.round(w*ratio);h=Math.round(h*ratio)
 if(pano.width!==w||pano.height!==h){pano.width=w;pano.height=h}
 const frame=surface.createImageData(w,h),pixels=new Uint32Array(frame.data.buffer),data=faceSet
 const cy=cos(state[3]),sy=sin(state[3]),cp=cos(state[4]),sp=sin(state[4]),r=2*Math.tan(eye.fov*pi/360)/h
 const abs=Math.abs
 for(let y=0,i=0;y<h;y++){
  const py=(h*.5-y-.5)*r,Y=py*cp+sp,ay=abs(Y),q=py*sp-cp
  for(let x=0;x<w;x++,i++){
   const px=(x+.5-w*.5)*r,X=px*cy-q*sy,Z=px*sy+q*cy,ax=abs(X),az=abs(Z)
   let off,u,v,d
   if(az>=ax&&az>=ay){
    d=448/az;off=Z<0?0:1792;u=Z<0?X:-X;v=-Y
   }else if(ax>=ay){
    d=448/ax;off=X>0?896:896*2688;u=X>0?Z:-Z;v=-Y
   }else{
    d=448/ay;off=896*2688+(Y>0?896:1792);u=X;v=Y>0?-Z:Z
   }
   u=min(894.999,max(0,447.5+u*d));v=min(894.999,max(0,447.5+v*d))
   let ix=u|0,iy=v|0,base=off+ix+2688*iy
   if(moving){pixels[i]=data[base];continue}
   let a=((u-ix)*16)|0,b=((v-iy)*16)|0
   let aa=(16-a)*(16-b),ab=a*(16-b),ba=b*(16-a),bb=a*b
   let one=data[base],two=data[base+1],three=data[base+2688],four=data[base+2689]
   let rb=((one&16711935)*aa+(two&16711935)*ab+(three&16711935)*ba+(four&16711935)*bb)>>>8
   let g=((one&65280)*aa+(two&65280)*ab+(three&65280)*ba+(four&65280)*bb)>>>8
   pixels[i]=4278190080|(rb&16711935)|(g&65280)
  }
 }
 surface.putImageData(frame,0,0)
}

async function illumination(){
 const r=await fetch('luce.bin')
 if(!r.ok||!window.DecompressionStream)return null
 let bytes=await r.arrayBuffer()
 if(new Uint8Array(bytes)[0]!==31)return new Int8Array(bytes)
 return new Int8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
}
function group(k){if(!(k in groups)){let g=new T.Group();groups[k]=g;scene.add(g)}return groups[k]}
function setEnvironment(){
 const env=pattern(512,256,(c,r)=>{
  let gradient=c.createLinearGradient(0,0,0,256)
  ;['#bcb2ac','#fcebd4','#fffffa','#b58f65','#e6d5bd','#6c5649','#392a23','#a99987','#b5a48b','#473c3c','#e4ded2'].forEach((q,i)=>gradient.addColorStop(i/10,q));r(gradient)
  for(let i=0;i<20;i++)r('#302e2c70',ran()*512,61,ran()*31,103)
  r('#edf7ff',80,67,48,72);r('#fff8d8',310,78,17,51);r('#e6f4ff',439,60,65,58)
 })
 env.mapping=T.EquirectangularReflectionMapping
 return env
}
function ocean(photo){
 photo.wrapS=photo.wrapT=T.MirroredRepeatWrapping
 let m=new T.ShaderMaterial({uniforms:{sea:{value:photo}},
 vertexShader:'varying vec3 v;void main(){vec4 wp=modelMatrix*vec4(position,1.0);v=wp.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*wp;}',
 fragmentShader:`varying vec3 v;uniform sampler2D sea;
 void main(){
 vec3 d=normalize(v);
 float u=.55+atan(d.x,-d.z)*1.62;
 float y=.331-asin(d.y)*.87;
 vec3 c=texture2D(sea,vec2(u,1.-clamp(y,.005,.998))).rgb;
 c=mix(c*vec3(1.,1.16,1.29),vec3(.94,.97,.99),y<.328?.44:.235);
 c=mix(c,vec3(.63,.815,.929),.32*(1.-smoothstep(-.05,.32,y)));
 gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
 #include <colorspace_fragment>
 }`})
 let o=new T.Mesh(new T.PlaneGeometry(2.71,2.3),m)
 o.position.set(-.15,1.36,-.065);group('sea').add(o)
}
function makeMirrors(){
 for(let [x,y,z,w,h,ang,id] of mirrors){
  let mat=id==='tv'?'mix(vec3(.006,.006,.008),base.rgb,.115)':'base.rgb*vec3(.88,.9,.91)'
  let sh={...Reflector.ReflectorShader}
  sh.fragmentShader=sh.fragmentShader.replace('blendOverlay( base.rgb, color )',mat)
  const mirror=new Reflector(new T.PlaneGeometry(w,h),{textureWidth:512,textureHeight:512,multisample:0,clipBias:.00035,shader:sh})
  mirror.position.set(x,y,z);mirror.rotation.y=ang
  const on=mirror.onBeforeRender
  mirror.onBeforeRender=function(r,s,c,...rest){
    if(c!==eye||overview||(state[2]<4.7&&id==='bath')||(state[2]>5.2&&id!=='bath'))return
    const saved=groups.mirrors.visible
    groups.mirrors.visible=false
    on.call(this,r,s,c,...rest)
    groups.mirrors.visible=saved
  }
  group('mirrors').add(mirror)
 }
}
function room(light){
 const meshes=build(),textures=fabrics(),env=setEnvironment()
 let count=0,total=meshes.reduce((s,q)=>s+q.geo.attributes.position.count,0)
 if(light?.length!==total*3)throw Error('Modello incompleto')
 for(let {group:key,tex,geo} of meshes){
  let attr=geo.attributes.color,colors=attr.array
  for(let i=0;i<attr.count;i++,count++){
   if(tex==='light')continue
   let f=light?light[count]:66
   for(let j=0;j<3;j++){
    let a=light&&j!==1?light[count+(j===0?total:total*2)]:0
    let l=Math.pow((f+a)/78,2)*1.21; if(tex==='fabric'||tex==='curtain'||tex==='stone'||tex==='plain')l=l<.71?l:.71+.46*(1-Math.exp(-2.39*(l-.71)));colors[i*3+j]*=l
   }
  }
  let m=new T.MeshBasicMaterial({map:textures[tex]||null,vertexColors:true,side:T.DoubleSide})
  if(tex==='bronze'){m.envMap=env;m.combine=T.MultiplyOperation;m.reflectivity=.65}
  if(tex==='glass'){m.transparent=true;m.opacity=.175;m.depthWrite=false;m.forceSinglePass=true}
  if(tex==='metal'||tex==='glass'){m.envMap=env;m.combine=T.MixOperation;m.reflectivity=tex==='metal'?.63:.42}
  let obj=new T.Mesh(geo,m);group(key).add(obj)
 }
 makeMirrors()
 const glow=pattern(128,128,(c,r)=>{
  let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fffae2');g.addColorStop(.12,'#ffd9a98c');g.addColorStop(.4,'#ffb56726');g.addColorStop(1,'#ffb76600');r(g)
 })
 for(let [x,z] of spots){
   let sprite=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,opacity:.63,depthWrite:false,blending:T.AdditiveBlending}))
   sprite.position.set(x,2.171,z);sprite.scale.setScalar(.43);group('roof').add(sprite)
 }
}
function request(){if(!frame)frame=requestAnimationFrame(draw)}
function size(){
 let w=stage.clientWidth,h=stage.clientHeight
 renderer.setPixelRatio(min(devicePixelRatio,1.9,Math.sqrt(2350000/(w*h))))
 renderer.setSize(w,h,false);eye.aspect=w/h
 request()
}
function draw(time){
 frame=0
 if(!ready)return
 let now=performance.now(),delta=min(.05,(now-last)/1000);last=now
 if(tween){
   let a=clamp((now-tween.start)/tween.duration,0,1),k=a*a*(3-2*a)
   state=tween.from.map((v,i)=>v+(tween.to[i]-v)*k)
   if(tween.route&&a<1){
    let {path,dist}=tween.route,d=k*dist[dist.length-1],j=1
    while(j<dist.length-1&&dist[j]<d)j++
    let f=(d-dist[j-1])/max(.001,dist[j]-dist[j-1])
    state[0]=path[j-1][0]*(1-f)+path[j][0]*f
    state[2]=path[j-1][1]*(1-f)+path[j][1]*f
   }
   if(a>=1)tween=null;else request()
 }
 if(held.size){moveKeys(delta);request()}
 const [x,y,z,yaw,pitch,zoom]=state
 eye.position.set(x,y,z);eye.rotation.set(pitch,-yaw,0,'YXZ')
 eye.fov=360/pi*Math.atan((eye.aspect<1?1.083: max(.535,.82/Math.pow(eye.aspect,.66)))/zoom)
 eye.updateProjectionMatrix()
 if(simple){renderPano();return}
 for(let g of Object.values(groups))g.visible=true
 if(overview){
  let dx=sin(az)*cos(el),dy=sin(el),dz=cos(az)*cos(el)
  mapCam.position.set(dx*13,dy*13+.7,3.78+dz*13);mapCam.lookAt(0,.7,3.78)
  let a=Math.abs(sin(az)),b=Math.abs(cos(az))
  let h=max((3.13*b+7.86*a)/eye.aspect,(7.86*b+3.13*a)*dy+2.42*cos(el))*(eye.aspect<1?1.22:1.39)/scale
  mapCam.left=-h*eye.aspect/2;mapCam.right=h*eye.aspect/2
  mapCam.top=h*.5;mapCam.bottom=-h*.5;mapCam.updateProjectionMatrix()
  groups.sea.visible=groups.roof.visible=groups.mirrors.visible=false
  groups.left.visible=dx>-.07;groups.right.visible=dx<.07;groups.end.visible=dz>-.08;groups.door.visible=dz<.08
  if(dx<-.12)groups.partition.visible=false
  renderer.setClearColor(0x24373e,1);renderer.render(scene,mapCam)
 }else {renderer.setClearColor(0x242936,1);renderer.render(scene,eye)}
}
let last=0
function transition(next,ms=580){
 let from=state.slice(),target=next.slice()
 target[3]=from[3]+Math.atan2(sin(next[3]-from[3]),cos(next[3]-from[3]))
 if(low||!ms){state=target;tween=null}
 else tween={start:performance.now(),from,to:target,duration:ms}
 request()
}
let timer,fadeId
function hint(t='',ms=3600){
 clearTimeout(timer);caption.textContent=t;caption.hidden=!t
 if(t)timer=setTimeout(()=>caption.hidden=true,ms)
}
function mark(){
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===which&&!overview)))
 topBtn.setAttribute('aria-pressed',String(overview))
 topBtn.title=overview?'Rientra nella cabina':'Vista della cabina dall’alto';topBtn.setAttribute('aria-label',topBtn.title)
 $('#topLabel').textContent=overview?'Rientra':'Vista 3D'
 stage.setAttribute('aria-label',overview?'Spaccato tridimensionale della cabina':'Interno navigabile della cabina')
}
function go(i){
 let map=overview;overview=false;which=i;mark();hint()
 let next=views[i],d=hypot(state[0]-next[0],state[2]-next[2])
 clearTimeout(fadeId);stage.style.opacity=1
 if(simple){stage.style.opacity=0;transition(next,0)}
 else if(map||low)transition(next,0)
 else if(d>2||state[2]>4.74||next[2]>4.74){
   stage.style.opacity=.08
   fadeId=setTimeout(()=>{transition(next,0);stage.style.opacity=1},134)
 }else transition(next,530)
}
topBtn.onclick=()=>{
 clearTimeout(fadeId);stage.style.opacity=1
 overview=!overview;tween=null;mark()
 if(overview){az=eye.aspect<1?-.172:-1.281;el=eye.aspect<1?1.222:1.04;scale=1;hint(simple?'Tocca il cubo per rientrare':'Trascina per ruotare il modello')}
 else hint()
 request()
}
buttons.forEach((b,i)=>b.onclick=()=>go(i))
function walkable(x,z){
 if(x< -1.22||x>1.17||z<.637||z>7.354)return false
 if(z<2.526&&x>-.827)return false
 if(z>2.526&&z<4.786&&x>.301)return false
 if(z>2.925&&z<4.541&&x<-.661)return false
 if(z>3.317&&z<4.016&&x<-.117)return false
 if(z>4.735&&z<5.514&&x>-.294)return false
 if(z>4.91&&x<-.747)return false
 if(z>5.34&&x>-.34&&x<.065&&(z<6.208||z>6.682))return false
 if(z>5.34&&x>=.065&&(z<6.263||z>6.836||x>.781))return false
 if(z>6.685&&x>-.364)return false
 return true
}
function tap(x,y){
 if(overview)return
 if(simple){hint('Scegli una vista per spostarti',1900);return}
 let vec=new T.Vector3(x/stage.clientWidth*2-1,1-y/stage.clientHeight*2,.6).unproject(eye).sub(eye.position).normalize()
 let d=clamp(-state[1]/min(vec.y,-.02),.3,4)

 let l=state[0],z=state[2]
 const path=[[l,z]]
 for(let k=1;k<=64;k++){
  let a=state[0]+vec.x*d*k/64,b=state[2]+vec.z*d*k/64
  if(!walkable(a,b)){
   if(b>=3.29&&b<=4.05&&a<-.117&&z<4.75&&z>2.9)a=-.08
   else if(b>=2.54&&b<3.29&&a>.3&&z<4.75&&z>2.54)a=.27
   else if(b<=2.54&&a>-.83&&z<3.28&&l<-.55)a=-.872
   else if(b>=4.73&&b<5.59&&a>-.32&&z>4.02&&z<6)a=-.378
   else if(b>4&&b<4.54&&a<-.66&&z>4&&z<4.9)a=-.62
  }
  if(!walkable(a,b))break
  if(hypot(a-l,b-z)>.115){
   if(path.length>1)path.push([l,z])
   let xx=a,zz=z
   if(!walkable(xx,zz))break
   path.push([xx,zz])
  }
  l=a;z=b
 }
 let length=hypot(l-state[0],z-state[2])
 if(length<.082){hint('Tocca un punto libero sul pavimento',1800);return}
 let t=state.slice();t[0]=l;t[2]=z
 path.push([l,z])
 transition(t,clamp(length*450,360,1140))
 if(tween&&path.length>2){
  let dist=[0];for(let j=1;j<path.length;j++)dist.push(dist[j-1]+hypot(path[j][0]-path[j-1][0],path[j][1]-path[j-1][1]))
  tween.route={path,dist}
 }
}
const pointers=new Map()
let drag=false,pinch=0,t0=0
function dist(){let [a,b]=pointers.values();return hypot(a.x-b.x,a.y-b.y)}
function zoom(k){if(overview)scale=clamp(scale*k,.68,2.4);else state[5]=clamp(state[5]*k,.7,2.62);request()}
stage.onpointerdown=e=>{
 if(!ready||e.button>0)return
 clearTimeout(fadeId);stage.style.opacity=1
 stage.setPointerCapture(e.pointerId);hint();tween=null
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(pointers.size===2){pinch=dist();drag=true}
 if(pointers.size===1){drag=false;t0=performance.now()}
}
stage.onpointermove=e=>{
 const p=pointers.get(e.pointerId);if(!p)return
 let x=e.clientX,y=e.clientY,dx=x-p.x,dy=y-p.y
 if(!drag&&hypot(dx,dy)<4)return
 drag=true;p.x=x;p.y=y
 if(pointers.size===2){let d=dist();zoom(d/max(1,pinch));pinch=d;return}
 if(overview){az-=dx*.009;el=clamp(el+dy*.008,.26,1.56)}
 else {let speed=eye.fov*pi/180/stage.clientHeight*1.15;state[3]-=dx*speed;state[4]=clamp(state[4]+dy*speed,-1.47,1.412)}
 request()
}
stage.onpointerup=e=>{
 if(pointers.has(e.pointerId)&&!drag&&performance.now()-t0<480)tap(e.clientX,e.clientY)
 pointers.delete(e.pointerId);if(simple)request()
}
stage.onlostpointercapture=stage.onpointercancel=e=>pointers.delete(e.pointerId)
stage.onwheel=e=>{e.preventDefault();tween=null;hint();zoom(Math.exp(-.001*e.deltaY))}
function moveKeys(dt){
 let axis=(a,b)=>Number(held.has(a))-Number(held.has(b))
 let u=axis('ArrowRight','ArrowLeft'),v=axis('ArrowUp','ArrowDown'),h=axis('KeyD','KeyA'),w=axis('KeyW','KeyS')
 if(overview){az+=(h+u)*dt*1.5;el=clamp(el+(v+w)*dt,.25,1.56);return}
 state[3]+=u*dt*1.45;state[4]=clamp(state[4]+v*dt*1.25,-1.47,1.44)
 if(simple)return
 let x=state[0]+1.28*(cos(state[3])*h+sin(state[3])*w)*dt,z=state[2]+1.28*(sin(state[3])*h-cos(state[3])*w)*dt
 if(walkable(x,state[2]))state[0]=x
 if(walkable(state[0],z))state[2]=z
}
addEventListener('keydown',e=>{
 if(dialog.open||!ready||e.altKey||e.ctrlKey||e.metaKey)return
 if(/^Arrow|^Key[WASD]$/.test(e.code)){held.add(e.code);e.preventDefault();hint();tween=null;request()}
 if(e.key>='1'&&e.key<='5')go(+e.key-1)
 if(e.key==='Escape'&&overview)topBtn.click()
 if(e.key==='+')zoom(1.11);if(e.key==='-')zoom(.91)
})
addEventListener('keyup',e=>{held.delete(e.code);if(simple)request()});addEventListener('blur',()=>held.clear())
info.onclick=()=>{hint();held.clear();dialog.showModal()}
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
const full=$('#full')
if(!document.fullscreenEnabled)full.hidden=true
full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{hint('Schermo intero non disponibile')}}
document.onfullscreenchange=()=>{full.setAttribute('aria-label',document.fullscreenElement?'Esci da schermo intero':'Schermo intero');if(!simple)size();else request()}
async function boot(){
 if(simple||!window.WebGL2RenderingContext){panoramaMode();return}
 
 renderer=new T.WebGLRenderer({canvas:stage,antialias:true,alpha:true,powerPreference:'high-performance'})
 renderer.setClearColor(0x26373e,0);size()
 const [data,photo]=await Promise.all([illumination(),new T.TextureLoader().loadAsync('mare.jpg')])
 if(!data)throw Error('Luce non disponibile')
 room(data);ocean(photo);addEventListener('resize',size)
 mark();ready=true;draw();loader.hidden=true;document.body.classList.add('ready')
 hint('Trascina per guardarti intorno',4900)
 stage.onwebglcontextrestored=()=>{size();request()}
}
boot().catch(err=>{console.warn('Visita panoramica',err);panoramaMode()})
