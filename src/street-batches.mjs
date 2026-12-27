import * as T from 'three'
// One persistent instance stream per marker/foot material. Skip invisible actors before upload.
export function streetBatches(scene,renderer,models,finish,surfaces,frustum,remember,cuts){
 const groups=new Map(),layers=new Map(),box=new T.Box3(),empty=new T.MeshBasicMaterial({visible:false})
 const multi=renderer.extensions.has('WEBGL_multi_draw')
 function add(geometry,material,world,order=0){
  const key=geometry.id+'-'+material.id
  let group=groups.get(key)
  if(!group){
   group=new T.InstancedMesh(geometry,material,128);group.count=0;group.frustumCulled=false
   group.instanceMatrix.setUsage(T.DynamicDrawUsage)
   group.renderOrder=order;scene.add(group);groups.set(key,group)
  }
  group.setMatrixAt(group.count++,world)
 }
 function marks(o,high){
  if(!o.spot.visible)return
  for(const m of [o.oval,o.foot]){
   if(!m||!m.visible)continue
   if(frustum.intersectsObject(m))add(m.geometry,m.material,m.matrixWorld)
   m.visible=false
  }
  if(!o.mark||high)return
  const m=o.mark.children[0]
  if(frustum.intersectsObject(m)){
   add(m.geometry,surfaces.simplify(m.material,false),m.matrixWorld)
   add(m.geometry,m.children[0].material,m.matrixWorld,4);remember('marker')
  }
  o.mark.visible=false
 }
 let stamp=0
 function begin(){
  stamp++
  for(const m of groups.values())m.count=0
  for(const l of layers.values())l.cursor=0
 }
 function tower(o,cam,tier,shadow){
  const m=o.children[0]
  if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
  box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)
  o.visible=frustum.intersectsBox(box)
  m.userData.skyline=true
  if(!o.visible)return
  const d=box.distanceToPoint(cam.position)
  const source=cuts.original(m.geometry)
  m.geometry=cuts.select(source,cam.position,m.matrixWorld,shadow)
  m.children[0].visible=tier===2||d<(tier===0?17:23)
  const src=m.userData.sourceSurface??=m.material
  if(tier===2||!multi||cam.aspect<1||d<18){
   m.material=src;m.userData.fullDetail=false;return
  }
  let l=layers.get(src)
  if(!l){
   const unique=[...new Set(Object.values(models).flatMap(q=>q.children.filter(g=>g.material===src).map(g=>g.geometry)))]
   const total=k=>unique.reduce((n,g)=>n+k(g),0)
   const batch=new T.BatchedMesh(132,total(g=>g.attributes.position.count),total(g=>g.index.count),surfaces.simplify(src,true))
   batch.frustumCulled=false;batch.perObjectFrustumCulled=false;batch.sortObjects=false;scene.add(batch)
   l={batch,cursor:0,ids:new Map(),slots:[]};layers.set(src,l)
  }
  // Keep one reserved range per source. Two views of a repeated tower in
  // the same frame must both be covered, so use the full source on conflict.
  let slot=l.ids.get(source)
  if(!slot){
   const id=l.batch.addGeometry(m.geometry,source.attributes.position.count,source.index.count)
   slot={id,geometry:m.geometry};l.ids.set(source,slot)
  }
  if(slot.geometry!==m.geometry){
   const next=slot.stamp===stamp?source:m.geometry
   if(next!==slot.geometry){l.batch.setGeometryAt(slot.id,next);slot.geometry=next}
  }
  slot.stamp=stamp
  const id=slot.id
  const i=l.cursor++
  if(i>=l.slots.length)l.slots.push(l.batch.addInstance(id))
  else {l.batch.setGeometryIdAt(l.slots[i],id);l.batch.setVisibleAt(l.slots[i],true)}
  l.batch.setMatrixAt(l.slots[i],m.matrixWorld)
  m.material=empty;m.userData.fullDetail=true;remember(o.name)
 }
 function end(){
  for(const m of groups.values()){
   m.visible=m.count>0
   if(m.visible){
    m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,m.count*16);m.instanceMatrix.needsUpdate=true
   }
  }
  for(const {batch,slots,cursor} of layers.values()){
   batch.visible=cursor>0
   for(let i=cursor;i<slots.length;i++)batch.setVisibleAt(slots[i],false)
  }
 }
 return {begin,marks,tower,end,multi}
}
