// Record once per moving simulation tick. A single rolling buffer is shared by
// follower collision, animation and the Nexus trail. A replay snapshot without
// a head cursor is already in newest-first order.
import {recordRide} from './platforms.mjs'
const capacity=850
export function historyAt(s,age){
 const list=s.history
 if(age<0||age>=list.length)return
 if(s.historyHead===undefined)return list[age]
 const index=s.historyHead-age
 return list[index<0?index+list.length:index]
}
export function writeSample(s){
 const list=s.history
 if(s.historyHead===undefined){
  if(list.length>capacity)list.length=capacity
  list.reverse();s.historyHead=list.length-1
 }
 const head=s.historyHead=(s.historyHead+1)%capacity
 const p=list[head]??={}
 p.x=s.x;p.y=s.y;p.z=s.z;p.h=s.h;p.dist=s.dist;p.angle=s.angle;p.step=s.step
 recordRide(s,p)
 if(s.town?.layoutVersion===5&&(s.town.node===0||s.town.skyline===53)){
  p.branch=Math.abs(s.x)>(s.town.skyline>=51?2.62:7.02)?Math.sign(s.x):0
  p.contact=s.contactKey||''
 }
 p.grab=s.grab;p.upper=s.upper;p.wall=s.wall;p.duck=s.duck;p.kick=s.kick;p.vault=s.vault;p.land=s.land
 p.style=s.style||0;p.vx=s.vx;p.recoverStep=s.recoverStep||0;p.contactSpeed=s.contactSpeed||0;p.dash=s.dash;p.pulse=s.pulse;p.vz=s.vz;p.vy=s.vy;p.flip=s.flip;p.flow=s.flow
 p.rope=s.rope?Object.assign(p.rope||{},s.rope):null
}
