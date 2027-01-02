import * as T from 'three'

// A visibility variant only changes the index stream. Keep every source position,
// normal, UV, material and pivot, and reuse the original bounds and sort keys.
function indexed(source,indices){
 const g=new T.BufferGeometry()
 for(const attribute in source.attributes)g.setAttribute(attribute,source.attributes[attribute])
 g.setIndex(new T.BufferAttribute(indices,1))
 g.boundingBox=source.boundingBox;g.boundingSphere=source.boundingSphere
 return g
}
const decode=s=>Uint8Array.fromBase64?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0))

export function viewCuts(models,pack){
 const info=new WeakMap(),eye=new T.Vector3(),inverse=new T.Matrix4(),box=new T.Box3()
 const toView=new T.Matrix4(),center=new T.Vector3(),half=new T.Vector3()
 if(pack)for(const [name,o] of Object.entries(models))prepare(name,o,pack.models[name])
 function prepare(name,o,list){
  if(list?.length!==o.children.length)throw Error('Incomplete visibility batch '+name)
  for(let j=0;j<list.length;j++){
   const mesh=o.children[j],g=mesh.geometry,{hull,faces,groups}=list[j]
   if(!g.boundingBox)g.computeBoundingBox()
   if(hull){
    const first=new Uint16Array(decode(hull).buffer)
    if(first.length!==g.attributes.position.count)throw Error('Invalid outline '+name)
    mesh.children[0].geometry=indexed(g,g.index.array.map(i=>first[i]))
   }
   if(!faces)continue
   const flags=decode(faces)
   if(flags.length*3!==g.index.count)throw Error('Invalid plane set '+name)
   info.set(g,{source:g,groups,flags,cache:new Map()})
  }
 }
 function original(g){return info.get(g)?.source||g}
 function select(g,cameraPosition,world,shadow){
  const data=info.get(g)
  if(!data)return g
  const {source,groups,flags,cache}=data
  // Shadow maps see different faces to the main camera.
  if(shadow)return source
  eye.copy(cameraPosition).applyMatrix4(inverse.copy(world).invert())
  const length=eye.length()
  let mask=0
  for(let i=0;i<groups.length;i++){
   const p=groups[i]
   // Bound normal rounding with Cauchy-Schwarz. Keep grazing angles.
   if(p[0]*eye.x+p[1]*eye.y+p[2]*eye.z+length*p[4]+.01<p[3])mask|=1<<(i+1)
  }
  if(!mask)return source
  if(cache.has(mask))return cache.get(mask)
  // Bound retained GPU memory even with hundreds of different camera poses.
  if(cache.size>=pack.variants)return source
  const src=source.index.array,idx=new src.constructor(src.length)
  let n=0
  for(let i=0,j=0;i<flags.length;i++,j+=3){
   if(mask&(1<<flags[i]))continue
   idx[n++]=src[j];idx[n++]=src[j+1];idx[n++]=src[j+2]
  }
  const variant=indexed(source,idx.slice(0,n))
  cache.set(mask,variant);info.set(variant,data)
  return variant
 }
 function apply(o,cam,frustum,shadow){
  const g=o.geometry
  if(o.userData.ink){
   // Alpha is exactly zero past 27 world units in finish.mjs. Test the
   // nearest corner in camera space, allowing for rotation and nonuniform scale.
   if(!g.boundingBox)g.computeBoundingBox()
   const v=toView.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld).elements
   g.boundingBox.getCenter(center);g.boundingBox.getSize(half).multiplyScalar(.5)
   const z=v[2]*center.x+v[6]*center.y+v[10]*center.z+v[14]
   const support=Math.abs(v[2])*half.x+Math.abs(v[6])*half.y+Math.abs(v[10])*half.z
   o.layers.mask=z+support< -27.01?0:1
   return
  }
  if(!info.has(g)||o.userData.skyline)return
  const source=original(g)
  box.copy(source.boundingBox).applyMatrix4(o.matrixWorld)
  o.layers.mask=shadow||frustum.intersectsBox(box.expandByScalar(.012))?1:0
  o.geometry=o.layers.mask?select(source,cam.position,o.matrixWorld,shadow):source
 }
 return {original,select,apply,prepare}
}
