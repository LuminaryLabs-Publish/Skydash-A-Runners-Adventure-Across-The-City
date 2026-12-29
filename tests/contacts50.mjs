import {makeRun} from './legacy50.mjs'
import {platform} from '../src/lanes.mjs'
import {courseRoof,neutral,advance} from '../src/rules.mjs'
import {newCity} from '../src/city-state.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const out={game:JSON.parse(fs.readFileSync('proof/candidate.json')).game,cases:0,vehicles:{},actions:[]}
const step=(s,input)=>advance(s,1/60,{...neutral(),...input})
for(const mask of [0,2,4,8,31]){
 const memory=newCity();memory.open[0]=mask
 const {s}=makeRun(0,'city',undefined,undefined,{memory})
 for(let i=0;i<20;i++){
  const r=courseRoof(s,i)
  for(const a of r.city.rides){
   const p=platform(s,a,1.5)
   Object.assign(s,{x:p.x,z:p.z,y:p.y+.02,h:.02,vy:-4,vx:0,vz:0,ride:null,time:1.5-1/60,fall:0,wall:0,grab:0,grip:null})
   s.chain.length=0
   step(s,{});assert.equal(s.ride,a.key,[i,a.kind,mask].join(' '))
   const q=platform(s,a,1.5+1/60)
   step(s,{jump:true});assert.equal(s.ride,null);assert(s.vy>0)
   assert(Math.abs(s.vx-60*(q.x-p.x))<1e-5)
   assert(Math.abs(s.vz-60*(q.z-p.z))<1e-5)
   out.cases++;out.vehicles[a.kind]=(out.vehicles[a.kind]||0)+1
  }
 }
}
for(let k=0;k<5;k++){
 const {s}=makeRun(k,'city')
 step(s,{jump:true,up:1});for(let i=0;i<7;i++)step(s,{up:1})
 step(s,{up:1,act:true})
 assert(s.stats.uses===1&&s.cd>0)
 assert([s.dash,s.doubleSpent,s.slow,s.rope,s.pulse][k])
 out.actions.push(k)
}
for(const n of ['car','truck','bus','train','lift','heli','service'])assert(out.vehicles[n],n)
console.log(out)
fs.writeFileSync('proof/v50/contacts.json',JSON.stringify(out,null,2))
