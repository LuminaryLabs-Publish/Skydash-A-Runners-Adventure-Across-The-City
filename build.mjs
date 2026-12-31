import {compile} from './kit/runbook.mjs'
import {assertInputs} from './.agent/skydash-kit/common.mjs'
import {gzipSync,gunzipSync} from 'node:zlib'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import * as esbuild from 'esbuild'
process.chdir(import.meta.dirname)
const read=f=>fs.readFileSync(f,'utf8')
const hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const b64=f=>fs.readFileSync(f).toString('base64')
const runbook=await compile()
const express=JSON.parse(read('kit/express-receipt.json'))
for(const [file,value] of Object.entries(express.inputs))if(hash('kit/'+file)!==value)throw Error('Run node kit/express.mjs after editing '+file)
if(hash('src/express.json')!==express.sha256)throw Error('Stale express pack')
const fx=JSON.parse(read('kit/effect-receipt.json')),expansion=JSON.parse(read('kit/expansion-receipt.json'))
if(fx.pin!=='a671e5427b605448f72f4fadd4411ea7d4c13abf'||hash('src/engine-runtime.mjs')!==fx.runtime||hash('src/effect-atlas.json')!==fx.atlas)throw Error('Unexpected Nexus build')
for(const [path,sha] of Object.entries(fx.inputs))if(hash(path)!==sha)throw Error('Rebake '+path)
if(JSON.stringify(JSON.parse(read('kit/Encounters.nexus')).recipes)!==read('src/encounters.json').trim())throw Error('Rebuild with node kit/courses.mjs')
// The shipped index doubles as the compact GLB archive for source checkouts.
if ((!fs.existsSync('kit/models/belvedere-79.glb')||!fs.existsSync('kit/models/patio-59.glb')||!fs.existsSync('kit/models/roofyard-59.glb')||!fs.existsSync('kit/models/refuge-29.glb')||!fs.existsSync('kit/models/blocks-69.glb')||!fs.existsSync('kit/models/gear-19.glb')||!fs.existsSync('kit/models/blaze.glb')||!fs.existsSync('kit/models/sd-glass-0.glb')||!fs.existsSync('kit/models/ui-shoe.glb')||!fs.existsSync('kit/models/house-59.glb')) && fs.existsSync('index.html')){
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
const life=JSON.parse(read('kit/life-receipt.json'))
for (const [path,sha] of Object.entries(life.inputs))if(hash('kit/'+path)!==sha)throw Error('Rebuild LivingCity.nexus for '+path)
if(life.pin!==express.pin)throw Error('Stale living city factory')
const borough=JSON.parse(read('kit/boroughs-receipt.json'))
if(borough.pin!==life.pin)throw Error('Stale borough pin')
for(const [file,digest] of Object.entries(borough.inputs))if(hash('kit/'+file)!==digest)throw Error('Rebuild Boroughs.nexus '+file)
const outpost=JSON.parse(read('kit/outposts-receipt.json'))
if(outpost.pin!==life.pin)throw Error('Stale outpost pin')
for(const [file,digest] of Object.entries(outpost.inputs))if(hash('kit/'+file)!==digest)throw Error('Rebuild Outposts.nexus '+file)
const zone=JSON.parse(read('kit/precincts-receipt.json')),wall=JSON.parse(read('kit/wall-receipt.json'))
const avenues=JSON.parse(read('kit/avenues-receipt.json'))
for(const receipt of [zone,wall,avenues]){
 if(receipt.pin!==life.pin)throw Error('Stale district pin')
 for(const [file,digest] of Object.entries(receipt.inputs))if(hash('kit/'+file)!==digest)throw Error('Rebuild '+file)
}
if(hash('src/panels.json')!==wall.sha256||wall.panels!==40)throw Error('Rebuild WallRuns.nexus')
const atlas53=assertInputs()
const sky51=JSON.parse(read('kit/skyline-receipt.json'))
if(sky51.blocks!==20||sky51.plates<200||sky51.sha256!==hash('src/skyline.json')||
 sky51.pin!==JSON.parse(read('kit/Engine/pinned-source.json')).ref||
 Object.entries(sky51.inputs).some(([file,key])=>hash('kit/'+file)!==key))throw Error('Rebuild Skyward.nexus')
const sky52=JSON.parse(read('kit/flightline-receipt.json'))
if(sky52.blocks!==20||sky52.plates<200||sky52.sha256!==hash('src/flightline.json')||
 sky52.pin!==JSON.parse(read('kit/Engine/pinned-source.json')).ref||
 Object.entries(sky52.inputs).some(([file,key])=>hash('kit/'+file)!==key))throw Error('Rebuild Flightline.nexus')
const downtown=JSON.parse(read('kit/downtown-receipt.json'))
if(downtown.blocks!==20||downtown.curves!==60||hash('src/downtown.json')!==downtown.sha256||
 downtown.pin!==JSON.parse(read('kit/Engine/pinned-source.json')).ref||
 Object.entries(downtown.inputs).some(([file,key])=>hash('kit/'+file)!==key))throw Error('Rebuild Downtown.nexus')
const towers=JSON.parse(read('kit/towers-receipt.json'))
if(hash('src/towers.json')!==towers.sha256||towers.profiles!==120||
 Object.entries(towers.inputs).some(([file,key])=>hash('kit/'+file)!==key))throw Error('Rebuild Towers.nexus')
const streets=Object.fromEntries('Belvederes Spandrels Crossings Watchtowers Workshops Streetlights'.split(' ').map(k=>[JSON.parse(read('kit/'+k+'.nexus')).id.slice(5),'kit/'+k+'.nexus']))
const district=Object.fromEntries('Patios Citadels Utilities Markers Gardens Carriages Havens Keepsakes'.split(' ').map(k=>[JSON.parse(read('kit/'+k+'.nexus')).id.slice(5),'kit/'+k+'.nexus']))
const site=Object.fromEntries('Roofyards Highrises Frontages Foundries Monuments Stations Vignettes'.split(' ').map(k=>[JSON.parse(read('kit/'+k+'.nexus')).id.slice(5),'kit/'+k+'.nexus']))
const local=Object.fromEntries('Rooftops Spires Construction Machinery Transit Details Refuges'.split(' ').map(k=>[JSON.parse(read('kit/'+k+'.nexus')).id.slice(5),'kit/'+k+'.nexus']))
const prefix=Object.fromEntries('Districts Buildings Shelters Infrastructure Transportation Residents Landmarks StreetLife Skyline'.split(' ').map(k=>[JSON.parse(read('kit/'+k+'.nexus')).id.slice(5),'kit/'+k+'.nexus']))
const playable=JSON.parse(read('kit/playable-receipt.json'))
const city=JSON.parse(read('kit/city-receipt.json')),terrain=JSON.parse(read('kit/terrain-receipt.json'))
for(const [file,h] of Object.entries(terrain.inputs))if(hash('kit/'+file)!==h)throw Error('Rebuild terrain '+file)
if(terrain.ref!==fx.pin||terrain.sha256!==hash('src/terrain.json')||playable.pin!==express.pin||city.pin!==express.pin)throw Error('Stale city')
const receipt=JSON.parse(read('kit/receipt.json')),icons=JSON.parse(read('kit/icons-receipt.json')),assets={}
for(const [family,info] of Object.entries({...receipt.outputs.state,...icons.outputs.state,...expansion.outputs.state,...city.outputs.state,...playable.outputs.state,...life.outputs.state,...borough.outputs.state,...outpost.outputs.state,...zone.outputs.state,...avenues.outputs.state})){
 const records=JSON.parse(read((streets[family]?'proof/v45/':district[family]?'proof/v44/':site[family]?'proof/v43/':local[family]?'proof/v42/':'proof/')+family+'.json'))
 const source=streets[family]||district[family]||site[family]||local[family]||prefix[family]||'kit/factories/'+family+'.nexus'
 const recipes=JSON.parse(read(source)).recipes
 if(hash(source)+(streets[family]?hash('kit/avenues.py')+hash('kit/model.py'):district[family]?hash('kit/precincts.py')+hash('kit/model.py'):site[family]?hash('kit/outposts.py')+hash('kit/model.py'):local[family]?hash('kit/boroughs.py')+hash('kit/model.py'):prefix[family]?hash('kit/life.py')+hash('kit/model.py'):playable.outputs.state[family]?hash('kit/playable.py')+hash('kit/model.py'):city.outputs.state[family]?hash('kit/city.py')+hash('kit/model.py'):hash(expansion.outputs.state[family]?'kit/expansion.py':icons.outputs.state[family]?'kit/icons.py':'kit/model.py'))!==info.fingerprint)throw Error('Changed provider '+family)
 for(const {id} of recipes){
  const file='kit/models/'+id+'.glb'
  if(assets[id]||hash(file)!==info.files[id]||!records[id]?.triangles)throw Error('Recheck '+id)
  assets[id]=b64(file)
 }
}
if(Object.keys(assets).length!==2670||fs.readdirSync('kit/models').filter(f=>f.endsWith('.glb')).length!==2670)throw Error('Roster mismatch')
const signal=JSON.parse(read('kit/signal-receipt.json'))
for(const [file,value] of Object.entries(signal.inputs))if(hash('kit/'+file)!==value)throw Error('Run npm run signal after editing '+file)
if(signal.pin!==express.pin||hash('src/signal.json')!==signal.sha256)throw Error('Regenerate the signal pack')
const mobile=JSON.parse(read('kit/mobile-receipt.json')),catalog=createHash('sha256')
for(const file of Object.keys(assets).map(id=>id+'.glb').sort())catalog.update(file+hash('kit/models/'+file))
for(const [file,value] of Object.entries(mobile.inputs))if(hash('kit/'+file)!==value)throw Error('Run npm run mobile after editing '+file)
if(mobile.pin!==express.pin||catalog.digest('hex')!==mobile.catalog||hash('kit/mobile.pack')!==mobile.sha256)throw Error('Rebake mobile pack')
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
const score=JSON.parse(read('soundtrack/score.json'))
if(score.length!==10||score.some((t,i)=>t.file!=='soundtrack/'+i+'.mp3'||t.district!==Math.floor(i/2)||fs.statSync(t.file).size<1024))throw Error('Invalid soundtrack')
const music=score.map((t,i)=>'<script type="application/octet-stream" id="track-'+i+'">'+b64(t.file)+'</script>').join('\n')
const startup=read('src/departure.mjs').replace('/*blaze*/',()=>JSON.stringify(JSON.parse(read('src/runner-parts.json')).blaze))
let html=read('src/index.html').replace('/*departure*/',()=>startup).replace('<!--score-->',()=>music).replace('/*css*/',()=>read('src/style.css')).replace('BODY_DATA',b64('fonts/body.ttf')).replace('DISPLAY_DATA',b64('fonts/display.ttf'))
 .replace('/*mobile*/',()=>b64('kit/mobile.pack')).replace('/*game*/',()=>out.outputFiles[0].text.replaceAll('</script','<\\/script'))
 .replace('/*assets*/',()=>gzipSync(JSON.stringify(assets),{level:9}).toString('base64')).replace('/*notices*/',()=>notices)
fs.writeFileSync('index.html',html)
const h=hash('index.html')
fs.writeFileSync('proof/candidate.json',JSON.stringify({game:h,runbook:runbook.stamp.output,skyline:hash('kit/skyline-receipt.json'),downtown:hash('kit/downtown-receipt.json'),music:score.map(t=>hash(t.file)),signal:hash('kit/signal-receipt.json'),mobile:hash('kit/mobile-receipt.json'),express:hash('kit/express-receipt.json'),nexus:fx.pin,effects:hash('kit/effect-receipt.json'),courses:hash('src/encounters.json'),expansion:hash('kit/expansion-receipt.json'),runnerParts:hash('src/runner-parts.json'),engine:hash('src/engine-runtime.mjs'),factories:hash('kit/receipt.json'),iconFactory:hash('kit/icons-receipt.json'),playable:hash('kit/playable-receipt.json'),city:hash('kit/city-receipt.json'),terrain:hash('kit/terrain-receipt.json'),icons:30,living:hash('kit/life-receipt.json'),outposts:hash('kit/outposts-receipt.json'),boroughs:hash('kit/boroughs-receipt.json'),precincts:hash("kit/precincts-receipt.json"),towers:hash("kit/towers-receipt.json"),panels:hash("kit/wall-receipt.json"),avenues:hash('kit/avenues-receipt.json'),wards:atlas53.sha256,flightline:hash('kit/flightline-receipt.json'),glbs:Object.keys(assets).length},null,2))
console.log('Built',h,Buffer.byteLength(html),'bytes')
