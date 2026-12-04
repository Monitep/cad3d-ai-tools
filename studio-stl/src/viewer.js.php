<?php if (!defined('DEMO_DESIGNER_CLUB')) { http_response_code(404); exit; } ?>
export function createViewer(canvas) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
  if(!gl) return null;
  function shader(type,source) {
    const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw new Error('Shader WebGL non disponibile.');
    return sh;
  }
  const p=gl.createProgram();
  gl.attachShader(p,shader(gl.VERTEX_SHADER,`
    attribute vec3 pos,norm;
    uniform vec3 center,side,up,eye;
    uniform vec2 scale;
    uniform float depth;
    varying vec3 n;
    void main(){vec3 v=pos-center;gl_Position=vec4(dot(v,side)*scale.x,dot(v,up)*scale.y,-dot(v,eye)*depth,1.);n=vec3(dot(norm,side),dot(norm,up),dot(norm,eye));}
  `));
  gl.attachShader(p,shader(gl.FRAGMENT_SHADER,`
    precision mediump float; varying vec3 n;
    void main(){vec3 nn=normalize(n);if(nn.z<0.)nn=-nn;float diffuse=max(dot(nn,normalize(vec3(-.5,.7,.75))),0.);
    float rim=pow(1.-clamp(nn.z,0.,1.),2.);vec3 c=vec3(.39,.55,.62)+vec3(.49,.40,.32)*diffuse+vec3(.10,.16,.17)*rim;gl_FragColor=vec4(c,1.);}
  `));gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error('Anteprima WebGL non disponibile.');
  gl.useProgram(p);gl.enable(gl.DEPTH_TEST);
  const uniforms=Object.fromEntries(['center','side','up','eye','scale','depth'].map(k=>[k,gl.getUniformLocation(p,k)]));
  const buffers=['pos','norm'].map(k=>({buf:gl.createBuffer(),loc:gl.getAttribLocation(p,k)}));
  let mesh=null, az, el, zoom;
  function draw(){
    const ratio=Math.min(window.devicePixelRatio||1,2), w=Math.max(1,Math.round(canvas.clientWidth*ratio)), h=Math.max(1,Math.round(canvas.clientHeight*ratio));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    if(!mesh)return;
    const a=Math.cos(az),b=Math.sin(az),c=Math.cos(el),d=Math.sin(el), diag=Math.hypot(...mesh.size);
    const scale=1.86*zoom/diag;
    gl.uniform3fv(uniforms.center,mesh.center);gl.uniform3f(uniforms.side,-b,a,0);gl.uniform3f(uniforms.up,-a*d,-b*d,c);gl.uniform3f(uniforms.eye,a*c,b*c,d);
    gl.uniform2f(uniforms.scale,scale*Math.min(1,h/w),scale*Math.min(1,w/h));gl.uniform1f(uniforms.depth,1.8/diag);
    gl.drawArrays(gl.TRIANGLES,0,mesh.triangles.length/3);
  }
  function home(){az=-1.05;el=.42;zoom=1.08;draw();}
  function setModel(next){mesh=next;
    for(const [i,b] of buffers.entries()){
      gl.bindBuffer(gl.ARRAY_BUFFER,b.buf);gl.bufferData(gl.ARRAY_BUFFER,mesh?(i?mesh.normals:mesh.triangles):0,gl.STATIC_DRAW);
      gl.enableVertexAttribArray(b.loc);gl.vertexAttribPointer(b.loc,3,gl.FLOAT,false,0,0);
    }home();
  }
  const contacts=new Map();
  function gap(){const [a,b]=contacts.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;}
  function scaleBy(factor){zoom=Math.min(8,Math.max(.25,zoom*factor));}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});};
  canvas.onpointermove=e=>{const prev=contacts.get(e.pointerId);if(!prev)return;
    const before=gap();contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(contacts.size===2 && before>0) scaleBy(gap()/before);
    else {az-=(e.clientX-prev.x)*.009;el=Math.max(-1.54,Math.min(1.54,el+(e.clientY-prev.y)*.009));}
    draw();};
  canvas.onlostpointercapture=e=>contacts.delete(e.pointerId);
  canvas.addEventListener('wheel',e=>{e.preventDefault();scaleBy(Math.exp(-.0014*e.deltaY));draw();},{passive:false});
  canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','Home'].includes(e.key))return;e.preventDefault();
    if(e.key==='Home')return home();
    if(e.key==='ArrowLeft')az-=.13;if(e.key==='ArrowRight')az+=.13;
    if(e.key==='ArrowUp')el=Math.min(1.54,el+.13);if(e.key==='ArrowDown')el=Math.max(-1.54,el-.13);
    if(e.key==='+'||e.key==='=')scaleBy(1.14);if(e.key==='-')scaleBy(1/1.14);draw();};
  new ResizeObserver(draw).observe(canvas);
  home();return {setModel,home};
}
