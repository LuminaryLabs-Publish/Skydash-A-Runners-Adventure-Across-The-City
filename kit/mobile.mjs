import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Vector3} from 'three'
import {createHash} from 'node:crypto';
process.chdir(import.meta.dirname);
const read=f=>fs.readFileSync(f,'utf8'), sha=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const pin=JSON.parse(read('Engine/pinned-source.json'));
for(const [name,h] of Object.entries(pin.files)){
 const bytes=fs.readFileSync('Engine/'+name);
 if(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')!==h)throw Error(name)
}
const {createFactoryService,parseProducerDocument}=await import('./Engine/src/core-domains/factory/services.js');
import assert from 'node:assert/strict'

// Keep Blender triangle order and all original material seams. Only the ink pass
// can share position indices across surface seams. Its shader reads position and
// the position-smoothed hullNormal, both identical at coincident vertices.
const ids=fs.readdirSync('models').filter(n=>n.endsWith('.glb')).sort()
const inputs={'Mobile.nexus':sha('Mobile.nexus'),'mobile.mjs':sha('mobile.mjs')}
const counts={models:ids.length,nodes:0,triangles:0,classified:0,hullVertices:0,sharedHullVertices:0}
const models={},work=[],catalog=createHash('sha256')
for(const id of ids){
 const path='models/'+id,buf=fs.readFileSync(path),n=buf.readUInt32LE(12)
 catalog.update(id+sha(path))
 const doc=JSON.parse(buf.toString('utf8',20,20+n))
 function values(i){
  const a=doc.accessors[i],v=doc.bufferViews[a.bufferView]
  const Type=({5126:Float32Array,5123:Uint16Array,5125:Uint32Array})[a.componentType]
  assert.ok(Type&&!v.byteStride)
  return new Type(buf.buffer,buf.byteOffset+28+n+(a.byteOffset||0)+(v.byteOffset||0),a.count*(a.type==='VEC3'?3:1))
 }
 const nodes=models[id.slice(0,-4)]=[]
 for(const node of doc.nodes){
  const positions=[],indices=[],entry={}
  for(const p of doc.meshes[node.mesh].primitives){
   const offset=positions.length/3
   for(const i of values(p.indices))indices.push(offset+i)
   positions.push(...values(p.attributes.POSITION))
  }
  assert.equal(indices.length%3,0);counts.triangles+=indices.length/3
  nodes.push(entry);work.push({positions,indices,entry});counts.nodes++
 }
}
const b64=arr=>Buffer.from(arr.buffer).toString('base64')
const jobs={
 'plane-sets'({snapError,minimumTriangles}){
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),axis=new Vector3()
  for(const {indices,positions,entry} of work){
   const faces=new Uint8Array(indices.length/3),groups=[],seen=new Map()
   if(faces.length<minimumTriangles)continue
   for(let i=0;i<indices.length;i+=3){
    a.fromArray(positions,indices[i]*3);b.fromArray(positions,indices[i+1]*3);c.fromArray(positions,indices[i+2]*3)
    const normal=b.sub(a).cross(c.sub(a)),scale=Math.max(Math.abs(b.x),Math.abs(b.y),Math.abs(b.z))
    if(scale<1e-12)continue
    normal.divideScalar(scale);axis.copy(normal).round()
    const distance=normal.dot(a),error=normal.sub(axis).length()
    if(error>snapError)continue
    const code=axis.x*9+axis.y*3+axis.z
    if(!seen.has(code)){seen.set(code,groups.length);groups.push([...axis,distance,error])}
    const index=seen.get(code),g=groups[index]
    g[3]=Math.min(g[3],distance);g[4]=Math.max(g[4],error)
    faces[i/3]=index+1;counts.classified++
   }
   if(groups.length){entry.groups=groups;entry.faces=b64(faces)}
  }
 },
 'outline-welds'({match,indexBits}){
  assert.equal(match,'exact-position');assert.equal(indexBits,16)
  for(const {positions:p,entry} of work){
   const used=new Map(),first=new Uint16Array(p.length/3)
   assert.ok(first.length<=65535)
   for(let i=0;i<first.length;i++){
    const k=p[3*i]+','+p[3*i+1]+','+p[3*i+2]
    if(!used.has(k))used.set(k,i)
    first[i]=used.get(k)
   }
   counts.hullVertices+=first.length;counts.sharedHullVertices+=used.size
   if(first.length!==used.size)entry.hull=b64(first)
  }
 },
 'view-batches'({groups,variants,modelCount}){
  assert.equal(ids.length,modelCount);assert.ok(groups<=30)
  for(const {entry} of work)assert.ok((entry.groups?.length??0)<=groups)
  const pack={variants,models}
  fs.writeFileSync('mobile.pack',gzipSync(JSON.stringify(pack),{level:9}))
 }
}
const providers=new Map(),source=read('Mobile.nexus')
for(const {use:id} of parseProducerDocument(source).steps){
 const path='factories/'+id+'.nexus',node=parseProducerDocument(read(path)),name='bake-'+id
 inputs[path]=sha(path);providers.set(id,node)
 providers.set(name,{id:name,version:'1',inputs:{state:'object'},outputs:{state:'object'},fingerprint:inputs[path],execute({state}){
  jobs[id](node.recipe)
  return {state:{...state,[id]:work.length}}
 }})
}
const {outputs:{state}}=await createFactoryService(id=>providers.get(id)).openDocument(source).produce({state:{}})
assert.equal(Object.keys(state).length,3)
fs.writeFileSync('mobile-receipt.json',JSON.stringify({pin:pin.ref,inputs,catalog:catalog.digest('hex'),counts,batches:state,sha256:sha('mobile.pack')},null,2)+'\n')
console.log('Mobile',counts,'bytes',fs.statSync('mobile.pack').size)
