import {build,spots} from './scena.mjs'
import {writeFileSync as wr} from 'node:fs'
let meshes=build(),p=[],n=[],tr=[],count=0
for(let {geo:g,tex} of meshes){
 let {position,normal}=g.attributes
 p.push(Buffer.from(position.array.buffer))
 n.push(Buffer.from(normal.array.buffer))
 if(!['glass','light'].includes(tex))tr.push(Buffer.from(new Uint32Array(g.index.array).map(i=>i+count).buffer))
 count+=position.count
}
wr('P',Buffer.concat(p));wr('N',Buffer.concat(n));wr('T',Buffer.concat(tr));wr("spots.json",JSON.stringify(spots));console.log(count)
