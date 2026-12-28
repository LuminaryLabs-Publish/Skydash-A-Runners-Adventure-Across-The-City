import fs from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {createFactoryService,parseProducerDocument} from './Engine/src/core-domains/factory/services.js'
process.chdir(import.meta.dirname)
const read=p=>fs.readFileSync(p,'utf8'),hash=p=>createHash('sha256').update(read(p)).digest('hex')
const pin=JSON.parse(read('Engine/pinned-source.json'))
for(const [f,sha] of Object.entries(pin.files)){
 const p=fs.readFileSync('Engine/'+f)
 assert.equal(createHash('sha1').update('blob '+p.length+'\0').update(p).digest('hex'),sha)
}
const inputs=Object.fromEntries(['WallRuns.nexus','walls.mjs'].map(f=>[f,hash(f)]))
const source=read('WallRuns.nexus'),doc=parseProducerDocument(source)
function make([dark,body,trim,bays],ward,v){
 const parts=[]
 const box=(x,y,z,w,h,d,c,rx=0)=>{
  assert(x-w/2>=6.44&&w*h*d>0&&z-d/2>=5.399&&z+d/2<=20.801)
  parts.push([x,y,z,w,h,d,parseInt(c,16),rx].map(n=>Math.round(n*10000)/10000))
 }
 // Flat, continuous running plane. Bevel highlights sit forward of the web.
 box(6.988,2.08,13.1,.58,4.16,15.4,dark)
 box(6.92,4.195,13.1,.652,.145,15.37,trim)
 box(6.645,.38,13.1,.14,.117,15.35,trim)
 const step=15.18/bays
 for(let i=0;i<bays;i++){
  const z=5.51+step*(i+.5),p=(v+i+ward)%4
  const h=[.18,.31,.63,.42][p]*(ward%2?.58:1)
  box(6.72,2.245,z,.143,3.23,step-.094,body)
  box(6.853,4.25+h/2,z,.432,h,step-.146,dark)
  if((i+v)%3===0)box(6.84,4.213+h,z,.48,.124,step*.74,trim)
  // Two strokes for a forward arrow. The crossing ends differ in depth.
  for(const d of [-1,1])box(6.595+d*.01,2.208+d*.453,z+.034,.084,1.29,.235,'fff3cf',d*.76)
  // Inset louvres, a glazed crown or alternating vertical stanchions.
  if(ward%3===0){
   box(6.63,3.316,z,.079,.294,step-.315,'173754')
   box(6.576,3.321,z+.059,.056,.113,step-.68,trim)
  }else if(ward%3===1){
   box(6.623,2.221,z-step*.408,.089,2.60,.138,dark)
   box(6.575,2.306,z-step*.405,.056,.375,.153,trim)
  }else box(6.637,3.63,z,.104,.112,step*.71,'9adcee')
  if(p===0||p===1)box(6.586,.981,z,.11,.087,step*.68,trim)
 }
 return parts
}
const provider={id:'wall-profile',version:'1',inputs:{state:'object'},outputs:{state:'object'},fingerprint:Object.values(inputs).join(''),execute(){
 return {state:{panels:doc.styles.flatMap((r,w)=>[0,1,2,3].map(v=>make(r,w,v)))}}
}}
const {outputs:{state:{panels}}}=await createFactoryService(id=>id===provider.id?provider:null).openDocument(source).produce({state:{}})
assert.equal(new Set(panels.map(q=>JSON.stringify(q))).size,40)
const result=JSON.stringify(panels)+'\n'
if(process.env.VERIFY_ONLY)assert.equal(read('../src/panels.json'),result)
else fs.writeFileSync('../src/panels.json',result)
const receipt={pin:pin.ref,inputs,sha256:hash('../src/panels.json'),panels:panels.length}
if(process.env.VERIFY_ONLY)assert.deepEqual(JSON.parse(read('wall-receipt.json')),receipt)
else fs.writeFileSync('wall-receipt.json',JSON.stringify(receipt,null,2)+'\n')
console.log('40 district wall layouts',receipt.sha256)
