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
 body.a.fill(0)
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
   o.rig.position.y+=b.drop;o.rig.position.z=-b.age*e.vz*.005
   o.rig.rotation.set(b.roll,Math.PI+.3*b.roll,.55*b.roll)
   for(let i=0;i<links.length;i++)pose[links[i].name].rotation.x=b.a[i]
   visible++
  }
  return visible
 }
}
