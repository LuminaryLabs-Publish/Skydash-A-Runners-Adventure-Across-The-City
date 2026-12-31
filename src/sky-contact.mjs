import {Motion} from './profiles.mjs'
// A side normal points *toward* the wall, irrespective of which side of the
// avenue the wall occupies. A forward collision only spends forward motion.
import {axis} from './lanes.mjs'
export function faceContact(s,r,prior,dx,emit,award){
 const flight=r.sky.flight
 const block=r.faces?r.faces.find(v=>Math.abs(s.z-v.z)<=v.d/2+1e-7):r.core
 if(!block)return false
 const front=block.z-block.d/2,back=block.z+block.d/2
 const high=block.y-s.y,edge=block.w*.5
 if(s.z<front-1e-7||s.z>back+1e-7||high<.14||s.grip)return false
 const offset=s.x-axis(block,s.z),side=offset<0?-1:1
 const join=flight&&r.faces&&prior.z>=r.faces[0].z-r.faces[0].d/2&&prior.z<=r.faces[1].z+r.faces[1].d/2
 const step=block.kind!=='shaft'&&high<1.53&&s.vy>-11&&!s.rope
 if(Math.abs(offset)<edge+.085&&(prior.z<front||prior.z>back)&&!join&&!step){
  s.z=prior.z<front?front-.009:back+.009
  if(s.rope)s.rope=null
  s.vz=0
  return false
 }
 const continuing=flight&&s.wall===-side&&s.surface==='facade'
 if(Math.abs(offset)>edge+(continuing?.51:flight?.42:.36)||step)return false
 const margin=flight?.245:.086
 const contact=axis(block,s.z)+side*(edge+margin)
 if(Math.abs(offset)<edge+margin){
  s.x=contact;s.vx=side*Math.max(0,s.vx*side)
 }
 if(s.rope||s.dash||s.kick||s.vz<2.2||s.h<.06&&s.vy<=1)return false
 const normal=-side
 if(dx!==normal&&!(s.wall===normal&&dx===0))return false
 if(s.wall!==normal){
  s.stats.wallRuns++;s.hang=0;s.wall=normal;s.facade=true
  emit(s,'wall');award(s,'tower-face'+r.i,22)
 }
 if(flight){
  // Project only the normal component onto the contacted face. Steering
  // away releases in flow.release before this tick, including at the join.
  if(continuing&&s.contactKey!==block.key){
   s.stats.transfers=(s.stats.transfers||0)+1
   s.flow=Math.max(s.flow,32);emit(s,'wall');award(s,'bend'+r.i,28)
  }
  const slip=contact-s.x
  s.x+=Math.max(-.076,Math.min(.076,slip))
  s.vx=block.slope*s.vz
 }
 if(++s.hang>(flight?148:81)){
  s.wall=0;s.kick=10;s.vx=side*2.3;return false
 }
 s.vz+=Math.max(0,Math.min(flight?.56:.166,(flight?Motion.wallSpeed:10.8)-s.vz))
 s.vy=flight?Math.min(4,Math.max(dx===normal?1.09:-.36,s.vy-.35)):Math.min(4,Math.max(dx===normal?1.6:-.68,s.vy-.3))
 s.y+=s.vy/60
 s.h=Math.max(.19,s.y-r.y)
 s.surface='facade';s.contactKey=block.key;s.ride=null;s.fall=0
 return true
}
