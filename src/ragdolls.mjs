import {smooth} from './bezier.mjs'
import {articulationTree,normalizeConstraintDescriptor,jointLimit} from './engine-runtime.mjs'

// Render-only falls. The outcome and retirement tick belong to the run.
// Use the actual limb pivots with bounded angular velocities at each hinge.
const bones=['body','Head','ArmL','ArmR','ElbowL','ElbowR','LegL','LegR','KneeL','KneeR']
const links=bones.slice(1).map((name,j)=>{
 const parent=j===3||j===4?'Arm'+name.at(-1):j>=7?'Leg'+name.at(-1):'body'
 const [minimum,maximum]=j===0?[-.55,.47]:j===3||j===4?[-2.1,.05]:j>=7?[-.04,2.24]:[-1.62,1.57]
 const constraint=normalizeConstraintDescriptor({id:name,bodyA:parent,bodyB:name,type:'limit',parameters:{minimum,maximum}})
 return {name,parent,minimum,maximum,constraint}
})
export const rig=articulationTree({id:'sky-fall',bodies:bones.map(id=>({id,position:[0,0,0],mass:id==='body'?5:1,principal:[1,1,1]})),
 joints:links.map(({name,parent})=>({id:name,type:'hinge',parentBodyId:parent,childBodyId:name,axis:[1,0,0]}))})
export function newBody(){
 return {a:new Float32Array(9),v:new Float32Array(9),age:0,drop:0,vy:0,roll:0,spin:0}
}
export function impact(body,event){
 body.event=event;body.drop=body.age=body.roll=0;body.vy=1.68
 body.spin=(event.key%2?-1:1)*(2.4+event.key%4*.45)
 // Begin with the braced, bent-elbow pose used by a slipping runner.
 // Mirroring by identity keeps simultaneous falls distinguishable.
 const side=Math.sign(body.spin)
 body.a.set([-.13,-.58-.45*side,-.58+.45*side,-.61,-.61,-.29-.45*side,-.29+.45*side,.49+.28*side,.49-.28*side])
 for(let i=0;i<9;i++)body.v[i]=Math.sin((event.key+1)*3.25+i*5.4)*8
}
export function advanceFall(body,age){
 const h=1/60
 while(body.age<Math.min(86,age)){
  body.age++;body.vy-=18.6*h;body.drop+=body.vy*h
  body.roll+=body.spin*h;body.spin*=.994
  for(let i=0;i<9;i++){
   const {minimum,maximum,constraint}=links[i]
   const angle=body.a[i],force=-6*Math.sin(angle+body.roll)-.75*body.v[i]
   const v=body.v[i]+h*force,x=angle+h*v
   if(x<minimum||x>maximum){
    body.a[i]=Math.min(maximum,Math.max(minimum,x))
    const result=jointLimit(constraint,{position:body.a[i],velocityA:0,velocityB:v,inverseA:0,inverseB:1,step:h})
    body.v[i]=result.velocityB-.21*v
   }else{body.v[i]=v;body.a[i]=x}
  }
 }
 return body
}
// Restart is already counted down in the fixed-step rules. The fatal burst
// reaches maximum width at ~8.6 ticks. Clear its core at tick 9, and keep a
// solid, recoverable runner whenever the burst is disabled.
export function crashPose(hero,restart,fall,burst){
 const ticks=59-restart,t=ticks/60,rig=hero.rig,a=hero.pivots
 const recoil=Math.sin(Math.PI*Math.min(1,ticks/12))
 const tumble=smooth(ticks/13)
 const recover=!fall&&!burst?smooth((ticks-31)/25):0
 const splay=(1-recover)*(.4+.6*smooth(ticks/4))
 if(burst){
  const keep=1-smooth((ticks-2)/7)
  rig.scale.multiplyScalar(Math.max(.001,keep))
  rig.position.y+=(1-keep)*1.04
  if(ticks>=4)hero.foot.visible=hero.oval.visible=false
  if(!keep)rig.visible=false
 }
 rig.rotation.z=(fall?t*3.9:.98*tumble)*(1-recover)
 rig.rotation.x-=fall?t*3.13:(.52*recoil+1.04*tumble)*(1-recover)
 rig.position.y+=.094*recoil-(fall?t*t*10:0)
 a.Head.rotation.x+=recoil*.42-recover*(1-recover)*.51
 for(const d of ['L','R']){
  const f=d==='L'?-1:1,arm=a['Arm'+d]
  arm.rotation.x+=(-.45-f*.55-arm.rotation.x)*splay
  arm.rotation.z+=(f*(1.41+recoil*.76)-arm.rotation.z)*splay
  a['Leg'+d].rotation.x+=f*(.46+.31*recoil)*splay
  a['Knee'+d].rotation.x+=(.58+.31*f)*splay
 }
}
export function fallingCrew(play,borrow,stash){
 const bodies=Array.from({length:4},newBody)
 return (s,time,reduce,tier)=>{
  let visible=0
  for(let j=0;j<bodies.length;j++){
   const b=bodies[j],e=s?.falls[j]
   if(!e||reduce||j>=(tier===0?2:4)||Math.abs(e.z-s.z)>24){
    if(b.actor)stash(b.actor,'crew')
    b.actor=b.event=null;continue
   }
   if(e!==b.event){
    if(b.actor)stash(b.actor,'crew')
    impact(b,e);b.actor=borrow(play,e.skin,'crew')
   }
   advanceFall(b,s.tick-e.at)
   const o=b.actor,pose=o.spot.userData.actor.pivots
   o.pose(e,time,false);o.oval.visible=false
   // Start broad, clear the flash and let the limbs fold into the tumble.
   // Root and joint offsets are reconstructed from age, not the last draw.
   const release=smooth(b.age/11),side=Math.sign(b.spin),lift=1-release
   o.rig.position.y+=b.drop+.15*Math.sin(release*Math.PI)
   o.rig.position.z=-b.age*(e.vz||0)*.005
   o.rig.position.x+=side*.43*release
   o.rig.rotation.set(b.roll*(.35+.65*release),Math.PI+.3*b.roll,.55*b.roll)
   for(let i=0;i<links.length;i++)pose[links[i].name].rotation.x=b.a[i]
   pose.ArmL.rotation.z=-.4-1.52*lift+.29*Math.sin(b.roll)
   pose.ArmR.rotation.z=.4+1.52*lift+.29*Math.sin(b.roll)
   pose.LegL.rotation.z=-.15-.14*release
   pose.LegR.rotation.z=.15+.14*release
   visible++
  }
  return visible
 }
}
