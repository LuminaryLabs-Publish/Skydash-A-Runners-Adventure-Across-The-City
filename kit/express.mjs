import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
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
 'sky-escape'(r){
  const track=range(r.roofs,i=>({i,name:r.acts.filter(a=>i>=a[1]).at(-1)[0],main:r.rails[i],exit:r.exits[i],train:r.train.includes(i),gate:r.gates.includes(i),tower:i<4}))
  assert.ok(track.every(t=>t.exit&&t.main&&(!t.gate||t.exit==='bridge')))
  assert.ok(track[r.lift].gate&&track.some(x=>x.train))
  return {track,quota:r.quota,lift:r.lift,seconds:r.seconds}
 },
 'city-life'(r){
  const city=r.districts.map((name,i)=>{
   const roll=random(1301+i),paint=()=>r.palettes[i][roll(3)]
   return {name,weather:r.weather[i],cars:range(r.traffic,j=>[j%2?1:-1,roll(142),roll(8)+6,paint(),j%5===0?4.4:2.8]),air:range(r.aircraft,j=>[j?1:-1,roll(96),paint()]),trains:range(r.carriages,j=>[j*9,paint()]),wind:range(r.flecks,()=>[roll(240)/10-12,roll(330)/10,roll(140)/10,roll(10)*.14+1,paint()])}
  })
  return {city}
 },
 'daily-lines'(r){
  const roll=random(r.seed)
  const days=range(r.count,i=>({id:i+1,sky:roll(5),mission:r.objectives[roll(r.objectives.length)],route:range(18,j=>[roll(180),roll(2)?1:-1,roll(3)])}))
  assert.equal(new Set(days.map(d=>JSON.stringify(d.route))).size,r.count)
  return {days,looks:r.variants}
 }
}
const providers=new Map(),source='Express.nexus',master=read(source),inputs={[source]:sha(source),'express.mjs':sha('express.mjs')}
for(const {use:id} of parseProducerDocument(master).steps){
 const path='factories/'+id+'.nexus',node=parseProducerDocument(read(path))
 inputs[path]=sha(path);providers.set(id,node)
 providers.set('expand-'+id,{id:'expand-'+id,version:'1',inputs:{state:'object'},outputs:{state:'object'},fingerprint:inputs[path],execute({state}){
  return {state:{...state,...expand[id](node.recipe)}}
 }})
}
const {outputs:{state}}=await createFactoryService(id=>providers.get(id)).openDocument(master).produce({state:{}})
const file='../src/express.json'
const counts={roofs:state.track.length,dailyRoutes:state.days.length,runners:state.looks.length,cityElements:state.city.reduce((n,c)=>n+c.cars.length+c.trains.length+c.air.length+c.wind.length,0)}
fs.writeFileSync(file,JSON.stringify(state)+'\n')
fs.writeFileSync('express-receipt.json',JSON.stringify({pin:pin.ref,inputs,counts,sha256:sha(file)},null,2)+'\n')
console.log('Express',counts)
