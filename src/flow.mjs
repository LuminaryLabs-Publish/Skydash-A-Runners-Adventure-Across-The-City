import {Motion} from './profiles.mjs'
// All values are course metres and 60 Hz ticks. Contact impulses change only
// the normal component. Nothing here chooses a lane or writes a route target.
const approach=(v,w,k)=>v<w?Math.min(w,v+k):Math.max(w,v-k)
export function steer(s,intent,on,speed){
 const ground=on&&!s.grab
 const slide=ground&&s.skid>0
 const drift=(v,input,target,groundRate,airRate)=>{
  const coast=target*v>=0&&Math.abs(v)>Math.abs(target)
  let rate=airRate
  if(slide)rate=.11
  else if(ground&&input*v<0&&Math.abs(v)>6)rate=Math.max(groundRate,Motion.brakeRate)
  else if(ground&&coast&&input&&s.flow)rate=Motion.carryRate
  else if(!ground&&v*input<0&&s.kick&&s.flow)rate=Motion.airBrake
  else if(ground)rate=coast&&input ? .19 : groundRate
  else if(!input||coast)rate=.085
  return approach(v,target,rate)
 }
 s.vz=drift(s.vz,intent.z,speed*intent.z,Motion.forwardRate,Motion.airRate)
 // Preserve a kick's initial impulse but let the player countersteer.
 s.vx=drift(s.vx,intent.x,intent.x*Motion.side,Motion.strafeRate,s.kick?Motion.kickSteer:Motion.airSteer)
 if(s.kick&&!intent.x&&!ground)s.vx*=.984
}
export function release(s,dx,dz){
 if(s.wall&&(dx*s.wall<0||dz<0)){
  s.vx=-s.wall*Math.max(Motion.releaseSide,Math.abs(s.vx));s.wall=0;s.facade=false
  s.kick=8;s.flow=22
 }
 if(s.grab&&(dz<0||!dz&&dx*Math.sign(s.x)<0)){
  s.grab=0;s.grip=null;s.vy=-.7;s.kick=9
 }
}
export function rideWall(s,base,side,face,dx,train){
 const scale=Math.min(1,Math.abs(s.vz)/11)
 const normal=s.x*side
 const wanted=face-.08
 // Approach the contact plane over several ticks, never lift to a fixed pose.
 const pull=Math.max(0,Math.min(.075,(wanted-normal)*.32))
 s.x=side*Math.min(face,normal+pull)
 s.vx=side*Math.min(0,side*s.vx)
 s.vz=approach(s.vz,Math.max(s.vz,train?12.5:10.65),.15)
 s.vy=approach(s.vy,dx===side?.95*scale:-.35,.48)
 s.y=Math.max(base+.24,s.y+s.vy/60)
 if(++s.hang>=120||s.z%34>=20.75||s.vz<1.6){
  s.flow=45;s.corner=side;s.cornerUntil=s.tick+112
  s.vx=-side*1.75;s.vy=Math.max(0,s.vy);s.kick=12;s.wall=0
 }
}
// The Exchange tower is in the space between two routes. Use a swept
// approach face. Lateral input slides along it or clears the corner.
export function towerContact(s,r,x,z){
 const box=r.splitTower
 if(!box)return
 const u=s.z-r.base
 const {left,right,front,back}=box
 if(s.x<=left||s.x>=right||u<=front||u>=back)return
 if(s.rope){s.rope=null;s.vy=Math.min(0,s.vy)}
 if(z-r.base<=front||z-r.base>=back){
  s.z=r.base+(z-r.base<=front?front:back)
  s.vz=0
 }else{
  s.x=x<=left?left:right
  s.vx=0
 }
}
