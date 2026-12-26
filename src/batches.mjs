import * as T from 'three'
import profiles from './runner-parts.json'

// Rigid pieces retain their original node pivots. The hero always uses the full GLB.
const parts=Object.fromEntries(Object.entries(profiles).map(([name,model])=>[name,
 Object.entries(model).map(([key,primitives])=>[key,primitives.map(([rgb,x,y,z,w,h,d,qx=0,qy=0,qz=0,qw=1])=>({
  paint:new T.Color('#'+rgb),matrix:new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion(qx,qy,qz,qw),new T.Vector3(w,h,d)),
  size:Math.max(w,h,d)
 }))])
]))
export function makeBatches(scene,finish,mark){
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
 const uniforms=layer('weave',4096,true),faces=layer('enamel',1792,true),support=layer('enamel',192),dust=layer('enamel',96)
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
  const {solid}=layer,i=solid.count++
  solid.setMatrixAt(i,world);solid.setColorAt(i,tint)
 }
 function actor(rig,pivots){
  v.setFromMatrixPosition(rig.matrixWorld)
  const dist=v.distanceTo(eye),density=px/Math.max(1,dist)
  if(tier===2||density*.016>(tier===1?.93:1.18))return
  const model=parts[rig.name]
  if(!model||uniforms.solid.count+80>uniforms.capacity||faces.solid.count+48>faces.capacity)return
  rig.visible=false
  ball.center.copy(v);ball.center.y+=.8;ball.radius=2.1
  if(!frustum.intersectsSphere(ball)){culled++;return}
  roster.add(rig.name)
  for(const [key,pieces] of model){
   const root=pivots[key].matrixWorld,layer=key==='Head'?faces:uniforms
   for(const p of pieces){
    if(density<31&&p.size*density<1.04)continue
    mat.multiplyMatrices(root,p.matrix);insert(layer,mat,p.paint);instances++
   }
  }
 }
 function structure(o){
  bounds.min.setScalar(-.5);bounds.max.setScalar(.5);bounds.applyMatrix4(o.matrixWorld)
  if(frustum.intersectsBox(bounds))insert(support,o.matrixWorld,o.material.color)
  else culled++
 }
 function particle(p,a){
  if(dust.solid.count>=dust.capacity)return
  tmp.position.set(p.x+p.dx*a,p.y+p.dy*a-a*a*8.3,-p.z+p.dz*a)
  tmp.rotation.set(a*9,a*5,0);tmp.scale.set(.087,.223*(1-a),.076)
  tmp.updateMatrix();insert(dust,tmp.matrix,p.color)
 }
 function end(){
  for(const {solid,line} of layers){
   const n=solid.count
   solid.visible=n>0
   if(line){line.count=n;line.visible=n>0}
   if(!n)continue
   for(const a of [solid.instanceMatrix,solid.instanceColor]){
    a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true
   }
  }
  return instances
 }
 return {begin,actor,structure,particle,end,frustum,layers}
}
