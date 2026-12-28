// Portable PBR editions of the actual game meshes. These derivatives stay outside kit/models.
import assert from 'node:assert/strict'
import {crc32,deflateSync,gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {finishKit} from '../src/finish.mjs'
import {templates} from '../src/mesh.mjs'
process.chdir(path.resolve(import.meta.dirname,'..'))
const out='media/portable',sha=b=>createHash('sha256').update(b).digest('hex')
const game=fs.readFileSync('index.html'),build=sha(game)
assert.equal(build,JSON.parse(fs.readFileSync('proof/candidate.json')).game)
const archive=game.toString().match(/id="assets">([^<]+)<\/script>/)[1]
const node={textContent:gunzipSync(Buffer.from(archive,'base64')).toString()}
const raw=JSON.parse(node.textContent)
globalThis.document={getElementById(k){assert.equal(k,'assets');return node}}
const finish=finishKit(),models=templates(finish)
delete globalThis.document
const family={}
for(const name of ['catalog','icon-catalog','expansion-catalog','city3-catalog','playable-catalog']){
 const meta=JSON.parse(fs.readFileSync('proof/'+name+'.json'))
 for(const [id,data] of Object.entries(meta))family[id]=data.family
}
const makeDir=p=>fs.mkdirSync(p,{recursive:true})
makeDir(out+'/textures')
function u32(n,be=false){
 const b=Buffer.alloc(4)
 if(be)b.writeUInt32BE(n);else b.writeUInt32LE(n)
 return b
}
const padded=(s,f=0)=>Buffer.concat([s,Buffer.alloc((4-s.length%4)%4,f)])
function png(tex,color){
 const {width:w,height:h,data}=tex.image
 const bytes=Buffer.alloc((w*3+1)*h)
 // The runtime multiplies linear base values by linear vertex paint. glTF decodes base color as sRGB.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let i=0;i<3;i++){
  const a=data[(w*y+x)*4+i]/255
  const v=!color?a:a<=.0031308?12.92*a:1.055*a**(1/2.4)-.055
  bytes[y*(w*3+1)+1+3*x+i]=Math.round(v*255)
 }
 const chunk=(type,payload)=>{
  const block=Buffer.concat([Buffer.from(type),payload])
  return Buffer.concat([u32(payload.length,true),block,u32(crc32(block),true)])
 }
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([u32(w,true),u32(h,true),Buffer.from([8,2,0,0,0])])),chunk('IDAT',deflateSync(bytes,{level:9})),chunk('IEND',Buffer.alloc(0))])
}
const images={},textures={}
for(const [name,tiles] of Object.entries(finish.surfaces)){
 images[name]=[]
 for(const [slot,key] of [['color','map'],['normal','normalMap'],['orm','mask']]){
  const file='textures/'+name+'-'+slot+'.png',data=png(tiles[key],key==='map')
  fs.writeFileSync(out+'/'+file,data);textures[file]=sha(data)
  images[name].push({name:name+'-'+slot,data})
 }
}
const roster={}
for(const [id,group] of Object.entries(models)){
 const gltf={asset:{version:'2.0',generator:'Skydash portable surface export'},scene:0,scenes:[{name:id,nodes:[]}],nodes:[],meshes:[],materials:[],textures:[],samplers:[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}],images:[],buffers:[{byteLength:0}],bufferViews:[],accessors:[]}
 const parts=[],buffer=gltf.buffers[0]
 function view(buf,target){
  const v={buffer:0,byteOffset:buffer.byteLength,byteLength:buf.length,target}
  const data=padded(buf);parts.push(data);buffer.byteLength+=data.length
  return gltf.bufferViews.push(v)-1
 }
 function attr(a,pos=false,index=false){
  assert.ok(a.array.every(Number.isFinite))
  const val={bufferView:view(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength),index?34963:34962),componentType:a.array instanceof Float32Array?5126:a.array instanceof Uint32Array?5125:5123,count:a.count,type:['','SCALAR','VEC2','VEC3'][a.itemSize]}
  if(pos){
   val.min=[Infinity,Infinity,Infinity];val.max=[-Infinity,-Infinity,-Infinity]
   a.array.forEach((n,i)=>{const j=i%3;val.min[j]=Math.min(n,val.min[j]);val.max[j]=Math.max(n,val.max[j])})
  }
  return gltf.accessors.push(val)-1
 }
 function material(m){
  let i=gltf.materials.findIndex(z=>z.name===m.name)
  if(i>=0)return i
  const [base,normal,orm]=images[m.name].map(({name,data})=>{
   const source=gltf.images.push({bufferView:view(data),name,mimeType:'image/png'})-1
   return gltf.textures.push({source,sampler:0})-1
  })
  return gltf.materials.push({name:m.name,pbrMetallicRoughness:{baseColorTexture:{index:base},metallicRoughnessTexture:{index:orm},metallicFactor:1,roughnessFactor:1},normalTexture:{index:normal,scale:m.normalScale.x},occlusionTexture:{index:orm}})-1
 }
 for(const mesh of group.children){
  const {position,normal,uv,color}=mesh.geometry.attributes
  assert.equal(uv.count,position.count)
  const primitive={attributes:{POSITION:attr(position,true),NORMAL:attr(normal),TEXCOORD_0:attr(uv),COLOR_0:attr(color)},indices:attr(mesh.geometry.index,false,true),material:material(mesh.material)}
  const mi=gltf.meshes.push({primitives:[primitive],name:mesh.name})-1
  gltf.scenes[0].nodes.push(gltf.nodes.push({name:mesh.name,mesh:mi,translation:mesh.position.toArray()})-1)
 }
 const json=padded(Buffer.from(JSON.stringify(gltf)),32),binary=Buffer.concat(parts)
 const glb=Buffer.concat([Buffer.from('glTF'),u32(2),u32(28+json.length+binary.length),u32(json.length),Buffer.from('JSON'),json,u32(binary.length),Buffer.from('BIN\0'),binary])
 const dir=family[id]
 assert.ok(/^[a-z0-9-]+$/.test(dir)&&dir&&/^[a-z0-9-]+$/.test(id))
 makeDir(out+'/'+dir)
 const path=dir+'/'+id+'.glb'
 fs.writeFileSync(out+'/'+path,glb)
 roster[id]={path,original:sha(Buffer.from(raw[id],'base64')),exported:sha(glb),parts:group.children.length,materials:gltf.materials.map(m=>m.name)}
}
assert.equal(Object.keys(roster).length,2320)
assert.equal(Object.keys(textures).length,15)
fs.writeFileSync(out+'/manifest.json',JSON.stringify({build,textures,roster},null,2))
fs.writeFileSync(out+'/README.txt',[
 "SKYDASH   /   A RUNNER'S ADVENTURE ACROSS THE CITY",
 "",
 "Open any of the 2320 self-contained GLB files in Blender or a glTF 2.0 viewer.",
 "Use Material Preview or Rendered view in Blender. Each model has UVs, embedded",
 "color, normal and packed occlusion, roughness and metalness textures, vertex",
 "paint and the original part pivots. The textures folder holds separate PNGs.",
 "",
 "The game animates poses and expands the inverted hull in screen space.",
 "These effects depend on the live camera and impact events in the game.",
 "Use the HTML game to see them. The GLBs contain the solid surfaces only.",
 "",
 "These files are portable derivatives. Keep the builder's original GLBs in",
 "kit/models so their hashes continue to match the .nexus receipts.",
 "The manifest links each derivative to the exact source model in this release."
].join('\n'))
console.log('Exported 2320 portable models, 15 PNGs, game',build)
