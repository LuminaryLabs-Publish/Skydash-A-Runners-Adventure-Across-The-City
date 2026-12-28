import {support} from './lanes.mjs'
import {createThirdPersonCameraDescriptor,constrainCameraDescriptor} from './engine-runtime.mjs'
import {center,tangent,smooth} from './bezier.mjs'

// The critically damped response is integrated analytically at the simulation
// boundary. There is no second clock or frame-dependent camera accumulator.
function spring(a,key,target,w){
 const v='v'+key,d=a[key]-target,q=(a[v]||0)+w*d,e=Math.exp(-w/60)
 a[key]=target+(d+q/60)*e
 a[v]=(a[v]-w*q/60||0)*e
}
export function snapshot(s){
 const p=s.prior??={}
 p.x=s.x;p.y=s.y;p.z=s.z;p.h=s.h;p.time=s.time
}
export function lens(s){
 const a=s.lens??={speed:0,hold:0,target:52,fov:52,people:0,reward:0,
  crowd:0,vcrowd:0,follow:0,height:s.y-s.h,roll:0,pace:0,vfollow:0,vheight:0,vroll:0,vpace:0,vfov:0}
 const prev=a.before??={}
 for(const k of ['follow','height','roll','pace','fov','crowd'])prev[k]=a[k]
 const speed=Math.hypot(s.vz,s.vx)
 a.speed=Math.max(0,Math.min(45,a.speed+(speed>7.8?1:speed<6?-2:0)))
 if(s.chain.length>a.people)a.reward=40
 a.people=s.chain.length
 if(a.reward)a.reward--
 const reward=Math.min(5,s.combo*.82+(a.reward?2.5:0))
 const goal=s.dash||s.flow?70:speed>=6&&a.speed>=36?65+reward:speed>2?58:52
 if(goal>=a.target){a.hold=60;a.target=goal}
 else if(a.hold)a.hold--
 else{a.target=goal;a.vfov=Math.min(0,a.vfov)}
 spring(a,'fov',a.target,a.fov<a.target?6.2:4.8)
 const x=Math.abs(s.x),weight=.28+.72*smooth((x-1.4)/10)
 spring(a,'follow',s.x*weight,12)
 spring(a,'height',s.y-Math.min(3.5,s.h)*.93,7.6)
 spring(a,'roll',s.wall*.027,8)
 spring(a,'pace',a.speed/45,4.6)
 spring(a,'crowd',smooth((s.chain.length-2)/8),4.85)
 return a
}
const mix=(a,b,t)=>a+(b-a)*t
export function animated(s){
 if(!s.prior||s.restart||s.ended)return s
 const f=Math.max(0,Math.min(1,(s.sub||0)+s.fraction*(s.rate||1))),p=s.prior
 if(Math.abs(p.z-s.z)>2)return s
 const q=Object.create(s)
 for(const k of ['x','y','z','h','time'])q[k]=mix(p[k],s[k],f)
 return q
}
export function chaseCamera(cam,s,d,reduce){
 const a=s.lens,read=(k,f)=>a?mix(a.before[k],a[k],Math.max(0,s.fraction)):f
 const x=read('follow',s.x),y=read('height',s.y-s.h),pace=read('pace',0)
 const lead=12+pace*9,z=s.z,cx=center(s,z)
 const slope=.45*tangent(s,z)+.55*(center(s,z+lead)-cx)/lead
 const crew=reduce?0:read('crowd',0)
 const back=(11.75+(reduce?0:pace*1.15)+crew*.38)*d, rise=(6.9+1.45*crew)*d,look=back*.46
 const yaw=Math.PI-Math.atan(slope)
 const c=createThirdPersonCameraDescriptor({pitch:0,yaw},
   {subject:{x:cx+x+slope*look,y,z:-z-look},motionActorId:'runner',distance:(back+look)*Math.hypot(1,slope)},
   {height:rise,lookHeight:0,characterId:'runner'})
 // The aim and eye share the same bend. Keep the runner in the inner frame
 // through abrupt lateral takeoffs without making small strafes steer the lens.
 const guard=Math.max(1.25,Math.min(4.4,cam.aspect*4))
 const correction=Math.sign(s.x-x)*Math.max(0,Math.abs(s.x-x)-guard)
 const eyeZ=-c.position.z,sector=Math.floor(eyeZ/680)
 const tile=s.regions?.get(sector)?.[Math.floor(eyeZ/34)%20]
 const below=tile&&support(s,tile,c.position.x+correction-center(s,eyeZ),eyeZ,Infinity,.25,s.time)
 const eye=below?constrainCameraDescriptor({descriptor:c,terrainSample:{height:below.y},clearance:.72}):c
 cam.position.set(eye.position.x+correction,eye.position.y,eye.position.z)
 cam.lookAt(c.lookAt.x+correction,c.lookAt.y,c.lookAt.z)
 if(!reduce)cam.rotateZ(read('roll',0))
 const angle=reduce?54:read('fov',52)
 if(cam.fov!==angle){cam.fov=angle;cam.updateProjectionMatrix()}
}
