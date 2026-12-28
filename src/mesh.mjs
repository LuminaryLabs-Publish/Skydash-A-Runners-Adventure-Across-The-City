// Narrow mesh importer for the layout produced by this Blender kit. One draw per pivot.
import * as T from 'three'
import {cueFor,routeInk} from './art-direction.mjs'
const wayColors=Object.fromEntries(Object.entries(routeInk).map(([id,srgb])=>[id,new T.Color(srgb).toArray()]))
import {engineskin} from './rules.mjs'
export function templates(finish){
 const data=JSON.parse(document.getElementById('assets').textContent)
 if(Object.keys(data).length!==2670)throw Error('Incomplete model pack')
 const models={},mat=new T.MeshLambertMaterial({vertexColors:true})
 for(const [name,raw] of Object.entries(data)){
  const buf=Uint8Array.from(atob(raw),c=>c.charCodeAt(0)).buffer,dv=new DataView(buf)
  if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(8,true)!==buf.byteLength)throw Error(name+' is damaged')
  const n=dv.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,n)))
  function attr(id){
   const a=j.accessors[id],v=j.bufferViews[a.bufferView],start=28+n+(a.byteOffset||0)+(v.byteOffset||0)
   const type=({5126:Float32Array,5123:Uint16Array,5125:Uint32Array})[a.componentType]
   if(!type||v.byteStride||!['VEC3','SCALAR'].includes(a.type))throw Error(name+' needs new importer')
   return new type(buf,start,a.count*(a.type==='VEC3'?3:1))
  }
  const group=new T.Group()
  for(const node of j.nodes){
   if(node.rotation||node.scale||node.children)throw Error(name+' needs a flat export')
   const vs=[],ns=[],cs=[],idx=[]
   for(const p of j.meshes[node.mesh].primitives){
    const base=vs.length/3,verts=attr(p.attributes.POSITION),norm=attr(p.attributes.NORMAL)
    vs.push(...verts);ns.push(...norm)
    for(const i of attr(p.indices))idx.push(i+base)
    const color=wayColors[cueFor(name,j.materials[p.material].name)]||j.materials[p.material].pbrMetallicRoughness.baseColorFactor||[1,1,1]
    for(let q=0;q<verts.length;q+=3)cs.push(...color.slice(0,3))
   }
   const g=new T.BufferGeometry()
   for(const [key,a] of Object.entries({position:vs,normal:ns,color:cs}))g.setAttribute(key,new T.Float32BufferAttribute(a,3))
   g.setIndex(idx);g.computeBoundingSphere()
   const mesh=new T.Mesh(g,mat);mesh.name=node.name;mesh.position.fromArray(node.translation||[0,0,0])
   finish.prepare(name,mesh,engineskin.includes(name));mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
  }
  models[name]=group
 }
 document.getElementById('assets').textContent=''
 return models
}
