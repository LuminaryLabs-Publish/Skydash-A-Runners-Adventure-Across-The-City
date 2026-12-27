import fs from 'node:fs';
import {createHash} from 'node:crypto';
process.chdir(import.meta.dirname);
const read=f=>fs.readFileSync(f,'utf8'), sha=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const pin=JSON.parse(read('Engine/pinned-source.json'));
for(const [name,h] of Object.entries(pin.files)){
 const bytes=fs.readFileSync('Engine/'+name);
 if(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')!==h)throw Error(name)
}
const {createFactoryService,parseProducerDocument}=await import('./Engine/src/core-domains/factory/services.js');
import assert from 'node:assert/strict'
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
function random(seed){
 let n=seed>>>0
 return max=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return Math.floor(n/4294967296*max)}
}
const expand={
 'signal-style'(r){
  const rng=random(r.seed),[w,h]=r.panel
  assert.deepEqual([w,h,r.border],[32,48,1])
  // Compact spans for each frame. Rasterized once into a nearest-neighbor strip.
  const frames=range(r.steps,f=>range(r.rows,i=>[rng(w-4),(i*4+f*5)%h,2+rng(9),1+rng(2),rng(3)]))
  return {ui:{...r,frames}}
 },
 'crt-noise'(r){
  const roll=random(r.seed),n=r.size,total=r.weights.reduce((a,b)=>a+b)
  const data=new Float32Array(n*n)
  for(let i=0;i<r.octaves.length;i++){
   const side=r.octaves[i],plane=range(side*side,()=>roll(256))
   const at=(x,y)=>plane[y%side*side+x%side]
   const ease=t=>t*t*(3-2*t)
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const px=x*side/n,py=y*side/n,a=Math.floor(px),b=Math.floor(py),tx=ease(px-a),ty=ease(py-b)
    const row=j=>at(a,j)*(1-tx)+at(a+1,j)*tx
    data[y*n+x]+=r.weights[i]*((1-ty)*row(b)+ty*row(b+1))/total
   }
  }
  return {noise:{size:n,layers:r.octaves.length,bytes:Buffer.from(data.map(Math.round)).toString('base64')}}
 },
 'endless-blocks'(r){
  assert.ok(r.roofs*r.span>=500&&r.roofs*r.span<=1000)
  const rng=random(r.seed),choices=range(r.pages,()=>range(r.roofs,()=>[rng(3),rng(4),rng(20),rng(360),rng(100),rng(100),rng(100),rng(2)]))
  return {course:{...r,choices}}
 }
}
const providers=new Map(),source='Signal.nexus',master=read(source),inputs={[source]:sha(source),'signal.mjs':sha('signal.mjs')}
for(const {use:id} of parseProducerDocument(master).steps){
 const path='factories/'+id+'.nexus',node=parseProducerDocument(read(path))
 inputs[path]=sha(path);providers.set(id,node)
 providers.set('expand-'+id,{id:'expand-'+id,version:'1',inputs:{state:'object'},outputs:{state:'object'},fingerprint:inputs[path],execute({state}){
  return {state:{...state,...expand[id](node.recipe)}}
 }})
}
const {outputs:{state}}=await createFactoryService(id=>providers.get(id)).openDocument(master).produce({state:{}})
const file='../src/signal.json'
fs.writeFileSync(file,JSON.stringify(state)+'\n')
const counts={sprites:state.ui.frames.length,noiseTexels:state.noise.size**2,roofs:state.course.pages*state.course.roofs}
fs.writeFileSync('signal-receipt.json',JSON.stringify({pin:pin.ref,inputs,counts,sha256:sha(file)},null,2)+'\n')
console.log('Signal',counts)
