import {Lens} from './profiles.mjs'
import {aerial} from './skyline.mjs'
import {support} from './crossings.mjs'
import {createThirdPersonCameraDescriptor,constrainCameraDescriptor} from './engine-runtime.mjs'
import {center,tangent,smooth,downtown,laneX} from './bezier.mjs'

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
 const a=s.lens??={speed:0,hold:0,target:Lens.rest,fov:Lens.rest,people:0,reward:0,
  crowd:0,vcrowd:0,follow:0,height:s.y-s.h,roll:0,pace:0,vfollow:0,vheight:0,vroll:0,vpace:0,vfov:0}
 const flow=!!s.circuit||downtown(s),vertical=aerial(s)
 if(flow&&a.heading==null){a.heading=tangent(s,s.z);a.vheading=0;a.look=0;a.vlook=0}
 const prev=a.before??={}
 for(const k of ['follow','height','roll','pace','fov','crowd'])prev[k]=a[k]
 if(flow){
  prev.heading=a.heading;prev.look=a.look
  if(s.circuit||s.town.skyline>=52){
   // Ease the eye toward open air when banking alongside a tower. The
   // target stays on the runner. No corrections are written to movement.
   a.shoulder??=0;a.vshoulder??=0;prev.shoulder=a.shoulder
   const target=s.wall&&s.surface==='facade'?-s.wall*Lens.shoulder:0
   spring(a,'shoulder',target,target?9.8:6.1)
  }
  const side=Math.sign(s.x),w=smooth((Math.abs(s.x)-6.5)/5.9)
  const d=11+Math.min(7,Math.max(0,s.vz)*.6)
  const bend=(center(s,s.z+d)-center(s,s.z))/d
  const branch=(laneX(s,side,s.z+d)-laneX(s,side,s.z))/d
  const goal=.52*(bend+branch*w)+.48*((1-w)*tangent(s,s.z)+w*tangent(s,s.z,side))
  spring(a,'heading',Math.min(.45,Math.max(-.45,goal)),8.7)
  const lead=s.vx*(vertical?.139:.18)+Math.min(1,Math.max(0,s.vz)/9)*(bend-a.heading)*2.8
  spring(a,'look',Math.max(-Lens.anticipation,Math.min(Lens.anticipation,lead)),vertical?Lens.settle:7.6)
 }
 const speed=Math.hypot(s.vz,s.vx)
 a.speed=Math.max(0,Math.min(45,a.speed+(speed>7.8?1:speed<6?-2:0)))
 if(s.chain.length>a.people)a.reward=40
 a.people=s.chain.length
 if(a.reward)a.reward--
 const reward=Math.min(5,s.combo*.82+(a.reward?2.5:0))
 const goal=s.dash||s.flow?Lens.burst:speed>=6&&a.speed>=36?Lens.run+reward:speed>2?Lens.jog:Lens.rest
 if(goal>=a.target){a.hold=Lens.hold;a.target=goal}
 else if(a.hold)a.hold--
 else{a.target=goal;a.vfov=Math.min(0,a.vfov)}
 spring(a,'fov',a.target,a.fov<a.target?Lens.expand:Lens.contract)
 const x=Math.abs(s.x),weight=.28+.72*smooth((x-1.4)/10)
 spring(a,'follow',flow?s.x:s.x*weight,flow?Lens.follow:12)
 // Keep the take-off height while clearing a void, then ease toward
 // the actual landing. Missing support is never a camera-height target.
 if(vertical){
  if(a.level==null||s.h<.01||s.grab)a.level=s.y
  const rise=Math.max(-2.6,Math.min(3.8,s.y-a.level))
  const desired=s.y-rise*(rise<0?.26:.61)
  spring(a,'height',Math.max(-5.4,desired),7.6)
 }else spring(a,'height',flow?s.y-Math.min(2.65,s.h)*.69:s.y-Math.min(3.5,s.h)*.93,7.6)
 spring(a,'roll',s.wall*Lens.bank,8)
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
 const a=s.lens,read=(k,f)=>a?mix(a.before[k],a[k],Math.max(0,Math.min(1,s.fraction))):f
 const x=read('follow',s.x),y=read('height',s.y-s.h),pace=read('pace',0)
 const lead=12+pace*9,z=s.z,cx=center(s,z)
 const flow=(s.circuit||downtown(s))&&a?.before?.heading!=null
 const anticipation=flow&&!reduce?read('look',0):0
 const slope=flow?read('heading',0):.45*tangent(s,z)+.55*(center(s,z+lead)-cx)/lead
 const crew=reduce?0:read('crowd',0)
 const roofRun=flow&&(s.circuit||s.town.skyline>=52)
 const shoulder=roofRun&&!reduce&&a.before.shoulder!=null?read('shoulder',0):0
 const wall=roofRun&&!reduce?Math.min(1,Math.abs(read('roll',0))/Lens.bank):0
 const back=(11.75-(roofRun?1.13+wall*.48:0)+(reduce?0:pace*1.15)+crew*.38)*d, rise=(6.9+(roofRun?.56+wall*.41:0)+(aerial(s)?.84:0)+1.45*crew)*d,look=back*.46
 const yaw=Math.PI-Math.atan(slope)
 const c=createThirdPersonCameraDescriptor({pitch:0,yaw},
   {subject:{x:cx+x+slope*look,y,z:-z-look},motionActorId:'runner',distance:(back+look)*Math.hypot(1,slope)},
   {height:rise,lookHeight:0,characterId:'runner'})
 // The aim and eye share the same bend. Keep the runner in the inner frame
 // through abrupt lateral takeoffs without making small strafes steer the lens.
 const guard=roofRun?Math.max(.84,Math.min(2.45,cam.aspect*2.85)):Math.max(1.25,Math.min(4.4,cam.aspect*4))
 const correction=Math.sign(s.x-x)*Math.max(0,Math.abs(s.x-x)-guard)
 const eyeZ=-c.position.z,sector=Math.floor(eyeZ/680)
 const tile=s.regions?.get(sector)?.[Math.floor(eyeZ/34)%20]
 const below=tile&&support(s,tile,c.position.x+correction+shoulder-center(s,eyeZ),eyeZ,Infinity,.25,s.time)
 const eye=below&&!(tile.sky&&below.sky)?constrainCameraDescriptor({descriptor:c,terrainSample:{height:below.y},clearance:.72}):c
 cam.position.set(eye.position.x+correction+shoulder,eye.position.y,eye.position.z)
 cam.lookAt(c.lookAt.x+correction+anticipation-shoulder*.40,c.lookAt.y,c.lookAt.z)
 if(!reduce)cam.rotateZ(read('roll',0))
 const angle=reduce?Lens.reduced:read('fov',Lens.rest)
 if(cam.fov!==angle){cam.fov=angle;cam.updateProjectionMatrix()}
}
