import fs from 'node:fs'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {run,paths} from './drive50.mjs'
import {makeRun} from './legacy50.mjs'
import {laneWorld,laneX,downtown,downtownBlock} from '../src/bezier.mjs'
import {courseRoof,followers,neutral,advance} from '../src/rules.mjs'
import {freezeRun,hydrateRun} from '../src/city-save.mjs'
import {platform,support} from '../src/lanes.mjs'
import {carry} from '../src/platforms.mjs'
import {formation} from '../src/formation.mjs'
import {chaseCamera,lens} from '../src/camera.mjs'
import {hubs} from '../src/city-state.mjs'
import {towerProfile} from '../src/towers.mjs'
import {driver} from './endure4.mjs'
const build=JSON.parse(fs.readFileSync('proof/candidate.json')).game
const report={build,checks:[],routes:[]}
const boot=(kit=0,node=0)=>makeRun(kit,'city',undefined,undefined,{node}).s
const step=(s,keys={})=>advance(s,1/60,{...neutral(),...keys})
const ok=(name,fn)=>{fn();report.checks.push(name);console.log('PASS',name)}
const state=(q={},k=0)=>Object.assign(boot(k),q)
const close=(x,y,epsilon=1e-6)=>assert.ok(Math.abs(x-y)<epsilon,x+' vs '+y)
ok('Three C1 paths, 20 blocks, all shelters, two physical lateral crossings per side per block',()=>{
 const s=boot()
 for(let i=0;i<20;i++){
  const r=courseRoof(s,i)
  assert.equal(r.station,hubs.includes(i));assert.equal(r.flowBlock,downtownBlock(s,i))
  for(const d of [-1,0,1]){
   const z=34*i,h=.001,X=z=>laneWorld(s,d,z)
   if(i)close((X(z)-X(z-h))/h,(X(z+h)-X(z))/h,.0001)
   if(!d)continue
   for(const u of [2.5,26.8])for(let x=7.04;x<Math.abs(laneX(s,d,z+u));x+=.16){
    assert.ok(support(s,r,x*d,z+u),[i,d,u,x].join(','))
   }
  }
 }
 const split=courseRoof(s,7)
 assert.ok(split.splitTower.left>7.02)
 assert.ok(7.72+towerProfile(0,4,1).depth<split.splitTower.right)
 for(let z=247;z<259;z++)assert(laneX(s,1,z)-4.15>split.splitTower.right)
 for(let i=1;i<60;i++)assert(!downtown(boot(0,i)))
})
ok('Wall approach, immediate steering release, kick and voluntary grapple release',()=>{
 const wall=()=>state({x:5.65,z:7.2,y:1.42,h:1.42,vy:1,vx:2,vz:9})
 const a=wall();step(a,{up:1,right:1});assert.equal(a.wall,1);assert(a.x<5.88)
 step(a,{up:1,left:1});assert.equal(a.wall,0);assert(a.vx<0&&a.vz>7)
 const b=wall();step(b,{up:1,right:1});step(b,{jump:true,left:1,up:1});assert(b.vx< -10&&b.vy>4&&b.stats.kicks===1)
 const c=state({z:3,vz:8},3)
 step(c,{up:1,right:1,act:true});for(let i=0;i<10;i++)step(c,{up:1,right:1})
 assert(c.x>.32&&c.rope);step(c,{jump:true,up:1});assert(!c.rope&&c.vy>4&&c.vz>8)
})
ok('Air steering, carried boost, low-speed vault and ledge cancel',()=>{
 const s=state({x:1.6,y:1,h:1,vz:13,vx:3})
 step(s);assert(s.vz>12.8&&s.vx>2.7);step(s,{left:1});assert(s.vx<2.65)
 const t=boot();const r=courseRoof(t,0)
 r.main='vault';Object.assign(t,{z:13.58,vz:2.6});step(t,{up:1});assert(t.vault>0&&!t.restart&&t.vz>1.7&&t.h<.5)
 const a=state({x:-13,z:10,h:.18,grab:7,grip:'edge',y:1})
 step(a,{jump:true,up:1});assert(a.grab===0&&a.vy>6&&a.vz>0)
})
ok('Moving decks transfer once, a missed boarding can land on a lower route',()=>{
 const s=boot(),r=courseRoof(s,0)
 for(const a of r.city.rides){
  s.time=1.7
  const p=platform(s,a),q=platform(s,a,s.time-1/60)
  Object.assign(s,{ride:a.key,x:q.x,y:q.y,z:q.z,vx:1,vz:6})
  carry(s,r,true);close(s.vx,1+60*(p.x-q.x));close(s.vz,6+60*(p.z-q.z));assert(!s.ride)
  const v=s.vz;carry(s,r,true);close(s.vz,v)
 }
 const a={},p={x:-13,z:12,ride:'ride-0',y:0,missedRide:true,branch:-1}
 formation(s,r,a,p,1,false);assert.equal(p.missedRide,false);assert.equal(a.detour,'ride-0')
})
ok('60 Hz damping and active-route framing with actual camera descriptors',()=>{
 const cam=new PerspectiveCamera(52,16/9,.14,400)
 const s=boot();s.vz=10
 let max=0,old=52
 for(let k=0;k<260;k++){
  s.z=112+k/6;s.x=laneX(s,1,s.z);s.vx=k%2?2:-2
  courseRoof(s,Math.floor(s.z/34))
  const l=lens(s)
  chaseCamera(cam,s,1,false)
  assert(Number.isFinite(cam.position.x)&&Math.abs(l.heading)<=.451)
  max=Math.max(max,Math.abs(cam.fov-old));old=cam.fov
 }
 assert(max<.8);report.maxFovTick=max
 s.vz=s.vx=0;for(let k=0;k<60;k++)lens(s)
 assert(s.lens.target>=65);lens(s);assert.equal(s.lens.target,52)
})
ok('Compatible old snapshots and deterministic mid-branch resume',()=>{
 const s=boot(),old=freezeRun(s);delete old.town.layoutVersion
 const legacy=makeRun(0,'city',undefined,undefined,{resume:hydrateRun(old)}).s
 assert(!downtown(legacy));assert(!courseRoof(legacy,0).flowBlock)
 for(let i=0;i<95;i++)step(s,{right:1})
 for(let i=0;i<18;i++)step(s,{up:1})
 const resumed=makeRun(0,'city',undefined,undefined,{resume:hydrateRun(freezeRun(s)),memory:structuredClone(s.town.memory)}).s
 for(let n=0;n<94;n++){
  for(const a of [s,resumed])step(a,{up:1,jump:n===14})
  for(const k of ['x','y','z','vx','vy','vz','ride','surface','safe','mode'])assert.equal(s[k],resumed[k])
  assert.deepEqual(followers(s),followers(resumed))
 }
})
ok('No stop or center snap on a shelter transfer, buffered landing jump, independent step',()=>{
 const t=state({z:678.86,x:2.94,vz:10,vx:2})
 t.town.exit=2
 t.town.walk=[{key:3,home:5,skin:1,z:670,x:1,base:0,side:1,job:0,start:0,delay:9,cost:100}]
 step(t,{up:1});assert.equal(t.town.node,1);assert(t.x>2.9&&t.vz>9&&t.vx>0);assert.equal(t.safe,1)
 const s=state({z:3,h:.21,y:.21,vy:-6})
 step(s,{jump:true});for(let k=0;k<5;k++)step(s)
 assert(s.vy>8&&s.stats.jumps===1)
 const a=boot(),r=courseRoof(a,11)
 const p={x:laneX(a,1,r.base+8),y:r.y,z:r.base+8,vz:8,h:0,branch:1}
 const first={},second={}
 formation(a,r,first,{...p},0,false);formation(a,r,second,{...p,z:p.z-3},1,false)
 assert.equal(first.move?.kind,'step');assert(!second.move)
})
ok('All three ward exits and five equipped kits from a clean start',()=>{
 for(const [k,d] of [[0,-1],[0,0],[0,1],[1,0],[2,0],[3,0],[4,0]]){
  const q=run({},d,k)
  assert.equal(q.ward,[9,10,1][d+1]);assert(q.safe>=55)
  report.routes.push({path:'main',kit:k,choice:d,destination:q.ward,safe:q.safe})
 }
})
ok('End-to-end lateral routes, changing levels, moving platforms, multi-branch recovery and delivery',()=>{
 for(const [name,turns] of Object.entries(paths)){
  const q=run(turns)
  assert.equal(q.ward,10,name+' '+q.fail);assert(q.safe>0);assert.equal(q.branches.length,20)
  let b=0
  for(const [i,side] of q.branches){if(i in turns)b=turns[i];assert.equal(side,b,name+' block '+i)}
  if(name==='east'||name==='west')assert(q.stats.climbs>0&&q.stats.boardings>0)
  fs.writeFileSync('proof/v50/'+name+'.json',JSON.stringify(q))
  report.routes.push({path:name,safe:q.safe,destination:q.ward,ticks:q.active,climbs:q.stats.climbs,boardings:q.stats.boardings})
 }
})
fs.writeFileSync('proof/v50/flow.json',JSON.stringify(report,null,2))
