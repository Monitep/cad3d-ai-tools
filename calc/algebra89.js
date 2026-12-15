// Isolate expensive symbolic calculations from the keypad and the graph.
importScripts('https://cdn.jsdelivr.net/npm/nerdamer@1.1.13/all.min.js')
onmessage=({data:{s,op}})=>{
 try{
  const args=s.split(',')
  if(args.length!==(op===7?2:1)||(![1].includes(op)&&s.includes('='))||s.split('=').length>2||args.some(a=>!a.trim()))throw Error()
  const n=nerdamer
  const result=[
   ()=>n(s),()=>n.solve(s,'x'),()=>n.factor(s),()=>n.expand(s),()=>n.simplify(s),
   ()=>n.diff(s,'x'),()=>n.integrate(s,'x'),()=>n.limit(args[0],'x',args[1]),()=>n(s).evaluate()
  ][op]()
  const value=result.text(op===8?'decimals':'fractions')
  if(!value||value.length>2400||/NaN|undefined/.test(value))throw Error()
  postMessage({ok:true,value})
 }catch{postMessage({ok:false,msg:op===7?'Usa formula,punto':'Verifica la formula'})}
}
