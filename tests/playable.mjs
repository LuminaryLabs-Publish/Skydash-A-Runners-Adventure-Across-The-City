import fs from 'node:fs'
import assert from 'node:assert/strict'
import {fresh,courseRoof,advance,neutral,followers} from '../src/rules.mjs'
import {center,tangent,laneWorld,laneX,along} from '../src/bezier.mjs'
import {platform,support,rotor,chord,axis} from '../src/lanes.mjs'
import {sweep,carry,followRide} from '../src/platforms.mjs'
import {surfaceModel,vehicleId} from '../src/city-view.mjs'
import {animated,chaseCamera} from '../src/camera.mjs'
import {PerspectiveCamera} from 'three'
import {createHash} from 'node:crypto'
const json=p=>JSON.parse(fs.readFileSync(p))
const build=createHash('sha256').update(fs.readFileSync('index.html')).digest('hex')
assert.equal(build,json('proof/candidate.json').game)
const models=new Set(),roster=json('proof/playable-catalog.json')
const stats={build,seams:0,decks:0,rides:0,peak:0,kinds:{},models:0}
const pair=(a,b,e=1e-6)=>assert(Math.abs(a-b)<e,a+' / '+b)
const state=()=>Object.assign(fresh(0,'endless'),{seed:1234})
const s=state(),sites=[]
const seen=new Set()
for(let i=0;i<1200;i++){
 s.section=Math.floor(i/20)
 const r=courseRoof(s,i),z=r.base
 stats.peak=Math.max(s.regions.size,stats.peak)
 for(const side of [-1,0,1]){
  if(i%2===0){
   const d=.00001,at=laneWorld(s,side,z)
   pair((at-laneWorld(s,side,z-d))/d,(laneWorld(s,side,z+d)-at)/d,.00002)
   stats.seams++
  }
  assert.ok(Number.isFinite(tangent(s,z,side)))
  if(side){
   const x=laneX(s,side,z+.5)
   assert(Math.abs(x)>11&&Math.abs(x)<16)
   for(let a=7.05;a<Math.abs(x);a+=.12)assert(support(s,r,side*a,z+.5),'entry '+i+' / '+a)
  }
 }
 for(const p of r.city.surfaces){
  const [id]=surfaceModel(p)
  models.add(id)
  if(p.kind==='roof')models.add('beacons-'+p.j%20)
  for(const k of [-.5,.5]){
   const a=chord(s,p),u=p.z+k*p.d
   pair(a.x+a.slope*p.d*k,center(s,u)+axis(p,u))
  }
  const hit=support(s,r,p.x,p.z,p.y+.01)
  pair(p.y,hit.y)
  stats.decks++
 }
 for(const q of r.city.rides){
  const id=vehicleId(q)
  if(q.kind!=='service')models.add(id)
  const t=s.time=1.25+q.j*.005
  const p=platform(s,q,t),prev=platform(s,q,t-1/60)
  assert(along(q.map,0)===0&&along(q.map,1)===1)
  assert(q.map.every((x,j)=>!j||x>q.map[j-1]))
  const old={x:prev.x,y:prev.y+.1,z:prev.z}
  const hero={...s,x:p.x,y:p.y-.1,z:p.z,ride:q.key}
  assert.equal(sweep(hero,r,old)?.key,q.key)
  assert(!sweep({...hero,y:p.y+.4},r,old))
  assert.equal(support(s,r,p.x,p.z,p.y+.01).key,q.key)
  Object.assign(hero,prev,{ride:q.key});carry(hero,r,false)
  for(const k of ['x','y','z'])pair(hero[k],p[k])
  Object.assign(hero,prev,{ride:q.key});carry(hero,r,true)
  assert.equal(hero.ride,null)
  pair(hero.airX,(p.x-prev.x)*60);pair(hero.airZ,(p.z-prev.z)*60)
  pair(hero.liftOff,(p.y-prev.y)*60)
  if(['cargo','heli'].includes(q.kind)){
   assert(rotor(s,r,{x:p.x+q.side*3.38,z:p.z,y:p.y+2.3}))
   assert(!rotor(s,r,p))
  }
  if(q.kind!=='service'&&!seen.has(id)){
   sites.push({i,side:q.side,id})
   seen.add(id)
  }
  stats.rides++;stats.kinds[q.kind]=(stats.kinds[q.kind]||0)+1
 }
}
assert.equal(stats.peak,3);assert.equal(Object.keys(stats.kinds).length,8)
assert.deepEqual([...models].sort(),Object.keys(roster).sort())
assert.equal(sites.length,90)
stats.models=models.size
const a=state(),r=courseRoof(a,0),ride=r.city.rides[0],p=platform(a,ride)
Object.assign(a,{ride:p.key,rideX:0,rideZ:0})
for(let j=0;j<6;j++){
 const f={...p,ride:p.key,rideX:0,rideZ:0}
 assert.equal(followRide(a,r,f,{},j),j<4);assert.equal(f.missedRide,j>=4)
}
const step=(s,n,k)=>advance(s,n/60,{...neutral(),...k})
const poses=[]
for(const rate of [30,60,120]){
 const s=state(),cam=new PerspectiveCamera(52,16/9,.1,100)
 let previous=s.z
 for(let i=0;i<rate;i++){
  advance(s,1/rate,{...neutral(),up:1})
  const v=animated(s)
  assert(v.z>=previous-1e-7)
  previous=v.z
  chaseCamera(cam,v,1,false)
  assert(cam.position.toArray().every(Number.isFinite))
 }
 poses.push([...cam.position.toArray(),cam.fov])
}
for(const b of poses.slice(1))b.forEach((v,i)=>pair(v,poses[0][i]))
stats.camera={rates:[30,60,120],pose:poses[0]}
for(const [key,delay] of [['left',86],['right',78]]){
 const s=state()
 step(s,delay,{[key]:1});step(s,146-delay,{[key]:1,jump:true});step(s,40,{})
 assert(s.surface==='tower'&&!s.restart)
 if(key==='right')assert(s.stats.grabs===1&&s.stats.climbs===1)
 step(s,74,{up:1});step(s,75,{up:1,jump:true})
 assert(s.surface==='tower'&&s.z>18&&!s.restart)
}
stats.sites=sites
fs.writeFileSync('proof/v31/playable.json',JSON.stringify(stats,null,2)+'\n')
console.log('PASS',stats.models,'models',stats.kinds,stats.decks,'surfaces',stats.seams,'seams')
