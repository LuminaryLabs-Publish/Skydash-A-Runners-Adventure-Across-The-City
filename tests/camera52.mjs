import fs from 'node:fs'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {center} from '../src/bezier.mjs'
import {chaseCamera} from '../src/camera.mjs'
import {drive,routes,rideCorner} from './drive52.mjs'
const sha=JSON.parse(fs.readFileSync('proof/candidate.json')).game
const checks=[]
for(const [aspect,scale,reduce] of [[16/9,1,false],[390/844,1.64,false],[844/390,.9,false],[1,1,true]]){
 const cam=new PerspectiveCamera(52,aspect,.14,850),p=new Vector3()
 const m={aspect,scale,reduce,ticks:0,walls:0,dx:0,dy:0,peak:0,fov:0,angle:0,bad:0}
 for(const id of ['corner','east','weave']){
  let last
  const q=drive(routes[id],0,0,(s,j,t)=>{
   if(id==='corner')rideCorner(s,j,t)
   if(!s.lens)return
   chaseCamera(cam,s,scale,reduce)
   cam.updateMatrixWorld(true)
   p.set(center(s,s.z)+s.x,s.y+1.04,-s.z).project(cam)
   assert(Number.isFinite(p.x+p.y+p.z))
   if(Math.abs(p.x)>.8||Math.abs(p.y)>.87||p.z<0||p.z>1)m.bad++
   m.dx=Math.max(m.dx,Math.abs(p.x));m.dy=Math.max(m.dy,Math.abs(p.y))
   if(last){
    m.peak=Math.max(m.peak,cam.position.distanceTo(last.eye))
    m.angle=Math.max(m.angle,cam.quaternion.angleTo(last.rot))
    m.fov=Math.max(m.fov,Math.abs(cam.fov-last.fov))
   }
   last={eye:cam.position.clone(),rot:cam.quaternion.clone(),fov:cam.fov}
   m.ticks++;if(s.wall)m.walls++
  })
  assert.equal(q.ward,10)
 }
 console.log(m);checks.push(m)
}
fs.writeFileSync('proof/v52/camera.json',JSON.stringify({sha,checks},null,2))
for(const v of checks)assert(!v.bad&&v.peak<.58&&v.angle<.1&&v.fov<.8&&v.walls>=60)
