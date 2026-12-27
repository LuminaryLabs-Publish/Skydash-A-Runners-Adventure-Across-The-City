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
const playable=process.argv[2]==='playable'
const city=process.argv[2]==='city3'
const expansion=process.argv[2]==='expansion'
const ui=process.argv[2]==='ui',provider=playable?'playable.py':city?'city.py':expansion?'expansion.py':ui?'icons.py':'model.py';
const providers=new Map(),all=new Set(),master=read(playable?'Playable.nexus':city?'City.nexus':expansion?'Expansion.nexus':ui?'Hover.nexus':'Rooftop.nexus');
fs.mkdirSync('models',{recursive:true});
let steps=parseProducerDocument(master).steps
if(city||playable){
 steps=[]
 for(const file of playable?['Traffic','Aviation','Building','Lanes','Traversal']:['Terrain','Vehicles','Architecture','Characters']){
  const document=parseProducerDocument(read(file+'.nexus'))
  providers.set(document.id,document);steps.push(...document.steps)
 }
}
for(const {use:id} of steps){
 const file='factories/'+id+'.nexus', family=parseProducerDocument(read(file));
 for(const item of family.recipes){
  if(!/^[a-z0-9-]+$/.test(item.id)||all.has(item.id))throw Error(item.id);
  all.add(item.id)
 }
 providers.set(id,family);
 const fingerprint=sha(file)+sha(provider)+(city||playable?sha('model.py'):'');
 providers.set('blender-'+id,{id:'blender-'+id,version:'1',fingerprint,inputs:{state:'object'},outputs:{state:'object'},async execute({state}){
 console.log('Building',id);
 execFileSync(process.env.BLENDER||'blender',['-b','--factory-startup','-t','4','--python-exit-code','1','-P',provider,'--',file],{stdio:'inherit'});
 if(process.env.SHEETS==='1')execFileSync('sh',['sheet.sh',id],{stdio:'inherit'});
 const files=Object.fromEntries(family.recipes.map(a=>[a.id,sha('models/'+a.id+'.glb')]));
 return {state:{...state,[id]:{files,fingerprint}}}
 }})
}
const factory=createFactoryService(id=>providers.get(id));
const only=process.argv[playable||city||ui||expansion?3:2];
if (only && !providers.has(only)) throw Error(only);
const result=await factory.openDocument(only?read('factories/'+only+'.nexus'):master).produce({state:{}});
fs.writeFileSync(only?'receipt-'+only+'.json':playable?'playable-receipt.json':city?'city-receipt.json':expansion?'expansion-receipt.json':ui?'icons-receipt.json':'receipt.json',JSON.stringify({pin:pin.ref,...result},null,2));
console.log('Produced',only||all.size)


