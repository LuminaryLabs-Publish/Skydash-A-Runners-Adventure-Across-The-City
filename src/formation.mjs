import {Motion,Rescue} from './profiles.mjs'
import {support,axis,rotor} from './crossings.mjs'
import {effectEvent} from './hazards.mjs'
// Resolve each shoulder on the simulation tick. Drawing reads the same
// saved offset, so followers collide where the player sees them.
export function formation(s,r,a,p,index,view){
 const branch=r.sky?(Math.sign(p.x)||1):p.branch||0
 if(p.missedRide||p.ride&&a.detour===p.ride){
  let floor=support(s,r,p.x,p.z,p.y-.08)
  if(r.sky&&!floor){
   let best=Motion.recovery
   // Each late rider can reach toward a side grate. Recompute a reachable
   // point on the same deck for simulation and draw. Never land on the road.
   for(const v of r.city.surfaces){
    if(!['balcony','escape'].includes(v.kind)||Math.abs(v.z-p.z)>v.d/2+.02)continue
    const cx=axis(v,p.z),x=Math.min(cx+v.w/2-.22,Math.max(cx-v.w/2+.22,p.x))
    if(Math.abs(x-p.x)<best&&p.y>=v.y&&p.y-v.y<=Motion.reach){
     best=Math.abs(x-p.x);floor=v
     if(!view&&a.detour!==p.ride)a.recoveryX=x
    }
   }
  }
  if(floor&&!floor.ride&&p.y-floor.y<=Motion.reach){
   if(!view&&a.detour!==p.ride){
    a.detour=p.ride;a.detourTick=s.tick;s.stats.catches++
    effectEvent(s,'recover',p,.18,'rush')
   }
   if(a.detour===p.ride){
    const u=Math.max(0,Math.min(1,(s.tick-a.detourTick)/Rescue.detourTicks))
    if(r.sky&&a.recoveryX!=null)p.x+=(a.recoveryX-p.x)*u*u*(3-2*u)
    p.ride=null;p.missedRide=false;p.surface=floor.kind
    p.y+=(floor.y-p.y)*u+.42*Math.sin(Math.PI*u);p.h=Math.max(0,p.y-floor.y)
   }
  }
 }
 // A follower's sampled path already fits. Fold the shoulder offsets
 // before the shutter so a tight turn cannot send the crew through a jamb.
 if(r.closure&&Math.abs(p.z-r.closure.z)<2.25){
  if(!view)a.spacing=0
  return
 }
 if(!view&&branch&&!p.ride&&!p.rope&&!p.wall&&p.h<.15&&p.vz>2&&!a.move&&p.z-r.base<30){
  // A follower can shorten a climb independently when a step is ahead.
  // Probe the new top on the same branch before committing to a hop.
  const ahead=support(s,r,p.x,p.z+1.45,p.y+1.65)
  if((ahead?.kind==='passage'||r.sky&&ahead&&!ahead.ride&&ahead.kind!=='shaft')&&ahead.y-p.y>.52&&s.tick>=(a.nextHop??0)){
   a.nextHop=s.tick+32
   a.move={kind:'step',start:s.tick,until:s.tick+28}
   s.stats.evades++
  }
 }
 if(!view){
  if(a.move?.kind==='step'&&s.tick>=a.move.until)a.move=null
  if(!p.ride&&!p.missedRide&&p.surface!=='road'&&(!r.sky||!a.detour||s.tick-a.detourTick>=Rescue.detourTicks)){a.detour=null;a.recoveryX=null}
  a.route=r.flowBlock?.id+'-'+branch
  const local=p.z-r.base,sign=index%2?1:-1
  let desired=0
  if(!p.ride&&!p.wall&&!p.rope&&!p.grab&&!p.upper&&!a.move&&p.h<.42){
   if(r.sky){
    const foot=support(s,r,p.x,p.z,p.y+.14,.02)
    if(foot&&!foot.ride&&Math.abs(foot.y-p.y)<.21){
     const mid=axis(foot,p.z),width=Math.max(0,foot.w*.5-.46)
     const fold=foot.w<Motion.fold||foot.kind==='escape'||foot.kind==='perch'
     const x=Math.max(mid-width,Math.min(mid+width,p.x+sign*(fold?Motion.single:Motion.spread)))
     const next=support(s,r,x,p.z,p.y+.2)
     if(next?.key===foot.key)desired=Math.max(-.7,Math.min(.7,x-p.x))
    }
   }else if(!branch&&Math.abs(p.x)<2.22&&local>1&&local<26.6){
    desired=sign*Math.min(.82,(local-1)*.33,(26.6-local)*.36)
   }else if(branch){
    const foot=support(s,r,p.x,p.z,p.y+.15)
    if(foot&&!foot.ride&&foot.kind!=='bridge'){
     const dx=axis(foot,p.z)-p.x,margin=Math.max(0,foot.w/2-.53)
     const target=Math.max(-.96,Math.min(.96,dx*.4+sign*Math.min(.71,margin*.55)))
     const q=support(s,r,p.x+target,p.z,p.y+.19)
     if(q?.key===foot.key)desired=target
     if(Math.abs(dx)>margin)desired=Math.sign(dx)*Math.min(.8,Math.abs(dx))
    }
   }
  }
  // Fold in for lateral cuts so an inside shoulder does not cut across the leader.
  if(Math.abs(Math.sin(p.angle||0))>.3||Math.abs(s.vx)>2.5)desired=0
  const prior=a.spacing||0
  a.spacing=prior+Math.max(-.09,Math.min(.09,desired-prior))
 }
 const offset=a.spacing||0
 if(p.ride||p.wall||p.grab||p.rope||p.upper||!offset)return
 if(Math.hypot(s.x-p.x-offset,s.z-p.z)<1.04)return
 if(branch){
  const next=support(s,r,p.x+offset,p.z,p.y+.21)
  if(!next||next.ride||Math.abs(next.y-p.y)>.47)return
  if(r.sky&&(Math.abs(axis(next,p.z)-p.x-offset)>next.w*.5-.17||
   (r.faces||[r.core]).some(c=>c?.kind==='shaft'&&Math.abs(p.z-c.z)<=c.d*.5&&Math.abs(p.x+offset-axis(c,p.z))<c.w*.5+.23)))return
  if(rotor(s,r,{x:p.x+offset,y:p.y,z:p.z}))return
 }else if(Math.abs(p.x+offset)>2.92||p.z-r.base>28.5)return
 p.x+=offset
}
