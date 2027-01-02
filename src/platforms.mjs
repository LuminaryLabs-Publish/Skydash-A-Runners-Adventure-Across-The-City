import {landAction} from './air.mjs'
import {Motion} from './profiles.mjs'
import {platformById,platform,support,inside,axis} from './crossings.mjs'

// Translate a planted runner once per fixed tick. On a jump only the launch
// velocity transfers. The airborne player is free to steer independently.
export function carry(s,r,jump){
 if(!s.ride)return
 const a=platformById(s,r,s.ride)
 if(!a){s.ride=null;return}
 const p=platform(s,a.ride,s.time-1/60)
 const dx=a.x-p.x,dz=a.z-p.z,dy=a.y-p.y
 if(jump){
  if(r.flowBlock){
   s.vx+=dx*60;s.vz+=dz*60;s.liftOff=dy*60;s.ride=null
   return
  }
  s.airX=dx*60;s.airZ=dz*60;s.liftOff=dy*60
  s.ride=null
 }else{s.x+=dx;s.z+=dz;s.y+=dy}
}
export function launch(s){
 if(s.airX||s.airZ||s.liftOff){
  s.x+=s.airX/60;s.z+=s.airZ/60
  if(s.liftOff){s.vy+=s.liftOff;s.liftOff=0}
  s.airX*=.985;s.airZ*=.985
 }
}
// Cross the platform's moving top in relative coordinates, then check the
// horizontal footprint at time of contact rather than at the end of the tick.
export function sweep(s,r,prev){
 if(!r.city)return
 for(const a of r.circuit?.allRides??r.city.rides){
  if(!a.crossing&&s.x*a.side<7.02)continue
  const old=platform(s,a,s.time-1/60),p=platform(s,a)
  const from=prev.y-old.y,to=s.y-p.y
  if(from<-.055||to>.015||to>=from)continue
  const t=Math.max(0,Math.min(1,from/(from-to)))
  const x=prev.x-old.x+t*(s.x-prev.x-p.x+old.x)
  const z=prev.z-old.z+t*(s.z-prev.z-p.z+old.z)
  if(Math.abs(x)<=a.w/2+.07&&Math.abs(z)<=a.d/2+.07)return p
 }
}
export function outside(s,r,old,on,dx,emit,prize){
 const prior=s.prior||old
 const land=p=>{
  const entering=p.ride&&p.key!==s.ride
  if(entering){
   s.stats.boardings++;if(p.ride.lift>1)s.stats.airlifts++
   prize(s,p.key,175,p.ride.lift>1?'Sky ride':'Roof ride')
   emit(s,'rail',s.x,.23,'metal')
  }
  if(s.vy<-4){s.contactSpeed=-s.vy;s.land=9;emit(s,'land',s.x,Math.min(1,-s.vy/14))}
  s.ride=p.ride?p.key:null;s.surface=p.kind
  if(r.flowBlock)s.contactKey=p.key
  s.y=p.y;s.vy=s.h=s.fall=s.wall=s.airX=s.airZ=s.liftOff=s.grab=0
  if(s.trick||s.brace)landAction(s,r,emit)
  s.facade=false
  if(s.doubleSpent){s.doubleSpent=false;s.cd=0}
  if(s.ride){s.rideX=s.x-p.x;s.rideZ=s.z-p.z}
 }
 let top=support(s,r,s.x,s.z,Infinity,.025)
 if(r.sky&&top?.kind==='perch'&&s.y<top.y-.14)top=support(s,r,s.x,s.z,top.y-.15,.025)
 if(r.sky&&s.wall&&s.surface==='facade'){s.wall=0;s.facade=false}
 if(s.wall&&!s.facade)s.wall=0
 if(s.grip){
  const p=r.circuit&&s.grip.startsWith('span-')?support(s,r,s.x,s.z,Infinity,.28):r.city.surfaces.find(v=>v.key===s.grip)
  if(p?.key===s.grip&&inside(p,s.x,s.z,.28)){
   s.y+=(p.y-s.y)/s.grab;s.h=.2;s.vy=0
   if(r.flowBlock){s.vz*=.981;s.vx*=.94}
   else{s.vz*=.65;s.vx=0}
   if(--s.grab===0){s.grip=null;s.stats.climbs++;land(p)}
   return
  }
  s.grip=null;s.grab=0
 }
 if(top&&(top.key===s.ride||on&&s.vy===0&&Math.abs(s.y-top.y)<.4&&
    !(top.fragile!==undefined&&top.y<s.y-.03))){land(top);return}
 if(s.ride){s.ride=null;s.vy=-.01}
 if(!s.dash){s.vy-=Motion.gravity/60;s.y+=s.vy/60}
 const crossed=sweep(s,r,prior)
 if(crossed){land(crossed);return}
 const floor=support(s,r,s.x,s.z,Math.max(prior.y,s.y)+.12,.025)
 if(floor&&s.vy<=0&&s.y<=floor.y+.012){land(floor);return}
 if(top&&!top.ride&&top.y>s.y+.02&&top.kind!=='bridge'&&top.kind!=='perch'){
  const gap=top.y-s.y,side=Math.sign(top.x)
  if((!r.flowBlock||!s.kick&&(dx*side>=0||s.vz>2.1))&&gap<(r.flowBlock?1.54:1.32)&&s.vy<=3&&s.vy>-11){
   s.grip=top.key;s.grab=12;s.stats.grabs++;s.h=.15;s.vy=0
   if(!r.flowBlock)s.x=axis(top,s.z)+Math.sign(s.x-axis(top,s.z))*Math.min(top.w/2-.11,Math.abs(s.x-axis(top,s.z)))
   emit(s,'grab',s.x,.16,'wall');return
  }
  const edge=axis(top,s.z)-side*(top.w/2+.035)
  if(Math.abs(prior.x-edge)<.6&&top.kind==='tower'){
   s.x=edge;s.vx=r.flowBlock?side*Math.min(0,s.vx*side):0
   if(s.vz>1.1&&!s.kick&&(r.flowBlock?dx*side>0:dx*side>=0)&&s.h>.1){
    if(!s.facade){s.stats.wallRuns++;s.hang=0}
    if(++s.hang<82){s.wall=side;s.facade=true;s.vy=Math.max(s.vy,2.65)}
   }
  }else if(!inside(top,prior.x,prior.z)&&Math.abs(prior.z-top.z)>top.d/2){
   if(!r.sky||!['escape','catwalk','balcony'].includes(top.kind)){s.z=prior.z;s.vz=0}
  }else if(r.sky&&top.sky&&!['escape','catwalk','balcony'].includes(top.kind)&&!inside(top,prior.x,prior.z)){
   s.x=prior.x;s.vx=0
  }
 }
 if(top?.kind==='tower'&&s.facade&&s.hang>=82){s.facade=false;s.wall=0;s.kick=18;s.vx=-top.side*4}
 if(!top||top.kind!=='tower'||s.kick){s.facade=false;s.wall=0}
 s.h=Math.max(.015,s.y-(floor?.y??r.y-6))
 s.surface='air'
 if(r.flowBlock)s.contactKey=''
}
export function recordRide(s,p){
 p.ride=s.ride;p.rideX=s.rideX;p.rideZ=s.rideZ;p.surface=s.surface
}
export function followRide(s,r,p,a,index=0){
 if(!p.ride)return true
 const v=platformById(s,r,p.ride)
 if(!v)return false
 const same=s.ride===p.ride
 if(same){
  a.seatX=(index%2?1:-1)*Math.min(.77,v.w*.31)
  a.seatZ=Math.max(-v.d/2+.29,Math.min(v.d/2-.29,s.rideZ+(s.rideZ<-.55?1:-1)*(1.34+Math.floor(index/2)*1.06)))
 }
 const x=v.x+(a.seatX??p.rideX)
 const z=v.z+(a.seatZ??p.rideZ)
 const distance=Math.hypot(x-p.x,z-p.z)
 if((distance>3.9||v.y-p.y>2.95)&&a.onboard===undefined||same&&index>=4){
  // An out-of-reach deck leaves a real person on a reachable approach.
  if(r.flowBlock){p.missedRide=true;return false}
  p.x=v.x;p.z=r.base+8.3;p.y=r.y;p.h=0;p.missedRide=true
  return false
 }
 const weight=Math.min(1,Math.max(0,(s.tick-(a.onboard??=s.tick))/9))
 p.x+=(x-p.x)*weight;p.z+=(z-p.z)*weight
 p.y+=(v.y-p.y)*weight+Math.sin(weight*Math.PI)*.72
 p.h=Math.max(0,p.y-v.y);p.missedRide=false
 return true
}
