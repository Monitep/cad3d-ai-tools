window.foto=function(i){
 let a=document.createElement('canvas'),s=896
 let c=a.getContext('2d')
 if(i===5){
   renderer.setPixelRatio(1);renderer.setSize(1600,1000,false);eye.aspect=1.6;overview=true;az=-1.24;el=1.067;scale=1.29
   draw()
   return stage.toDataURL('image/webp',.89)
 }
 a.width=s*3;a.height=s*2
 state=[...views[i]];overview=false;renderer.setPixelRatio(1);renderer.setSize(s,s,false)
 eye.aspect=1;eye.position.set(...state.slice(0,3));eye.fov=90;eye.updateProjectionMatrix()
 for(let j=0;j<6;j++){
  let rotY=j<4?-j*pi/2:0
  let rotX=j===4?pi/2:j===5?-pi/2:0
  eye.rotation.set(rotX,rotY,0,'YXZ')
  renderer.render(scene,eye);c.drawImage(stage,(j%3)*s,Math.floor(j/3)*s)
 }
 return a.toDataURL('image/webp',.859)
}
