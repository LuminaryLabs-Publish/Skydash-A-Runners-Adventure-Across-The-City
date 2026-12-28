// Both wall families share the existing authoring service and district palette.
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
const inputs=Object.fromEntries(['WallRuns.nexus','Towers.nexus','towers.mjs'].map(f=>[f,hash(f)]))
const source=read('Towers.nexus'),doc=parseProducerDocument(source)
const palettes=parseProducerDocument(read('WallRuns.nexus')).styles
function make([dark,body,trim,bays],ward,{floors,crown},v,depth){
 const extra=depth-1.22
 const boxes=[],top=4.34+floors*2.92
 // Local depth in units of one full wall. The inner face sits behind the running surface.
 function box(x,y,z,w,h,d,tint){
  assert(x-w/2>=6.72&&x+w/2<=21&&Math.abs(z)+d/2<=.5&&Math.min(w,h,d)>0)
  boxes.push([x,y,z,w,h,d,parseInt(tint,16)].map(n=>Math.round(n*10000)/10000))
 }
 const glass=['24516a','375275','244560','385079'][v]
 box(7.645+extra/2,(top-17)/2,0,depth,top+17,.982,dark)
 box(7.522,2.08,0,.566,4.13,.966,body)
 for(const side of [-1,1]){
  box(7.49+extra/2,(top-11)/2,side*.472,1.344+extra,top+10.9,.047,body)
  box(6.831,top*.5+1.18,side*.471,.118,top-2.5,.019,trim)
 }
 for(let f=0;f<floors;f++){
  const y=5.83+f*2.92
  box(7.46,y+.98,0,1.338,.23,.958,body)
  box(7.47,y+1.15,0,1.362,.075,.935,trim)
  box(7.00,y-.12,0,.194,1.87,.891,glass)
  box(8.236+extra,y-.12,0,.146,1.81,.889,glass)
  box(6.888,y+.605,0,.066,.12,.884,'81bfce')
  // Offset light wells at the leading and trailing returns.
  for(const sign of [-1,1])box(7.51+extra/2,y-.13,sign*.495,.79+extra,1.62,.009,glass)
  const bay=((ward+v+f*3)%bays+.5)/bays-.5
  box(6.882,y-.12,bay*.88,.064,1.39,.63/bays,(ward+f)%3===1?'ffcf80':'6099ac')
 }
 for(let i=1;i<bays;i++)box(6.893,(4.53+top)/2,(i/bays-.5)*.88,.151,top-4.54,.016,body)
 box(7.513+extra/2,top,0,1.51+extra,.25,.999,body)
 box(7.5+extra/2,top+.163,0,1.534+extra,.094,.988,trim)
 box(7.59+extra*.54,top+crown/2+.17,(v%2?-.19:.19),.97+extra*.39,crown,.345,dark)
 box(7.59+extra*.54,top+crown+.17,(v%2?-.19:.19),1.045+extra*.39,.147,.366,body)
 for(const sign of [-1,1]){
  for(let j=1;j<=3;j++)box(7.04+depth*j/4,(top-16)/2,sign*.496,.26,top+15.72,.008,body)
  box(7.05+depth/2,3.96,sign*.494,depth-.21,.19,.011,trim)
 }
 // Front return above the side route. Rear face stops before the first aircraft bay.
 const front=boxes.length,mid=(8.22+7.035+depth)/2,width=depth-1.185
 box(mid,5.92,.446,width,6.38,.087,body)
 box(mid,5.85,.491,width-.24,4.78,.006,glass)
 for(let j=-1;j<=1;j++)box(mid+j*width*.236,5.88,.494,.16,5.13,.005,body)
 box(mid,5.94,.495,width-.08,.16,.006,trim)
 box(mid,2.81,.448,width+.13,.29,.093,dark)
 return {top,depth,boxes,arcade:boxes.splice(front)}
}
const provider={id:'tower-profile',version:'1',inputs:{state:'object'},outputs:{state:'object'},fingerprint:Object.values(inputs).join(''),execute(){
 return {state:{boulevard:doc.boulevard,towers:doc.depths.flatMap(depth=>palettes.flatMap((style,i)=>doc.variants.map((v,j)=>make(style,i,v,j,depth))))}}
}}
const {outputs:{state:{towers,boulevard}}}=await createFactoryService(id=>id===provider.id?provider:null).openDocument(source).produce({state:{}})
assert.equal(new Set(towers.map(x=>JSON.stringify(x))).size,120)
const body=JSON.stringify({towers,boulevard})+'\n'
const receipt={pin:pin.ref,inputs,profiles:towers.length,sha256:createHash('sha256').update(body).digest('hex')}
for(const [path,text] of [['../src/towers.json',body],['towers-receipt.json',JSON.stringify(receipt,null,2)+'\n']]){
 if(process.env.VERIFY_ONLY)assert.equal(read(path),text)
 else fs.writeFileSync(path,text)
}
console.log('Tower profiles',receipt.profiles,receipt.sha256)
