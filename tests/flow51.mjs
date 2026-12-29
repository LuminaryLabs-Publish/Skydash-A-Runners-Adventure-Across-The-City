import assert from 'node:assert/strict'
import fs from 'node:fs'
import {makeRun} from './legacy51.mjs'
import {freezeRun,hydrateRun} from '../src/city-save.mjs'
import {courseRoof,neutral,followers} from '../src/rules.mjs'
import {support,axis} from '../src/lanes.mjs'
import {formation} from '../src/formation.mjs'
import {drive,routes,steerRoute} from './drive51.mjs'
import {validCity} from '../src/city-state.mjs'
const out={game:JSON.parse(fs.readFileSync('proof/candidate.json')).game,exits:[],routes:[],samples:0}
const first=makeRun(0,'city')
for(let i=0;i<20;i++){
 const q=courseRoof(first.s,i)
 assert(q.sky)
 assert(!q.city.surfaces.some(p=>p.kind==='road'))
 for(const d of [-1,1]){
  const f=q.city.surfaces.find(p=>p.kind==='escape'&&d*p.x>9)
  const x=axis(f,f.z)-1.62*d
  const obj={x,z:f.z,y:f.y+1.42,h:0,ride:'miss-'+i,surface:'truck',missedRide:true}
  const a={}
  for(let t=0;t<=28;t++){
   first.s.tick=t
   const p={...obj}
   formation(first.s,q,a,p,2,false)
   if(t===28){
    assert(!p.missedRide&&p.ride===null)
    const top=support(first.s,q,p.x,p.z,p.y+.12,.05)
    assert(top&&Math.abs(p.y-top.y)<.15)
   }
  }
 }
}
out.grateRecoveries=first.s.stats.catches
assert.equal(out.grateRecoveries,40)
for(let k=0;k<5;k++){
 const q=drive(Object.values(routes)[k],k,k%3-1)
 assert.equal(q.ward,[9,10,1][k%3],JSON.stringify([k,q.fail,q.near,q.ward]))
 assert.equal(q.seen.length,20)
 out.routes.push({kit:k,exit:q.ward,safe:q.safe,ticks:q.active})
}
for(const exit of [-1,0,1]){
 const q=drive(routes.west,0,exit)
 assert(q.ward===[9,10,1][exit+1]&&q.safe>0)
 out.exits.push(q.ward)
}
const a=makeRun(0,'city')
let b
for(let i=0;i<6000&&!a.s.town.crossings;i++){
 if(!b&&a.s.z>182){
  const snap=hydrateRun(JSON.parse(JSON.stringify(freezeRun(a.s))))
  assert.equal(snap.town.skyline,51)
  b=makeRun(0,'city',undefined,undefined,{resume:snap,memory:structuredClone(a.s.town.memory)})
  out.resumeAt=a.s.z
 }
 for(const o of b?[a,b]:[a]){
  steerRoute(o.s,o.input,routes.switch)
  o.frame(1/60)
  o.s.events.length=0
 }
 if(b){
  for(const k of ['x','y','z','vx','vy','vz','active','safe','cd','score','tick','surface'])assert.equal(a.s[k],b.s[k],k)
  out.samples++
 }
 if(i%17===0){
  for(const p of followers(a.s)){
   assert(Number.isFinite(p.x+p.y+p.z))
  }
 }
}
assert(a.s.town.crossings===1)
assert(validCity(a.s.town.memory));assert.deepEqual(a.s.town.memory,b.s.town.memory)
assert.equal(a.s.town.memory.total,a.s.safe)
out.deliveries=a.s.stats.deliveries
const past=freezeRun(first.s)
delete past.town.skyline
const legacy=makeRun(0,'city',null,null,{resume:hydrateRun(past)})
assert(!courseRoof(legacy.s,0).sky)
console.log('PASS',out)
fs.writeFileSync('proof/v51/flow.json',JSON.stringify(out,null,2))
