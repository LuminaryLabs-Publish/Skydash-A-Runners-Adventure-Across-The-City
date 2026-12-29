// Emit elevated roof and fire escape plates using the pinned authoring service.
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
const inputs=Object.fromEntries(['Skyward.nexus','skyline.mjs'].map(f=>[f,hash(f)]))
const source=read('Skyward.nexus'),doc=parseProducerDocument(source)
const provider={id:'skyline-parcours',version:'1',inputs:{state:'object'},outputs:{state:'object'},fingerprint:Object.values(inputs).join(''),execute(){
 const {blocks,span,street}=doc
 assert.equal(blocks.length*span,680)
 const rows=blocks.map(([name,center,left,right,lift],i)=>{
  const plates=[]
  const add=(kind,x,start,end,w,y,side=0)=>{
   assert(start>=0&&end>start&&end<=span&&w>0)
   plates.push({kind,x,start,end,w,y,side})
  }
  // Heights are relative to the incoming roof and the grade to its successor.
  // Grade is evaluated once at load, never inferred from art meshes.
  add('hub',0,0,7.6,15.2,0)
  add('haven',0,23.4,34,15.2,0)
  const split=center==='split',half=split?[3.15,3.48,2.89,3.24][i%4]:2.42
  if(split)add('shaft',0,9.2,21.8,half*2,lift)
  else if(center==='crown')add('crown',0,9,21.9,4.55,lift)
  else if(center==='cut')add('island',0,12.3,18.4,3.38,.35)
  else add('run',0,7.6,23.4,5.1,0)
  for(const d of [-1,1]){
   const type=d<0?left:right
   assert(['escape','skip','roof','rise'].includes(type))
   const x=d*(half+2.34),wide=3.68+(i%3)*.19
   if(type==='escape'){
    const cx=d*(half+1.68)
    add('balcony',cx,7.6,10.6,3.22,-.48,d)
    add('escape',cx,10.6,17.45,3.18,-1.31,d)
    add('escape',cx,17.45,20.9,3.18,-.57,d)
    add('balcony',cx,20.9,23.4,3.22,0,d)
   }else if(type==='rise'){
    for(let j=0;j<4;j++)add('stepRoof',x+d*[0,.8,1.05,.15][j],7.6+j*3.95,j===3?23.4:7.6+(j+1)*3.95,wide,[.87,1.86,2.46,1.23][j],d)
   }else if(type==='skip'){
    add('slim',x,7.6,12.5,wide,0,d)
    add('slim',x+d*1.05,16.5,23.4,wide,.3,d)
   }else{
    add('slim',x,7.6,15.2,wide,0,d)
    add('slim',x+d*.73,15.2,23.4,wide,-.5,d)
   }
   add('catwalk',d*9.86,1.3,5.85,2.72,0,d)
   add('catwalk',d*9.86,25.6,29.5,2.72,0,d)
  }
  return {name,center,left,right,plates}
 })
 return {state:{span,street,rows}}
}}
const {outputs:{state}}=await createFactoryService(id=>id===provider.id?provider:null).openDocument(source).produce({state:{}})
const data=JSON.stringify(state)+'\n'
const receipt={pin:pin.ref,inputs,blocks:state.rows.length,plates:state.rows.reduce((a,b)=>a+b.plates.length,0),sha256:createHash('sha256').update(data).digest('hex')}
for(const [file,value] of [['../src/skyline.json',data],['skyline-receipt.json',JSON.stringify(receipt,null,2)+'\n']]){
 if(process.env.VERIFY_ONLY)assert.equal(read(file),value)
 else fs.writeFileSync(file,value)
}
console.log('Skyline',receipt.blocks,receipt.plates,receipt.sha256)
