// Focused regression. Uses the real Engine timeline and camera without a browser.
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {makeRun} from '../src/sim.mjs'
import {followers} from '../src/rules.mjs'
import {chaseCamera} from '../src/camera.mjs'
import {freezeRun} from '../src/city-save.mjs'
import {offset} from '../src/routes.mjs'
import {crewRelief,crewLane,leaderSilk,refinePose} from '../src/batches.mjs'
import {impact,newBody,advanceFall,crashPose,fallingCrew} from '../src/ragdolls.mjs'
import {driver} from './endure4.mjs'

const {engine,s,frame}=makeRun(0,'city',undefined,driver())
// Historical fixed-tick 4.x tape uses the original ward as a resumed 4.x save would.
delete s.town.layoutVersion
const motion=engine.n.animation.getDescriptors('poses').rescue
assert.deepEqual(s.presentation.poses,motion)
assert.equal(leaderSilk(),leaderSilk())
assert.equal(leaderSilk().color.getHex(),0xd6ff43)
assert.equal(leaderSilk().transparent,false)
assert.equal(leaderSilk().toneMapped,false)

const tape=JSON.parse(readFileSync(new URL('../proof/v4/crossing-inputs.json',import.meta.url)))
const views=[[16/9,1],[.5,1.64],[16/9,.8],[16/9,1.2]].map(([aspect,distance])=>({
 camera:new T.PerspectiveCamera(52,aspect,1.58,124),distance
}))
let grounded=0,guarded=0,relieved=0,matched=0,peak=0
const sample=new T.Vector3()
for(let tick=1;tick<=4800;tick++){
 frame(1/60);s.events.length=0
 // This historical recording crosses into a second pre-5.0 ward.
 // New live arrivals use the new layout. Keep both fixture wards on 4.x.
 if(s.town.layoutVersion!==undefined){delete s.town.layoutVersion;s.regions.clear()}
 const line=followers(s,true)
 const old=[],next=[]
 const before=tick===2248?JSON.stringify(freezeRun(s)):null
 for(const [j,p] of line.entries()){
  const cursor=s.chain[j].cursor,rank=cursor==null?j:Math.max(j,(s.dist-cursor)/1.52-1)
  const prior=crewLane(p,rank,.79,1.17)
  const dx=crewRelief(line,j,rank,motion)
  assert.ok(Number.isFinite(dx)&&Math.abs(dx)<=motion.airWidth*(1+motion.flightSpread)+1e-6)
  if(!p.h){assert.equal(dx,prior);grounded++}
  if(p.wall||p.rope||p.ride||p.grab||p.upper||['grab','dodge'].includes(p.evade)){
   assert.ok(dx===0);guarded++
  }
  if(Math.abs(dx)>Math.abs(prior)+.1)relieved++
  peak=Math.max(peak,Math.abs(dx))
  old.push(prior);next.push(dx)
 }
 if(before!==null)assert.equal(JSON.stringify(freezeRun(s)),before)
 if(tick>=2236&&tick<=2263){
  assert.equal(line.length,3)
  for(const {camera,distance} of views){
   chaseCamera(camera,s,distance,false);camera.updateMatrixWorld()
   const x=(j,lanes)=>{
    const p=line[j]
    return sample.set(offset(s,p.z)+p.x+lanes[j],p.y+1.18,-p.z).project(camera).x
   }
   const gap=lanes=>Math.abs(x(2,lanes)-x(0,lanes))
   assert.ok(gap(next)>gap(old))
   if(tick===2248)assert.ok(gap(next)>gap(old)*1.5)
   matched++
  }
 }
}
assert.equal(matched,112)
assert.ok(grounded>1000&&relieved>100)
assert.deepEqual({safe:s.safe,meters:s.meters,ward:s.town.node,local:s.z},tape.expected)
const jumper=Object.freeze({x:.33,y:2.2,h:2.2,z:23,angle:Math.PI})
for(const flags of [{wall:-1},{rope:{}},{ride:'car'},{grab:3},{upper:1},{evade:'dodge'},{evade:'grab'}]){
 assert.ok(crewRelief([jumper,jumper,{...jumper,...flags}],2,2,motion)===0)
 guarded++
}

// Minimal named pivots exercise the same reset, recovery and visibility paths.
function actor(){
 const pivots=Object.fromEntries('body Head ArmL ArmR LegL LegR KneeL KneeR ElbowL ElbowR'.split(' ').map(k=>[k,new T.Group()]))
 const rig=new T.Group(),spot=new T.Group(),oval=new T.Group(),foot=new T.Group()
 spot.userData.actor={pivots}
 const pose=()=>{
  for(const joint of Object.values(pivots))joint.rotation.set(0,0,0)
  rig.rotation.set(0,0,0);rig.scale.setScalar(1);rig.position.setScalar(0)
  rig.visible=oval.visible=foot.visible=true
 }
 return {rig,pivots,spot,oval,foot,pose}
}
const hero=actor(),scarf=new T.Group()
refinePose(hero.pivots,hero.rig,'hero',{h:0},0,1,scarf,motion)
assert.equal(scarf.rotation.y,0)
refinePose(hero.pivots,hero.rig,'hero',{...jumper,vy:-7},1,1,scarf,motion)
assert.ok(scarf.rotation.y>.3&&hero.pivots.LegL.rotation.x>0)
const crew=actor()
refinePose(crew.pivots,crew.rig,'crew',{rejoining:.5},1,1,null,motion)
assert.ok(crew.pivots.Head.rotation.x<0&&crew.rig.rotation.x>0)
for(let age=0;age<=58;age++){
 hero.pose();crashPose(hero,59-age,false,true)
 assert.equal(hero.rig.visible,age<9)
 assert.equal(hero.foot.visible,age<4)
 hero.pose();crashPose(hero,59-age,false,false)
 assert.ok(hero.rig.visible&&hero.rig.scale.y===1)
}
assert.ok(Math.abs(hero.rig.rotation.z)<1e-8)
const event=Object.freeze({key:13,skin:1,z:13,x:1,y:2,at:100,vz:8.7})
const a=newBody(),b=newBody()
impact(a,event);impact(b,event)
assert.ok(a.a[3]<0&&a.a[7]>0)
for(let i=0;i<=45;i++)advanceFall(a,i)
advanceFall(b,45);advanceFall(b,45)
assert.deepEqual(a,b)
assert.ok(a.drop<0&&Math.abs(a.roll)>1&&a.a.every(v=>Math.abs(v)<2.25))
let retired=0
const draw=fallingCrew({},()=>crew,()=>retired++)
assert.equal(draw({tick:100,z:13,falls:[event]},0,false,1),1)
assert.ok(crew.pivots.ArmR.rotation.z>1.5)
assert.equal(draw({tick:116,z:13,falls:[event]},0,false,1),1)
assert.ok(crew.pivots.ArmR.rotation.z<.8&&crew.rig.position.x<0)
assert.equal(draw({tick:117,z:13,falls:[event]},0,true,1),0)
assert.equal(retired,1)
console.log('PASS unchanged 4800-tick result, saved state, two-shoulder spacing, recovery, fatal flare and fixed-step falls',
 {grounded,guarded,relieved,matched,peak:peak.toFixed(3)})
