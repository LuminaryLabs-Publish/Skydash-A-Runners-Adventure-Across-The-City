import assert from 'node:assert/strict'
import fs from 'node:fs'
import {makeRun} from './legacy52.mjs'
import {freezeRun,hydrateRun} from '../src/city-save.mjs'
import {courseRoof,followers,advance,neutral} from '../src/rules.mjs'
import {support,axis} from '../src/lanes.mjs'
import {formation} from '../src/formation.mjs'
import {drive,routes,steerRoute,rideCorner} from './drive52.mjs'
import {validCity, newCity} from '../src/city-state.mjs'
import {street} from '../src/skyline.mjs'
const out={sha256:JSON.parse(fs.readFileSync('proof/candidate.json')).game,landings:0,stairs:0,stairsWalked:0,transfers:0,failed:[],forks:[],departures:[],deliveries:0,grateRecovery:0}
const check=(v,details)=>{if(!v)out.failed.push(details)}
const step=(s,q={})=>{advance(s,1/60,{...neutral(),...q});s.events.length=0}
const {s}=makeRun(0,'city')
const reset=(x,z,y,vz=0,vy=-4,h=.04)=>Object.assign(s,{x,z,y,vx:0,vy,vz,wall:0,hang:0,kick:0,grip:null,facade:false,ride:null,h,grab:0,surface:'air',dash:0,chain:[],focus:0,flow:0,fall:0,rope:null,history:[],historyHead:undefined,backLimit:.52,stun:0})
let last=0
for(let i=0;i<20;i++){
 const r=courseRoof(s,i),ss=r.city.surfaces
 assert(r.sky.flight);assert(!ss.some(p=>p.kind==='road'))
 if(i&&r.station){out.forks.push(r.base+23.4-last);last=r.base+41.6}
 if(!i)last=41.6
 for(const p of r.people){
  const top=support(s,r,p.x,p.z,p.y+.12,.04)
  check(top&&Math.abs(top.y-p.y)<.16,['recruit',i,p.key,p.x,p.z,p.y])
 }
 for(const p of ss.filter(e=>e.sky)){
  reset(p.x,p.z,p.y+.036)
  step(s)
  check(s.h===0&&Math.abs(s.y-p.y)<.065,['top',i,p.key,p.kind,s.surface,s.y,p.y,s.z])
  out.landings++
 }
 for(const d of [-1,1]){
  const f=ss.find(p=>p.kind==='escape'&&d*p.x>9)
  const obj={x:axis(f,f.z)-1.62*d,z:f.z,y:f.y+1.42,h:0,ride:'miss-'+i,surface:'car',missedRide:true}
  const a={}
  for(let t=0;t<=28;t++){
   s.tick++;const p={...obj}
   formation(s,r,a,p,1,false)
   if(t===28){
    const top=support(s,r,p.x,p.z,p.y+.12,.05)
    if(!p.missedRide&&top&&Math.abs(top.y-p.y)<.15)out.grateRecovery++
    else check(false,['grate',i,d])
   }
  }
  const leg=ss.filter(p=>p.side===d&&p.tag==='step')
  if(leg.length){
   out.stairs++;assert.equal(leg.length,14)
   const start=ss.find(p=>p.side===d&&p.tag==='start')
   reset(start.x,start.z,start.y,8.45,0,0)
   const found=new Set()
   for(let t=0;t<170&&s.z-r.base<23.05&&!s.restart;t++){
    const z=s.z+.66,top=ss.find(p=>p.side===d&&p.tag&&Math.abs(p.z-z)<p.d/2+.001)
    const dx=(top?axis(top,z):start.x)-s.x-s.vx*.068
    step(s,{up:1,left:+(dx<-.2),right:+(dx>.2)})
    if(s.surface==='escape')found.add(s.contactKey)
    check(!s.h&&!s.grab&&Math.abs(s.y-r.y)<2.5,['stair slip',i,d,t,s.surface])
   }
   check(found.size===14,['steps',i,d,found.size]);out.stairsWalked+=found.size
  }
  if(r.faces){
   const p=r.faces[0],z=p.z-p.d/2+1
   reset(axis(p,z)+d*(p.w/2+.189),z,r.y+1.75,9.6,1,1.75)
   const a={up:1,[d===1?'left':'right']:1}
   const transfers=s.stats.transfers||0
   let min=20
   while(s.z<r.faces[1].z&&s.vz>2){step(s,a);min=Math.min(min,s.vz);if(!s.wall)break}
   if(s.wall===-d&&s.stats.transfers===transfers+1&&min>8.8)out.transfers++
   else check(false,['transfer',i,d,s.wall,s.z,s.stats.transfers,min])
   step(s,{up:1,jump:true});check(!s.wall&&s.vx*d>6&&s.vy>5,['kick',i,d])
   reset(axis(p,z)+d*(p.w/2+.19),z,r.y+2.1,9.5,1,2.1)
   step(s,a);step(s,{up:1,[d===1?'right':'left']:1})
   check(!s.wall&&s.vx*d>0,['release',i,d])
   reset(0,p.z-p.d/2-.05,r.y+.6,9,1,.6)
   step(s,{up:1});check(s.z<p.z-p.d/2&&!s.vz,['blocked front',i,d,s.z])
  }
 }
}
reset(9.5,14,0,0,-1,.5)
for(let j=0;j<120&&!s.restart;j++)step(s)
check(s.fail==='Street contact'&&s.y===street,['street',s.fail,s.y])
for(let j=0;j<60;j++)step(s)
check(s.mode==='loss',['loss',s.mode])
for(const [id,route] of Object.entries(routes)){
 const k=out.departures.length%5,exit=k%3-1
 const q=drive(route,k,exit,id==='corner'?rideCorner:undefined)
 out.departures.push([id,k,q.ward,q.safe,q.active]);out.deliveries+=q.safe
 check(q.ward===[9,10,1][exit+1]&&q.safe>0&&q.seen.length===20,['route',id,k,q.ward,q.fail,q.near])
 if(id==='corner')assert(q.stats.transfers&&q.stats.kicks)
}
const a=makeRun(0,'city')
let b,updates=0
for(let t=0;t<6400&&!a.s.town.crossings;t++){
 if(!b&&a.s.wall){
  const snap=hydrateRun(JSON.parse(JSON.stringify(freezeRun(a.s))))
  assert.equal(snap.town.skyline,52)
  b=makeRun(0,'city',undefined,undefined,{resume:snap,memory:structuredClone(a.s.town.memory)})
  out.resumeAt=a.s.z
 }
 for(const r of b?[a,b]:[a]){
  steerRoute(r.s,r.input,routes.corner);rideCorner(r.s,r.input,t)
  r.frame(1/60);r.s.events.length=0
 }
 if(b){
  for(const k of ['x','y','z','vx','vy','vz','active','safe','cd','score','tick','surface','wall','hang'])assert.equal(a.s[k],b.s[k],k)
  updates++
 }
 if(t%18===0)for(const p of followers(a.s))assert(Number.isFinite(p.x+p.y+p.z))
}
assert(b&&updates>3000&&a.s.town.crossings===1)
assert(validCity(a.s.town.memory));assert.deepEqual(a.s.town.memory,b.s.town.memory)
out.resumeChecks=updates
assert.equal(a.s.town.memory.total,a.s.safe)
for(const version of [undefined,51,52]){
 const snap=freezeRun(makeRun(0,'city').s);snap.town.skyline=version
 const q=makeRun(0,'city',null,null,{resume:hydrateRun(snap)})
 const r=courseRoof(q.s,2)
 assert.equal(!!r.sky,version!=null)
 assert.equal(!!r.faces,version===52)
}
fs.writeFileSync('proof/v52/flow.json',JSON.stringify(out,null,2))
console.log({...out,failed:[out.failed.length,...out.failed.slice(0,6)]})
assert(!out.failed.length)
