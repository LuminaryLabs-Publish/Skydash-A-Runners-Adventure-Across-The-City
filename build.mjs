import {gzipSync,gunzipSync} from 'node:zlib'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import * as esbuild from 'esbuild'
process.chdir(import.meta.dirname)
const read=f=>fs.readFileSync(f,'utf8')
const hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const b64=f=>fs.readFileSync(f).toString('base64')
if(hash('src/engine-runtime.mjs')!=='e0f37a55933707bad12a6af4ea7181c4d8ed2522f9f9483e4bda6c860be11353')throw Error('Unexpected Nexus build')
// The shipped index doubles as the compact GLB archive for source checkouts.
if ((!fs.existsSync('kit/models/blaze.glb')||!fs.existsSync('kit/models/ui-shoe.glb')) && fs.existsSync('index.html')){
 const archive=read('index.html').match(/id="assets">([^<]+)<\/script>/)
 if(!archive)throw Error('Missing embedded model archive')
 const modelData=JSON.parse(gunzipSync(Buffer.from(archive[1],'base64')))
 fs.mkdirSync('kit/models',{recursive:true})
 for(const [key,value] of Object.entries(modelData)){
  if(!/^[a-z0-9-]+$/.test(key))throw Error('Invalid model ID')
  const dest='kit/models/'+key+'.glb'
  if(!fs.existsSync(dest))fs.writeFileSync(dest,Buffer.from(value,'base64'))
 }
}
const receipt=JSON.parse(read('kit/receipt.json')),icons=JSON.parse(read('kit/icons-receipt.json')),assets={}
for(const [family,info] of Object.entries({...receipt.outputs.state,...icons.outputs.state})){
 const records=JSON.parse(read('proof/'+family+'.json'))
 const recipes=JSON.parse(read('kit/factories/'+family+'.nexus')).recipes
 if(hash('kit/factories/'+family+'.nexus')+hash(icons.outputs.state[family]?'kit/icons.py':'kit/model.py')!==info.fingerprint)throw Error('Changed provider '+family)
 for(const {id} of recipes){
  const file='kit/models/'+id+'.glb'
  if(assets[id]||hash(file)!==info.files[id]||!records[id]?.triangles)throw Error('Recheck '+id)
  assets[id]=b64(file)
 }
}
if(Object.keys(assets).length!==230||fs.readdirSync('kit/models').filter(f=>f.endsWith('.glb')).length!==230)throw Error('Roster mismatch')
const parts=JSON.parse(read('src/runner-parts.json'))
const crew=JSON.parse(read('kit/factories/crew.nexus')).recipes.filter(r=>r.variant<20)
if(crew.length!==20||Object.keys(parts).length!==20)throw Error('Mobile runner roster')
for(const {id} of crew){
 const rig=parts[id]
 for(const key of 'body Head LegL LegR KneeL KneeR ArmL ArmR ElbowL ElbowR'.split(' ')){
  if(!rig?.[key]?.length)throw Error('Missing pivot '+id+' '+key)
  for(const [color,...v] of rig[key]){
   if(!/^[0-9a-f]{6}$/.test(color)||![6,10].includes(v.length)||!v.every(Number.isFinite)||v.slice(3,6).some(s=>s<=0))throw Error('Bad solid '+id)
  }
 }
}
const out=await esbuild.build({entryPoints:['src/main.mjs'],format:'iife',bundle:true,minify:true,write:false,target:'es2022',legalComments:'inline'})
const notices=['src/engine-LICENSE','src/three-LICENSE','fonts/body-OFL.txt','fonts/display-OFL.txt'].map(f=>f+'\n'+read(f)).join('\n\n')
let html=read('src/index.html').replace('/*css*/',()=>read('src/style.css')).replace('BODY_DATA',b64('fonts/body.ttf')).replace('DISPLAY_DATA',b64('fonts/display.ttf'))
 .replace('/*game*/',()=>out.outputFiles[0].text.replaceAll('</script','<\\/script'))
 .replace('/*assets*/',()=>gzipSync(JSON.stringify(assets),{level:9}).toString('base64')).replace('/*notices*/',()=>notices)
fs.writeFileSync('index.html',html)
const h=hash('index.html')
fs.writeFileSync('proof/candidate.json',JSON.stringify({game:h,runnerParts:hash('src/runner-parts.json'),engine:hash('src/engine-runtime.mjs'),factories:hash('kit/receipt.json'),iconFactory:hash('kit/icons-receipt.json'),icons:30,glbs:Object.keys(assets).length},null,2))
console.log('Built',h,html.length,'bytes')



