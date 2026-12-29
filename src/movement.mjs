import {advanceActionLocomotion} from './engine-runtime.mjs'
import {ledge} from './routes.mjs'
import {effectEvent,prize} from './hazards.mjs'
// Cache the Kit's normalized directional intents. Skydash owns acceleration,
// special transitions and contact resolution in its existing fixed step.
const directions=new Map()
export function heading(x,z){
 const key=x+3*z
 if(directions.has(key))return directions.get(key)
 const v=advanceActionLocomotion({grounded:true},{input:{x,z},delta:1/60},
   {actorId:'runner',gravity:0,groundDrag:0,groundAcceleration:60,speed:1}).velocity
 directions.set(key,v)
 return v
}
export function climb(s,r,base,previous,dx){
 const height=ledge(s,r,s.x,s.z)
 if(!height||r.weak&&s.broken.has(r.i)&&s.time-s.broken.get(r.i)>.55){
  if(s.upper&&s.vy===0)s.vy=-.15
  s.upper=0;s.grab=0
  return base
 }
 const top=base+height
 if(s.wall&&s.wall===r.side||!s.grab&&s.y>=top-.08&&s.vy<=0||s.upper===r.i+1){
  if(s.upper!==r.i+1){s.stats.climbs++;prize(s,'climb'+r.i,130,'High line');s.flow=65}
  s.upper=r.i+1;s.grab=0
  return top
 }
 if((!r.flowBlock||!s.kick)&&s.y>=top-1.45&&s.vy<=4&&s.vy>-12&&dx*r.side>=0&&s.vz>=0){
  if(!s.grab){s.grab=13;s.stats.grabs++;effectEvent(s,'grab',s,.19,'wall')}
  s.vy=0;s.vz=r.flowBlock?s.vz*.979:1.7;s.y+=(top-s.y)/s.grab
  if(--s.grab===0){s.y=top;s.upper=r.i+1;s.flow=60;s.stats.climbs++;prize(s,'climb'+r.i,130,'Ledge save')}
  return s.grab?base:top
 }
 if(s.z>previous&&previous<=r.base+10.3&&s.y<top-.3){
  s.z=r.base+9.995;s.vz=r.flowBlock?-Math.min(1.4,s.vz*.17):0
 }else if(s.y<top-.3){if(!r.flowBlock||Math.abs(s.x-r.side*r.path.edge)<.48){s.x=(r.path.edge-.025)*r.side;s.vx=0}}
 return base
}
