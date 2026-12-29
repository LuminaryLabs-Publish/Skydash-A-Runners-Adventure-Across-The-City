// CPU-only presentation regression. No build, renderer, clock or save writes.
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {makeRun} from '../src/sim.mjs'
import {followers} from '../src/rules.mjs'
import {chaseCamera} from '../src/camera.mjs'
import {crewLane,crewPhase,landingLoad,welcomeHop} from '../src/batches.mjs'
import {offset} from '../src/routes.mjs'
import {driver} from './endure4.mjs'

const {engine,s,frame}=makeRun(0,'city',undefined,driver())
// Historical fixed-tick 4.x tape uses the original ward as a resumed 4.x save would.
delete s.town.layoutVersion
const poses=engine.n.animation.getDescriptors('poses').rescue
assert.deepEqual(s.presentation.poses,poses)
assert.ok(poses.wallLean>.81&&poses.wallDrive>1&&poses.compression>.112)
const phase=(step,key)=>crewPhase(step,key,poses.crewCadence)
assert.notEqual(phase(24,1),phase(24,20)) // duplicate skin, separate runner
for(let n=0;n<36;n++){
 const a=phase(24,n),b=phase(24.1,n)
 assert.ok(b-a>.09&&b-a<.11)
 assert.equal(phase(24,n),a)
}
assert.equal(landingLoad(0),0)
assert.ok(landingLoad(8)>.99&&landingLoad(8)>landingLoad(11))
assert.ok(landingLoad(5)>landingLoad(3))
assert.equal(welcomeHop(-30),0)
assert.equal(welcomeHop(19),1)
assert.equal(welcomeHop(38),0)
assert.equal(welcomeHop(11),welcomeHop(27))
const lane=(p,j)=>crewLane(p,j,poses.crewWidth,poses.airWidth)
const arc=Object.freeze({x:0,z:31,h:1.7,angle:Math.PI})
assert.ok(lane({...arc,h:0},0)===0)
assert.equal(lane(arc,0),-poses.airWidth)
assert.equal(lane(arc,1),poses.airWidth)
for(const flags of [{wall:1},{ride:'heli'},{grab:3},{rope:{}},{x:3},{upper:1},{evade:'dodge'}])
 assert.ok(lane({...arc,...flags},0)===0)

const tape=JSON.parse(readFileSync(new URL('../proof/v4/crossing-inputs.json',import.meta.url)))
const ratios=[]
let airborne=0,arrivals=0,samples=0
for(let tick=1;tick<=4800;tick++){
 frame(1/60);s.events.length=0
 // This historical recording crosses into a second pre-5.0 ward.
 // New live arrivals use the new layout. Keep both fixture wards on 4.x.
 if(s.town.layoutVersion!==undefined){delete s.town.layoutVersion;s.regions.clear()}
 const line=followers(s,true)
 for(const [j,p] of line.entries()){
  const cursor=s.chain[j].cursor,rank=cursor==null?j:Math.max(j,(s.dist-cursor)/1.52-1)
  assert.ok(Math.abs(lane(p,rank))<=poses.airWidth+1e-6)
  assert.ok(Number.isFinite(phase(p.step,p.key)))
  samples++
  if(p.h>1)airborne++
 }
 for(const w of s.town.walk)if(welcomeHop(s.tick-w.start-w.delay)===1)arrivals++
 // 4.2 capture with three crew, two aloft. Measure projected center spacing
 // from the leader in the actual camera, using the same live history samples.
 if(tick===2248){
  assert.equal(line.length,3)
  const saved=structuredClone(line)
  for(const [aspect,distance] of [[16/9,1],[.5,1.64],[16/9,.8],[16/9,1.2]]){
   const camera=new T.PerspectiveCamera(52,aspect,.83,127)
   chaseCamera(camera,s,distance,false);camera.updateMatrixWorld()
   const screenX=(p,dx)=>new T.Vector3(offset(s,p.z)+p.x+dx,p.y+1.18,-p.z).project(camera).x
   const hero=screenX(s,0)
   for(const [j,p] of line.entries()){
    const prior=Math.abs(screenX(p,crewLane(p,j,.62))-hero)
    const next=Math.abs(screenX(p,lane(p,j))-hero)
    assert.ok(next>prior)
    if(p.h>1){assert.ok(next>prior*1.5);ratios.push(next/prior)}
   }
  }
  assert.deepEqual(followers(s,true),saved)
 }
}
assert.equal(ratios.length,8)
assert.ok(airborne>0&&arrivals>0)
assert.deepEqual({safe:s.safe,meters:s.meters,ward:s.town.node,local:s.z},tape.expected)
console.log('PASS 4,800 native ticks, unchanged crossing result, timed stride, compression, wall descriptors, staggered celebration', {
 samples,airborne,arrivals,minimumAirCenterRatioAt2248:Math.min(...ratios).toFixed(3)
})
