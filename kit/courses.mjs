import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
process.chdir(import.meta.dirname);
const read=f=>fs.readFileSync(f,'utf8'), sha=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const pin=JSON.parse(read('Engine/pinned-source.json'));
for(const [name,h] of Object.entries(pin.files)){
 const bytes=fs.readFileSync('Engine/'+name);
 if(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')!==h)throw Error(name)
}
const {createFactoryService,parseProducerDocument}=await import('./Engine/src/core-domains/factory/services.js');
const doc=read('Encounters.nexus'),{recipes}=parseProducerDocument(doc)
const make=createFactoryService(id=>id==='courses'?{id,version:'1',inputs:{state:'object'},outputs:{state:'object'},fingerprint:sha('Encounters.nexus'),execute(){
 if(recipes.length!==100||new Set(recipes.map(q=>q.id)).size!==100)throw Error('Encounter IDs')
 for(const [i,c] of recipes.entries()){
  if(c.id!=='d'+Math.floor(i/20)+'-r'+i%20||Math.abs(c.x)<3.5||Math.abs(c.x)>4.9||c.at>20||!fs.existsSync('models/sd-'+c.kind+'-'+c.variant+'.glb'))throw Error(c.id)
 }
 return {state:{courses:recipes}}
}}:undefined)
const r=await make.openDocument(doc).produce({state:{}})
fs.writeFileSync('../src/encounters.json',JSON.stringify(r.outputs.state.courses))
console.log('Built',recipes.length,'courses')
