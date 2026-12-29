import {downtown} from './parcours.mjs'
// Emit C1 cubic lane controls and traversable branch recipes using the pinned authoring service.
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
const inputs=Object.fromEntries(['Downtown.nexus','downtown.mjs','parcours.mjs'].map(f=>[f,hash(f)]))
const source=read('Downtown.nexus'),doc=parseProducerDocument(source)
const provider={id:'skydash-ward',version:'1',inputs:{state:'object'},outputs:{state:'object'},fingerprint:Object.values(inputs).join(''),execute(){return downtown(doc)}}
const {outputs:{state}}=await createFactoryService(id=>id===provider.id?provider:null).openDocument(source).produce({state:{}})
const data=JSON.stringify(state)+'\n'
const receipt={pin:pin.ref,inputs,blocks:state.rows.length,curves:state.rows.length*3,sha256:createHash('sha256').update(data).digest('hex')}
for(const [file,value] of [['../src/downtown.json',data],['downtown-receipt.json',JSON.stringify(receipt,null,2)+'\n']]){
 if(process.env.VERIFY_ONLY)assert.equal(read(file),value)
 else fs.writeFileSync(file,value)
}
console.log('Downtown',receipt.blocks,receipt.curves,receipt.sha256)
