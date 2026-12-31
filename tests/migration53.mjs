import {makeRun} from '../src/sim.mjs'
import {courseRoof,neutral} from '../src/rules.mjs'
import {freezeRun,hydrateRun,vault} from '../src/city-save.mjs'
import {validCity} from '../src/city-state.mjs'
import {steer} from '../.agent/skydash-kit/pathway-solver/steer.mjs'
import {write,hash} from '../.agent/skydash-kit/common.mjs'
import {gzipSync,gunzipSync} from 'node:zlib'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const file='tests/suspended52.json.gz'
const pose=s=>[s.x,s.y,s.z,s.vx,s.vy,s.vz,s.safe,s.tick,s.score,s.surface??null,s.town.node,s.town.skyline,s.chain.length]
const drive=(a,n)=>{Object.assign(a.input,neutral(),{up:1,jump:n===64});a.frame(1/60);a.s.events.length=0}
if(process.argv[2]){
 const path=resolve(process.argv[2])
 const {makeRun:legacy}=await import(path+'/src/sim.mjs'),old=await import(path+'/src/city-save.mjs')
 const collection=[]
 for(let node=0;node<60;node++){
  const a=legacy(node%5,'city',undefined,undefined,{node})
  for(let j=0;j<77;j++)drive(a,j)
  assert.equal(a.s.town.skyline,52)
  const packet=JSON.stringify({memory:a.s.town.memory,revision:81,run:old.freezeRun(a.s)})
  const after=[]
  for(let j=77;j<207;j++){drive(a,j);if(j%10===0)after.push(pose(a.s))}
  collection.push({packet,after})
 }
 fs.writeFileSync(file,gzipSync(JSON.stringify(collection)))
}
const saved=JSON.parse(gunzipSync(fs.readFileSync(file)))
assert.equal(saved.length,60)
let samples=0
for(const [node,q] of saved.entries()){
 const map=new Map([['skydash.city.v4',q.packet]])
 const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}
 const b=vault(storage)
 assert.equal(b.revision,81)
 const a=makeRun(b.run.kit,'city',undefined,undefined,{resume:hydrateRun(b.run),memory:b.memory})
 assert.equal(a.s.town.skyline,52);assert.equal(a.s.town.node,node)
 for(let j=77;j<207;j++){
  drive(a,j)
  if(j%10===0){assert.deepEqual(pose(a.s),q.after.shift());samples++}
 }
 assert(b.commit(a.s));assert.equal(vault(storage).run.town.skyline,52)
 const v=makeRun(node%5,'city',undefined,undefined,{node,memory:structuredClone(b.memory)})
 assert.equal(v.s.town.skyline,53);assert(courseRoof(v.s,0).sky.flight)
 assert(validCity(v.s.town.memory))
}
const a=makeRun(0,'city'),seen=new Set()
let n=0
for(;!a.s.town.crossings&&n<7000;n++){
 steer(a.s,a.input,'0LRLRL',0);a.frame(1/60);a.s.events.length=0
 if(a.s.wall||a.s.chain.length>0||n%120===0){
  const snap=hydrateRun(JSON.parse(JSON.stringify(freezeRun(a.s))))
  assert(snap&&snap.town.skyline===53)
  seen.add(snap.town.node)
 }
}
assert.equal(a.s.town.node,10)
assert.equal(a.s.town.skyline,53);assert(validCity(a.s.town.memory))
const result={build:hash('index.html'),legacySource:'98a9b3ae590eb75cdffae0cca4f02a97cd1c83889707312b5775917707457bdf',fixtures:hash(file),wards:saved.length,samples,match:true,automaticCrossing:a.s.town.node}
write('proof/v60/migration.json',result);console.log(result)
