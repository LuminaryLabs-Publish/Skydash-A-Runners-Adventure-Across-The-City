// Production and replay of the six district and bridge families.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
process.chdir(import.meta.dirname)
const read=f=>fs.readFileSync(f,'utf8'),hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const pin=JSON.parse(read('Engine/pinned-source.json'))
assert.equal(pin.ref,'2b3e3f85bf61306cba5ce73358c48ad7564c842c')
for (const [f,d] of Object.entries(pin.files)){
 const p=fs.readFileSync('Engine/'+f)
 assert.equal(createHash('sha1').update('blob '+p.length+'\0').update(p).digest('hex'),d)
}
const {createFactoryService,parseProducerDocument}=await import('./Engine/src/core-domains/factory/services.js')
const family={Belvederes:80,Spandrels:60,Crossings:50,Watchtowers:40,Workshops:40,Streetlights:80}
const providers=new Map(),ids=new Set(),geometry=new Set(),inputs={},proof='../proof/v45/'
const verify=process.env.VERIFY_ONLY==='1'
for(const path of ['Avenues.nexus','avenues.py','avenues.mjs','model.py','plan-avenues.py','avenues-verify.py','avenues-audit.py'])inputs[path]=hash(path)
if(!verify)for(const path of ['models',proof,'../../editable','../../media'])fs.mkdirSync(path,{recursive:true})
function blender(script,path){
 execFileSync(process.env.BLENDER||'blender',['-b','--factory-startup','-t','4','--python-exit-code','1','-P',script,'--',path],{stdio:'inherit',cwd:import.meta.dirname,env:{...process.env,PWD:import.meta.dirname}})
}
for(const [tag,count] of Object.entries(family)){
 const path=tag+'.nexus',doc=parseProducerDocument(read(path)),name=doc.id.slice(5)
 inputs[path]=hash(path)
 assert.equal(doc.recipes.length,count)
 const fingerprint=hash(path)+hash('avenues.py')+hash('model.py')
 providers.set(doc.id,doc)
 providers.set('blender-'+name,{id:'blender-'+name,version:'1',fingerprint,inputs:{state:'object'},outputs:{state:'object'},async execute({state}){
  for(const [i,r] of doc.recipes.entries()){
   assert.equal(r.id,name+'-'+i);assert.match(r.id,/^[a-z]+-[0-9]+$/)
   const span=10;assert.equal(r.style,i%span);assert.equal(r.variant,Math.floor(i/span))
   assert(!ids.has(r.id));ids.add(r.id)
  }
  if(!verify)blender('avenues.py',path)
  const files={},records={}
  for(const {id} of doc.recipes){
   const src='models/'+id+'.glb',bytes=fs.readFileSync(src),n=bytes.readUInt32LE(12)
   assert.equal(bytes.readUInt32LE(0),0x46546c67);assert.equal(bytes.readUInt32LE(8),bytes.length)
   const g=JSON.parse(bytes.subarray(20,20+n)),node=g.nodes[0]
   assert.equal(g.nodes.length,1);assert.equal(g.meshes.length,1);assert.equal(node.name,'deck')
   assert(!node.rotation&&!node.scale&&!node.translation&&!node.children)
   const prims=g.meshes[0].primitives,positions=new Set()
   for(const p of prims){
    assert(g.materials[p.material]&&g.materials[p.material].alphaMode!=='BLEND')
    for(const i of [p.indices,p.attributes.POSITION,p.attributes.NORMAL]){
     const a=g.accessors[i],view=g.bufferViews[a.bufferView]
     assert(!view.byteStride&&[5126,5123,5125].includes(a.componentType))
     if(i!==p.attributes.POSITION)continue
     const start=28+n+(view.byteOffset||0)+(a.byteOffset||0)
     for(let j=0;j<a.count;j++)positions.add(bytes.subarray(start+j*12,start+j*12+12).toString('hex'))
    }
   }
   const shape=createHash('sha256').update([...positions].sort().join('')).digest('hex')
   assert(!geometry.has(shape),id+' duplicates geometry');geometry.add(shape)
   const triangles=prims.reduce((v,p)=>v+g.accessors[p.indices].count/3,0)
   assert(triangles>=24&&triangles<=520,id+' triangle budget')
   files[id]=hash(src);records[id]={triangles,meshes:1,nodes:['deck'],shape}
  }
  if(!verify)blender('avenues-verify.py',path)
  const imported=JSON.parse(read(proof+name+'-import.json'))
  for(const [id,r] of Object.entries(records)){
   assert.equal(imported[id].sha256,files[id]);assert.equal(imported[id].triangles,r.triangles)
  }
  const file=proof+name+'.json'
  if(verify)assert.deepEqual(JSON.parse(read(file)),records)
  else fs.writeFileSync(file,JSON.stringify(records))
  console.log('Produced',tag,Object.keys(files).length)
  return {state:{...state,[name]:{files,fingerprint}}}
 }})
}
const service=createFactoryService(id=>providers.get(id))
const product=await service.openDocument(read('Avenues.nexus')).produce({state:{}})
assert.equal(ids.size,350);assert.equal(geometry.size,350)
const record={pin:pin.ref,inputs,...product}
if(verify)assert.deepEqual(JSON.parse(read('avenues-receipt.json')),record)
else fs.writeFileSync('avenues-receipt.json',JSON.stringify(record,null,2)+'\n')
console.log('Validated',geometry.size,'distinct models')
if(!verify)blender('avenues-audit.py','Avenues.nexus')
