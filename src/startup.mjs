// Keep a single self-contained file. Decode the two embedded archives in a
// local worker, transfer ownership of GLB buffers and release compressed text.
export const yieldTask=()=>globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0))

// This function also runs unchanged inside the worker, with no module imports.
async function decodePacks([assets,visibility],pause){
 function bytes(encoded){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(encoded)
  const text=atob(encoded),out=new Uint8Array(text.length)
  for(let i=0;i<text.length;i++)out[i]=text.charCodeAt(i)
  return out
 }
 async function inflate(text){
  // Bound the fallback decoder's synchronous work on older browsers.
  const pieces=[]
  for(let i=0;i<text.length;i+=262144){
   pieces.push(bytes(text.slice(i,i+262144)))
   if(pause&&i%1048576===0)await pause()
  }
  const body=new Blob(pieces).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(body).json()
 }
 const [data,pack]=await Promise.all([inflate(assets),inflate(visibility)])
 const names=Object.keys(data)
 if(names.length!==2670||!pack.models)throw Error('Incomplete model pack')
 for(let i=0;i<names.length;i++){
  const id=names[i]
  data[id]=bytes(data[id]).buffer
  if(pause&&i%64===63)await pause()
 }
 return {data,pack}
}
export async function loadAssets(assets,mobile){
 if(!assets?.textContent||!mobile?.textContent)throw Error('Incomplete model pack')
 const source=[assets.textContent,mobile.textContent]
 assets.textContent=mobile.textContent=''
 if(typeof Worker==='undefined')return decodePacks(source,yieldTask)
 let worker,url
 try{
  const job='onmessage=async e=>{try{const result=await ('+decodePacks.toString()+')(e.data);postMessage(result,Object.values(result.data))}catch(err){postMessage({error:String(err)})}}'
  url=URL.createObjectURL(new Blob([job],{type:'text/javascript'}))
  worker=new Worker(url)
  const result=await new Promise((resolve,reject)=>{
   worker.onmessage=event=>resolve(event.data)
   worker.onmessageerror=reject
   worker.onerror=event=>{event.preventDefault();reject(event)}
   worker.postMessage(source)
  })
  if(result.error)throw new Error(result.error,{cause:'pack'})
  return result
 }catch(err){
  if(err?.cause==='pack')throw err
  // A blocked blob worker must not prevent playing a local copy.
  return decodePacks(source,yieldTask)
 }finally{
  worker?.terminate()
  if(url)URL.revokeObjectURL(url)
 }
}
