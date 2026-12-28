import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
process.chdir(import.meta.dirname)
const read=f=>fs.readFileSync(f,'utf8'),hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const pin=JSON.parse(read('Engine/pinned-source.json'))
for (const [f,d] of Object.entries(pin.files)){
 const p=fs.readFileSync('Engine/'+f)
 assert.equal(createHash('sha1').update('blob '+p.length+'\0').update(p).digest('hex'),d)
}
const {createFactoryService,parseProducerDocument}=await import('./Engine/src/core-domains/factory/services.js')
const names='Districts Buildings Shelters Infrastructure Transportation Residents Landmarks StreetLife Skyline'.split(' ')
const providers=new Map(),idSet=new Set(),inputs={}
for(const path of ['LivingCity.nexus','life.py','life.mjs','model.py','author-life.py'])inputs[path]=hash(path)
fs.mkdirSync('models',{recursive:true})
for(const tag of names){
 const path=tag+'.nexus',doc=parseProducerDocument(read(path)),name=doc.id.slice(5)
 inputs[path]=hash(path)
 const fingerprint=hash(path)+hash('life.py')+hash('model.py')
 providers.set(doc.id,doc)
 providers.set('blender-'+name,{id:'blender-'+name,version:'1',fingerprint,inputs:{state:'object'},outputs:{state:'object'},async execute({state}){
  if(!process.env.VERIFY_ONLY)execFileSync(process.env.BLENDER||'blender',['-b','--factory-startup','-t','4','--python-exit-code','1','-P','life.py','--',path],{stdio:'inherit'})
  const files={},records={}
  for(const {id} of JSON.parse(read(path)).recipes){
   if(idSet.has(id)||!/^[a-z]+-[0-9]+$/.test(id))throw Error(id)
   idSet.add(id)
   const src='models/'+id+'.glb',bytes=fs.readFileSync(src)
   const gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)))
   const prims=gltf.meshes[0].primitives
   const triangles=prims.reduce((v,p)=>v+gltf.accessors[p.indices].count/3,0)
   assert.ok(triangles>=24&&gltf.nodes.length===1&&prims.every(p=>p.attributes.NORMAL!==undefined))
   files[id]=hash(src);records[id]={triangles,meshes:1,nodes:['deck']}
  }
  fs.writeFileSync('../proof/'+name+'.json',JSON.stringify(records))
  console.log('Produced',tag,Object.keys(files).length)
  return {state:{...state,[name]:{files,fingerprint}}}
 }})
}
const service=createFactoryService(id=>providers.get(id))
const product=await service.openDocument(read('LivingCity.nexus')).produce({state:{}})
assert.equal(idSet.size,700)
fs.writeFileSync('life-receipt.json',JSON.stringify({pin:pin.ref,inputs,...product},null,2))
