<?php if (!defined('DEMO_DESIGNER_CLUB')) { http_response_code(404); exit; } ?>
const limit = 2_000_000;
function normal(v, offset) {
  const ax=v[offset+3]-v[offset], ay=v[offset+4]-v[offset+1], az=v[offset+5]-v[offset+2];
  const bx=v[offset+6]-v[offset], by=v[offset+7]-v[offset+1], bz=v[offset+8]-v[offset+2];
  const x=ay*bz-az*by, y=az*bx-ax*bz, z=ax*by-ay*bx, n=Math.hypot(x,y,z)||1;
  return [x/n,y/n,z/n];
}
export function readSTL(data) {
  const dv=new DataView(data), count=data.byteLength>=84 ? dv.getUint32(80,true) : 0;
  let triangles, bytes=data;
  if (count>0 && 84+count*50===data.byteLength) {
    if (count>limit) throw new Error('Il file supera il limite di due milioni di triangoli.');
    triangles=new Float32Array(count*9);
    for(let i=0;i<count;i++) for(let j=0;j<9;j++) triangles[i*9+j]=dv.getFloat32(96+i*50+j*4,true);
  } else {
    if (data.byteLength>48e6 || !/^\s*solid\b/i.test(new TextDecoder().decode(data.slice(0,100)))) throw new Error('File STL incompleto o formato non riconosciuto.');
    const ascii=new TextDecoder().decode(data), points=[];
    for(const vertex of ascii.matchAll(/\bvertex\s+([-+.\deE]+)\s+([-+.\deE]+)\s+([-+.\deE]+)/gi))
      points.push(Number(vertex[1]), Number(vertex[2]), Number(vertex[3]));
    triangles=new Float32Array(points);
    if (!points.length || points.length%9 || points.length/9>limit) throw new Error('Geometria STL non valida.');
  }
  const lo=[Infinity,Infinity,Infinity], hi=[-Infinity,-Infinity,-Infinity], normals=new Float32Array(triangles.length);
  for(let i=0;i<triangles.length;i+=9) {
    const n=normal(triangles,i);
    for(let j=0;j<9;j++){
      const axis=j%3, x=triangles[i+j];
      if (!Number.isFinite(x)) throw new Error('Il file contiene coordinate non valide.');
      lo[axis]=Math.min(lo[axis],x); hi[axis]=Math.max(hi[axis],x);
      normals[i+j]=n[axis];
    }
  }
  const size=hi.map((x,i)=>x-lo[i]);
  if(!Math.hypot(...size)) throw new Error('La geometria è vuota.');
  return {bytes,triangles,normals,size,center:hi.map((x,i)=>(x+lo[i])/2)};
}
