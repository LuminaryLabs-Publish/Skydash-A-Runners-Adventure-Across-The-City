import {createThirdPersonCameraDescriptor} from './engine-runtime.mjs'
import {offset} from './routes.mjs'

// Hysteresis lives on the fixed run clock, including during slow motion.
export function lens(s){
 const a=s.lens??={speed:0,hold:0,target:52,fov:52,people:0,reward:0}
 const speed=Math.hypot(s.vz,s.vx)
 a.speed=Math.max(0,Math.min(45,a.speed+(speed>7.8?1:speed<6?-2:0)))
 if(s.chain.length>a.people)a.reward=40
 a.people=s.chain.length
 if(a.reward)a.reward--
 const reward=Math.min(5,s.combo*.82+(a.reward?2.5:0))
 const goal=s.dash||s.flow?75:a.speed>=36?65+reward:speed>2?58:52
 if(goal>=a.target){a.hold=60;a.target=goal}
 else if(a.hold)a.hold--
 else a.target=goal
 a.fov+=(a.target-a.fov)*(a.fov<a.target?.069:.042)
 return a
}
// The Kit's public descriptor is evaluated in route space. Keep vertical
// smoothing separate from the lens to avoid feedback at direction changes.
export function chaseCamera(cam,s,x,y,d,look,reduce){
 const c=createThirdPersonCameraDescriptor({pitch:0,yaw:Math.PI},
  {subject:{x,y,z:-s.z-look},motionActorId:'runner',distance:10.62*d+look},
  {height:8.37*d,lookHeight:0,characterId:'runner'})
 const bend=offset(s,s.z)
 cam.position.set(c.position.x+bend,c.position.y,c.position.z)
 cam.lookAt(c.lookAt.x*.87+offset(s,s.z+look),c.lookAt.y,c.lookAt.z)
 const angle=reduce?54:s.lens?.fov??52
 if(cam.fov!==angle){cam.fov=angle;cam.updateProjectionMatrix()}
}
