import {boxStreams} from './box-stream.mjs'
import {architecture} from './architectural-light.mjs'
import * as T from 'three'
import profiles from './runner-parts.json' with {type:'json'}
import {smooth} from './bezier.mjs'

// Rigid pieces retain their original node pivots. The hero always uses the full GLB.
const parts=Object.fromEntries(Object.entries(profiles).map(([name,model])=>[name,
 Object.entries(model).map(([key,primitives])=>[key,primitives.map(([rgb,x,y,z,w,h,d,qx=0,qy=0,qz=0,qw=1])=>({
  paint:new T.Color('#'+rgb),matrix:new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion(qx,qy,qz,qw),new T.Vector3(w,h,d)),
  size:Math.max(w,h,d)
 }))])
]))
// Keep the history samples (including support and contact) authoritative.
// On open stretches, alternate shoulders. Ease back in before narrow edges,
// sidesteps, platform boarding, ledge catches and the end of each roof.
export function crewLane(p,rank,width,airWidth=width){
 if(p.wall||p.ride||p.rope||p.grab||p.upper||p.evade==='dodge'||p.evade==='grab')return 0
 const center=1-smooth((Math.abs(p.x)-1.52)/1.12)
 const u=p.z%34,stretch=smooth(u/2.25)*(1-smooth((u-26)/3))
 const lateral=p.handoff?1:1-smooth((Math.abs(Math.sin(p.angle??0))-.1)/.74)
 // Catch-up after a lost teammate moves continuously through the old lane.
 const shoulder=-Math.cos(Math.PI*rank)
 // Feet return to their recorded track on narrow landings. Mid-flight the
 // trailing silhouettes fan out, including over a gap between two roofs.
 const air=smooth(((p.h||0)-.07)/1.07)
 const spread=width*stretch*(1-air)+airWidth*air
 return shoulder*spread*center*lateral*(1-(p.rejoining||0))
}

// Keep the leader's existing collar and tail legible against dark and warm
// districts. A shared unlit textile uses the original meshes and draw count.
let silk
export function leaderSilk(){
 return silk??=new T.MeshBasicMaterial({name:'Rescue lime',color:0xd6ff43,toneMapped:false})
}

// A trailing jumper on the same shoulder can project directly onto the
// runner two places ahead. Open that pair only as their apparent heights
// converge in the chase view. The effect vanishes on touchdown and when
// crossing a restricted surface. Read at most one neighbor per runner.
export function crewRelief(line,j,rank,motion){
 const p=line[j],width=motion?.crewWidth??.79,air=motion?.airWidth??1.26
 const lane=crewLane(p,rank,width,air)
 if(!lane||j<2||!(p.h>.08))return lane
 const front=line[j-2]
 const lateral=1-smooth((Math.abs(front.x-p.x)-.27)/.96)
 const depth=front.z-p.z
 const height=(p.y-front.y)-.48*depth
 const proximity=1-smooth((Math.abs(height)-.31)/1.58)
 const airborne=smooth((p.h-.08)/1.46)
 const room=1-smooth((Math.abs(p.x)-.84)/.73)
 const amount=airborne*proximity*lateral*room*smooth(depth/1.5)
 return lane*(1+(motion?.flightSpread??.41)*amount)
}

// Apply secondary movement after the base rig has been posed. Use the
// existing simulation pose and identity phase, including on a repeated draw.
export function refinePose(a,rig,role,p,phase,swing,scarf,motion){
 const hero=role==='hero',crew=role==='crew'
 const airborne=p.h>.01&&!p.rope&&!p.wall&&!p.duck&&!p.grab&&!p.vault
 const free=airborne&&!p.evade&&!p.panic&&!p.rejoining
 const lift=free?smooth(p.h/1.36)*swing:0
 if(scarf){
  // One continuous change of drag from takeoff to landing.
  scarf.rotation.y+=lift*(motion?.scarfLift??.34)
  scarf.rotation.x+=lift*.09*Math.sin(phase*1.5)
 }
 if(lift){
  const descent=smooth((2-(p.vy||0))/10)
  const angle=hero?1:Math.sin(phase*.29+(p.key??0))
  const sweep=lift*angle*(motion?.flightSweep??.28)
  a.body.rotation.y+=sweep*.67
  a.Head.rotation.y-=sweep*.51
  a.ArmL.rotation.x+=sweep
  a.ArmR.rotation.x-=sweep
  // The leader reaches farther at the apex. The leading foot unfolds
  // ahead of contact while the trailing foot stays tucked for balance.
  const open=hero?.23:.07
  a.ArmL.rotation.z-=open*lift
  a.ArmR.rotation.z+=open*lift
  const reach=lift*descent*(motion?.footReach??.57)
  a.KneeL.rotation.x-=reach
  a.LegL.rotation.x+=reach*.59
  a.KneeR.rotation.x=Math.min(2.24,a.KneeR.rotation.x+reach*.18)
  a.LegR.rotation.z+=sweep*.28
 }
 if(crew&&p.rejoining){
  const recover=Math.sin(Math.PI*p.rejoining)*swing
  rig.rotation.x+=recover*.19
  a.Head.rotation.x-=recover*.22
  a.ArmL.rotation.z-=recover*.29
  a.ArmR.rotation.z+=recover*.29
 }
 if(crew&&p.stumble){
  const catchStep=Math.sin(Math.PI*Math.min(1,p.stumble/12))*swing
  a.body.rotation.y+=catchStep*.23
  a.Head.rotation.x-=catchStep*.26
  a.ElbowR.rotation.x-=catchStep*.71
 }
}

// Derive phase from the recorded distance, never from render cadence. Stable
// identities preserve the gait when a runner changes rank or shares a skin.
export function crewPhase(step,key,cadence){
 const seed=((key*17+3)%47)*(Math.PI*2/47)
 return step+seed+cadence*Math.sin(step*.41+seed)
}

// The eleven landing ticks contain a short load and a smaller extension.
// Shelter arrivals use their existing staggered 38-tick admission window.
export function landingLoad(ticks){
 const p=Math.max(0,Math.min(1,ticks/11))
 return smooth((p-.19)/.54)*(1-.62*smooth((p-.73)/.27))
}
export function welcomeHop(age){
 if(age<=8||age>=30)return 0
 const x=(age-19)/11
 return 1-x*x
}

// All distances are vertical NDC units. Test the leader's actual projected
// torso against the follower's spine, independent of screen shape and zoom.
export function crewCoverage(cam,focus,spine,radius){
 if(spine.z>=focus.z||spine.z< -1||spine.z>1)return 0
 const dx=(spine.x-focus.x)*cam.aspect
 const dy=spine.y-focus.y
 return 1-smooth((Math.hypot(dx,dy)/radius-.41)/.45)
}
// Lateral relief only on a wide, flat corridor. Use the authoritative track
// for takeoff, narrow crossings, interrupted runs and all rig attachments.
export function passingRoom(line,j,rank,motion){
 const p=line[j],dx=crewRelief(line,j,rank,motion)
 if(!dx||p.panic||p.grab||p.ride||p.rope||p.wall||p.stumble||p.vault||p.duck)return dx
 const u=p.z%34
 const room=smooth((u-2)/4)*(1-smooth((u-16)/2))*(1-smooth((Math.abs(p.x)-.8)/.78))
 const pressure=smooth((line.length-2)/5)*(1-smooth(rank/7))*(1-smooth((p.h||0)/.34))
 return dx*(1+room*pressure*(motion?.laneRelief??.24))
}
export function makeBatches(scene,finish,mark,surfaces){
 const cube=new T.BoxGeometry(),hull=[]
 const v=new T.Vector3(),mat=new T.Matrix4(),vp=new T.Matrix4(),frustum=new T.Frustum(),ball=new T.Sphere(),bounds=new T.Box3()
 for(let i=0;i<cube.attributes.position.count;i++)hull.push(...v.fromBufferAttribute(cube.attributes.position,i).normalize().toArray())
 cube.setAttribute('hullNormal',new T.Float32BufferAttribute(hull,3))
 const layers=[],roster=new Set()
 function layer(kind,capacity,ink=false){
  const surface=finish.material(kind,0xffffff)
  const solid=new T.InstancedMesh(cube,surface,capacity)
  solid.castShadow=ink;solid.receiveShadow=true;solid.frustumCulled=false
  solid.instanceMatrix.setUsage(T.DynamicDrawUsage)
  solid.setColorAt(0,new T.Color());solid.instanceColor.setUsage(T.DynamicDrawUsage)
  solid.count=0;scene.add(solid)
  let line
  if(ink){
   line=new T.InstancedMesh(cube,finish.inks.runner,capacity)
   line.frustumCulled=false;line.renderOrder=4;line.instanceMatrix=solid.instanceMatrix
   line.userData.ink=true;line.count=0;scene.add(line)
   solid.onBeforeRender=()=>roster.forEach(mark)
  }
  const layer={solid,line,capacity,surface}
  layers.push(layer);return layer
 }
 const uniforms=layer('weave',4096,true),faces=layer('enamel',1792,true),support=layer('enamel',4096),skyline=layer('enamel',768),dust=layer('enamel',96)
 // Restrict the fade to the small disk over the leader. The depth-only pass
 // shares the instance stream, so visible panels blend once, even on a crowd.
 // Both passes follow opaque geometry. No extra draws for an unobstructed view.
 const veil=layer('weave',1560),fade=new T.InstancedBufferAttribute(new Float32Array(1560),1)
 veil.solid.geometry=cube.clone()
 veil.solid.geometry.setAttribute('obstruction',fade)
 const mask=new T.Vector3()
 const skin=veil.surface.clone(),coat=veil.surface.onBeforeCompile
 skin.transparent=true;skin.depthWrite=false;skin.depthFunc=T.EqualDepth;veil.solid.renderOrder=3
 skin.customProgramCacheKey=()=> 'skydash-crew-clearance-45'
 skin.onBeforeCompile=shader=>{
  coat(shader)
  shader.uniforms.runnerDisk={value:mask}
  shader.vertexShader='attribute float obstruction; varying float coverage;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n coverage=obstruction;')
  shader.fragmentShader='uniform vec3 runnerDisk; varying float coverage;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float r=length(gl_FragCoord.xy-runnerDisk.xy)/max(1.,runnerDisk.z);
   diffuseColor.a*=1.-.965*coverage*(1.-smoothstep(.67,1.,r));
   #include <opaque_fragment>`)
 }
 veil.override=skin
 const front=new T.InstancedMesh(veil.solid.geometry,new T.MeshBasicMaterial({
  transparent:true,colorWrite:false,depthWrite:true,blending:T.NoBlending
 }),veil.capacity)
 front.frustumCulled=false;front.renderOrder=2;front.instanceMatrix=veil.solid.instanceMatrix
 front.visible=false;scene.add(front)
 // Only the detached skyline uses this shader. No fade on gameplay geometry.
 const clearance=new T.Vector4()
 const base=surfaces.simplify(skyline.surface,false)
 support.override=architecture(base)
 const stream=boxStreams(scene,cube,4096)
 const flushBoxes=[stream(support,support.override),stream(uniforms,surfaces.simplify(uniforms.surface,false)),stream(faces,surfaces.simplify(faces.surface,false))]
 const shield=skyline.override=base.clone()
 shield.uniforms={...base.uniforms,clearance:{value:clearance}}
 shield.fragmentShader='uniform vec4 clearance;\n'+base.fragmentShader.replace('void main(){',`
  void main(){
   float r=length(gl_FragCoord.xy-clearance.xy)/max(1.,clearance.z);
   float obstruction=(1.-smoothstep(.65,1.35,r))*smoothstep(.0,1.6,clearance.w-depth);
   if(obstruction>0. && obstruction>fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584)))))discard;
 `)
 function protect(focus,radius,width,height,depth){
  clearance.set((1+focus.x)*width*.5,(1+focus.y)*height*.5,radius*height*.5,depth)
  mask.set((1+focus.x)*width*.5,(1+focus.y)*height*.5,radius*height*.5)
 }
 const tmp=new T.Object3D()
 let tier=1,px=1,eye,instances=0,culled=0
 function begin(camera,height,level){
  camera.updateMatrixWorld();vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  frustum.setFromProjectionMatrix(vp);px=height*camera.projectionMatrix.elements[5]*.5
  tier=level;eye=camera.position;instances=culled=0
  roster.clear()
  for(const {solid} of layers)solid.count=0
 }
 function insert(layer,world,tint){
  const {solid}=layer
  if(solid.count>=layer.capacity)throw Error('Instance budget exceeded: '+layer.capacity)
  const i=solid.count++
  solid.setMatrixAt(i,world);solid.setColorAt(i,tint)
 }
 function actor(rig,pivots,cover=0){
  v.setFromMatrixPosition(rig.matrixWorld)
  const dist=v.distanceTo(eye),density=px/Math.max(1,dist)
  const soft=cover>0&&veil.solid.count+128<=veil.capacity
  if(!soft&&(tier===2||density*.016>(tier===1?.93:1.18)))return
  const model=parts[rig.name]
  if(!model||uniforms.solid.count+80>uniforms.capacity||faces.solid.count+48>faces.capacity)return
  rig.visible=false
  ball.center.copy(v);ball.center.y+=.8;ball.radius=2.1
  if(!frustum.intersectsSphere(ball)){culled++;return}
  roster.add(rig.name)
  for(const [key,pieces] of model){
   const root=pivots[key].matrixWorld,layer=soft?veil:key==='Head'?faces:uniforms
   for(const p of pieces){
    if(density<31&&p.size*density<1.04)continue
    if(soft)fade.setX(layer.solid.count,cover)
    mat.multiplyMatrices(root,p.matrix);insert(layer,mat,p.paint);instances++
   }
  }
 }
 function structure(o,tower=false){
  bounds.min.setScalar(-.5);bounds.max.setScalar(.5);bounds.applyMatrix4(o.matrixWorld)
  if(frustum.intersectsBox(bounds))insert(tower?skyline:support,o.matrixWorld,o.material.color)
  else culled++
 }
 function particle(p,a){
  if(dust.solid.count>=dust.capacity)return
  tmp.position.set(p.x+p.dx*a,p.y+p.dy*a-a*a*8.3,-p.z+p.dz*a)
  tmp.rotation.set(a*9,a*5,0);tmp.scale.set(.087,.223*(1-a),.076)
  tmp.updateMatrix();insert(dust,tmp.matrix,p.color)
 }
 function end(shadows){
  front.count=veil.solid.count;front.visible=front.count>0
  if(front.visible){fade.clearUpdateRanges();fade.addUpdateRange(0,front.count);fade.needsUpdate=true}
  for(const {solid,line} of layers){
   const n=solid.count
   solid.visible=n>0
   if(line){line.count=n;line.visible=n>0}
   if(!n)continue
   for(const a of [solid.instanceMatrix,solid.instanceColor]){
    a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true
   }
  }
  for(const flush of flushBoxes)flush(shadows)
  return instances
 }
 return {begin,protect,actor,structure,particle,end,frustum,layers}
}
