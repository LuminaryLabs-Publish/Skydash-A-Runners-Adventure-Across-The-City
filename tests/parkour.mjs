import assert from 'node:assert/strict'
import fs from 'node:fs'
import {courseRoof,advance,neutral,trainStep,followers,fresh,supported,SPAN} from '../src/rules.mjs'
import {makeRun} from '../src/sim.mjs'
import {lens} from '../src/camera.mjs'
import {attach,designs,offset,ledge} from '../src/routes.mjs'
import {newBody,impact,advanceFall} from '../src/ragdolls.mjs'
import {respond,action} from '../src/followers.mjs'
import {climb} from '../src/movement.mjs'
const checks=[]
function test(name,f){f();checks.push(name);console.log('PASS',name)}
const tick=(s,n,keys={})=>advance(s,n/60,{...neutral(),...keys})
const state=()=>Object.assign(fresh(0,'endless'),{seed:42})
const build=JSON.parse(fs.readFileSync('proof/candidate.json')).game
let pairs=0,highLines=0
test('Nexus descriptors and sustained speed, lateral stability, boost, 60-tick hold',()=>{
 const {s}=makeRun(1,'endless')
 assert.deepEqual(s.presentation.ui.panel,[32,48])
 s.vz=9;for(let i=0;i<35;i++)assert.equal(lens(s).target,58)
 assert.equal(lens(s).target,65)
 for(let i=0;i<10;i++){s.vx=i%2?7:-7;assert.equal(lens(s).target,65)}
 s.combo=8;assert.equal(lens(s).target,70)
 s.flow=3;assert.equal(lens(s).target,70)
 s.flow=s.vz=s.vx=0
 for(let i=0;i<60;i++)assert.equal(lens(s).target,70)
 const f=s.lens.fov;assert.equal(lens(s).target,52);assert.ok(s.lens.fov<f&&s.lens.fov>52)
})
test('All 50 routes connect in both directions, in three resident regions',()=>{
 const s=state(),seen=new Set()
 for(let i=0;i<3200;i++){
  s.section=Math.floor(i/20)
  const r=courseRoof(s,i),next=courseRoof(s,i+1)
  seen.add(r.path.id)
  assert.equal(r.y+r.rise,next.y)
  assert.ok(Math.abs(r.origin+(r.base+34)*r.bend-offset(s,r.base+34))<1e-6)
  assert.ok(supported(s,r,0,r.base+13))
  assert.ok(!supported(s,r,3.7*r.side,r.base+14))
  assert.ok(supported(s,r,5.3*r.side,r.base+14))
  assert.ok(s.regions.size<=3)
 }
 assert.equal(seen.size,50)
})
test('Every design can be crossed by the central route with every kit and reached by wall',()=>{
 for(const [i,d] of designs.entries())for(let kit=0;kit<5;kit++){
  const s=state();s.kit=kit
  const r=courseRoof(s,0)
  r.path=d;r.sling=d.kind==='crane';r.train=d.kind==='rail';r.weak=d.kind==='collapse'
  r.exit=['gap','moving','bridge','pad'][i%4];r.main=['hurdle','slide','vault'][i%3]
  let gate=false,gap=false
  for(let step=0;step<390&&s.z<34&&!s.restart;step++){
   const input={up:1}
   if(!gate&&s.z>10.2){gate=true;input.jump=r.main==='hurdle';input.slide=r.main==='slide'}
   if(!gap&&s.z>26.15&&!['pad','bridge'].includes(r.exit)){gap=true;input.jump=true}
   tick(s,1,input)
  }
  assert.ok(s.z>=34&&!s.crashes,JSON.stringify([i,kit,s.z,s.fail]))
  pairs++
  const h=state();h.kit=kit
  Object.assign(courseRoof(h,0),{path:d,sling:d.kind==='crane',train:d.kind==='rail',weak:d.kind==='collapse'})
  tick(h,30,{up:1,right:1});tick(h,61,{up:1,right:1,jump:true})
  assert.ok(h.stats.climbs&&h.z>10&&!h.restart,d.id)
  highLines++
 }
})
test('Each power fires once in every terrain family',()=>{
 const types=new Set()
 for(const d of designs){
  if(types.has(d.kind))continue
  types.add(d.kind)
  for(let kit=0;kit<5;kit++){
   const s=state();s.kit=kit;courseRoof(s,0).path=d
   tick(s,18,{up:1,jump:true});tick(s,1,{up:1,act:true})
   assert.equal(s.stats.uses,1)
  }
 }
 assert.equal(types.size,8)
})
test('Grab, dodge, emergency jump, return, fatal loss and bounded articulation',()=>{
 const s=state(),r=courseRoof(s,0)
 s.x=5.2;s.z=10.11;s.y=2.72;s.vy=-2;s.vz=7
 for(let i=0;i<13;i++)climb(s,r,0,10,0)
 assert.equal(s.stats.grabs,1);assert.equal(s.stats.climbs,1);assert.equal(s.y,ledge(s,r,s.x,s.z))
 const p={x:0,y:0,h:0,z:11.6,vz:8},a={}
 respond(s,a,p,r,{age:1});s.tick+=21;action(s,a,p);assert.ok(p.h>1.12)
 const b={},q={x:1,y:0,h:0,z:5,vz:8}
 respond(s,b,q,r,{age:-1,hot:true,height:3,width:1.6,x:2,z:8,depth:1})
 s.tick+=21;action(s,b,q);assert.equal(q.evade,'dodge');assert.ok(q.x<0)
 const u=state();u.z=35;u.dist=3.52;u.chain=[{key:104,skin:2}]
 u.history=[{x:5,y:0,h:0,z:29.35,vz:0,dist:2}]
 for(let t=0;t<6;t++){u.tick++;trainStep(u,0)}
 assert.equal(u.stats.catches,1);assert.equal(u.chain.length,1)
 u.history[0].z=35
 for(let t=0;t<42;t++){u.tick++;trainStep(u,0)}
 assert.equal(u.chain.length,1);assert.equal(followers(u)[0].evade,'')
 for(let i=0;i<7;i++){
  u.chain=[{key:111+i,skin:3}];u.history[0].z=31.3
  for(let t=0;t<6;t++){u.tick++;trainStep(u,0)}
 }
 assert.equal(u.falls.length,4);assert.equal(u.stats.fatal,7);assert.equal(u.crashes,0)
 const body=newBody();impact(body,u.falls[0]);advanceFall(body,45)
 assert.ok(body.drop<0&&Math.abs(body.roll)>1&&body.a.every(x=>Number.isFinite(x)&&Math.abs(x)<2.25))
 const earlier=body.drop;advanceFall(body,45);assert.equal(body.drop,earlier)
 tick(u,100);assert.equal(u.falls.length,0)
})
test('Pilot keyboard route covers a full seeded 680 m without resets',()=>{
 const {s,frame,input}=makeRun(0,'endless')
 s.seed=1234
 const moves=[],marks=[]
 let obstacle=-1,gap=-1
 for(let t=0;t<5800&&s.meters<684&&!s.restart;t++){
  const r=courseRoof(s,Math.floor(s.z/SPAN)),u=s.z-r.base
  input.up=1
  if(u>=10.25&&obstacle!==r.i){
   obstacle=r.i
   if(r.main!=='vault'){const key=r.main==='slide'?'slide':'jump';input[key]=true;moves.push([t,key])}
  }
  if(u>=26.2&&gap!==r.i&&!['bridge','pad'].includes(r.exit)){
   gap=r.i;input.jump=true;moves.push([t,'jump'])
  }
  if(t%600===0)marks.push([t,s.meters,s.safe])
  frame(1/60);s.events.length=0
 }
 assert.ok(s.meters>=680&&!s.crashes,s.fail)
 marks.push([s.active,s.meters,s.safe])
 fs.writeFileSync('proof/v31/keyboard.json',JSON.stringify({build,seed:s.seed,moves,marks},null,2))
})
fs.writeFileSync('proof/v31/parkour.json',JSON.stringify({build,checks,pairs,highLines},null,2))
