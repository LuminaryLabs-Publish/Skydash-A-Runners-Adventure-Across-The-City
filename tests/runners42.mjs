import {makeSurfaces} from '../src/surfaces.mjs'
// node tests/runners42.mjs — presentation only, no build or browser required.
import assert from 'node:assert/strict'
import * as T from 'three'
import {makeRun} from '../src/sim.mjs'
import {crewCoverage,crewLane,makeBatches} from '../src/batches.mjs'
import {finishKit} from '../src/finish.mjs'
import {chaseCamera} from '../src/camera.mjs'
import {followers} from '../src/rules.mjs'

const run=makeRun(),{s,engine,input}=run
const poses=engine.n.animation.getDescriptors('poses').rescue
assert.deepEqual(s.presentation.poses,poses)
assert.ok(poses.tuck>poses.kneeDrive&&poses.crewScale<1)
input.up=1
for(let i=0;i<69;i++)run.frame(1/60)
const trail=followers(s,true)
assert.ok(trail.length>=2)
const original=structuredClone(trail)
const lane=(p,j=0)=>crewLane(p,j,poses.crewWidth)
assert.ok(lane(trail[0])<-.5&&lane(trail[1],1)>.5)
for(const flags of [{wall:1},{rope:{}},{ride:'heli'},{grab:3},{upper:1},{evade:'dodge'},
 {rejoining:1},{angle:Math.PI/2},{x:3},{z:31},{z:34}]){
 assert.ok(lane({...trail[0],...flags})===0)
}
assert.ok(Math.abs(lane(trail[0],.5))<1e-8)
assert.equal(lane({...trail[0],angle:Math.PI/2,handoff:1}),lane(trail[0]))
assert.deepEqual(trail,original)
assert.deepEqual(followers(s,false),original)

const scene=new T.Scene(),finish=finishKit()
finish.ink('runner',1.52,1.08)
const batch=makeBatches(scene,finish,()=>{},makeSurfaces(finish))
const cam=new T.PerspectiveCamera(52,1,.83,127)
const rig=new T.Group();rig.name='blaze'
const pivots=Object.fromEntries('body Head ArmL ArmR ElbowL ElbowR LegL LegR KneeL KneeR'.split(' ').map(k=>[k,rig]))
let views=0
for(const [aspect,d] of [[16/9,1],[.5,1.64],[16/9,.8],[16/9,1.2]]){
 cam.aspect=aspect;cam.updateProjectionMatrix()
 const state=makeRun().s
 state.z=20
 chaseCamera(cam,state,d,false)
 batch.begin(cam,486,1)
 const focus=new T.Vector3(0,1.19,-20.25)
 const disk=.91*cam.projectionMatrix.elements[5]/focus.distanceTo(cam.position)
 focus.project(cam);batch.protect(focus,disk,486*aspect,486)
 for(let j=0;j<6;j++){
  const pos=new T.Vector3(lane(trail[0],j),1.53,-20.28+1.52*(j+1))
  const r=disk*.49+.35*cam.projectionMatrix.elements[5]/pos.distanceTo(cam.position)
  assert.equal(crewCoverage(cam,focus,pos.project(cam),r),0)
 }
 assert.equal(crewCoverage(cam,focus,focus.clone().setZ(focus.z+.01),disk),0)
 assert.equal(crewCoverage(cam,focus,focus.clone().setZ(focus.z-.01),disk),1)
 rig.position.set(0,0,-18.48);rig.updateMatrixWorld(true)
 batch.actor(rig,pivots,1)
 const n=batch.end(),soft=batch.layers.find(l=>l.solid.geometry.hasAttribute("obstruction"))
 const front=scene.children.find(m=>m.material.colorWrite===false)
 assert.ok(n>0&&n<=soft.capacity)
 assert.ok(front.visible&&front.instanceMatrix===soft.solid.instanceMatrix)
 assert.equal(front.count,n);assert.equal(soft.override.depthFunc,T.EqualDepth)
 batch.begin(cam,486,1);batch.end()
 assert.ok(!front.visible&&!soft.solid.visible)
 views++
}
console.log('PASS native runner descriptors, immutable trail, constrained shoulders, projected clearance and shared depth on',views,'camera configurations')
