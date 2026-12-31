// Run against a frozen release and the extracted pre-redesign migration.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const dirs=process.argv.slice(2).map(x=>resolve(x))
assert.equal(dirs.length,2,'Pass an original and a migration root')
const [old,next]=await Promise.all(dirs.map(async dir=>{
 const source=pathToFileURL(dir+'/src/').href
 return {...await import(source+'sim.mjs'),...await import(source+'city-save.mjs'),...await import(source+'camera.mjs')}
}))
const stats={runs:0,ticks:0,states:0,cameras:0,saves:0,events:0}
function exercise(mode,kit,node,pattern){
 const init=()=>({node,goal:node%4,plan:node%5})
 const a=old.makeRun(kit,mode,undefined,undefined,init()),b=next.makeRun(kit,mode,undefined,undefined,init())
 if(mode==='endless')a.s.seed=b.s.seed=97013
 stats.runs++
 for(let i=0;i<330&&!a.s.ended;i++){
  const input=pattern(i)
  for(const r of [a,b]){Object.assign(r.input,input);r.frame(1/60)}
  stats.ticks++
  const A=a.s,B=b.s
  for(const k of ['tick','active','x','y','z','vx','vy','vz','h','wall','grab','score','safe','mode','ended','flow','kit','cd','fail','surface','step','land','flip','brace','dist','ropeAge'])assert.equal(B[k],A[k],mode+':'+node+':'+i+' '+k)
  assert.equal(A.chain.length,B.chain.length)
  assert.deepEqual(A.events,B.events);stats.events+=A.events.length
  A.events.length=B.events.length=0
  if(i%12===0){
   assert.deepEqual(A.lens,B.lens);stats.cameras++
   assert.deepEqual(A.stats,B.stats);stats.states++
  }
  if(i===90&&mode==='city'){
   const saved=v=>JSON.parse(JSON.stringify(v))
   assert.deepEqual(saved(old.freezeRun(A)),saved(next.freezeRun(B)))
   assert.deepEqual(A.town.memory,B.town.memory);stats.saves++
  }
 }
}
for(let node=0;node<60;node++){
 exercise('city',node%5,node,i=>({up:1,jump:i===63||i===203,act:i===88,slide:i===78||i===117,left:+(i>154&&i<200)}))
 exercise('city',0,node,i=>({jump:i===2,slide:i===15||i===56}))
}
for(const course of ['shift','escape','daily','endless'])for(let skill=0;skill<5;skill++){
 exercise(course,skill,0,i=>({up:1,jump:i===62||i===150,act:i===82,slide:i===79||i===118,right:+(i>158&&i<203)}))
}
const digest=path=>createHash('sha256').update(fs.readFileSync(path)).digest('hex')
for(const path of ['src/wards.json','src/engine-runtime.mjs','src/flightline.json','src/towers.json','src/effect-atlas.json'])assert.equal(digest(dirs[0]+'/'+path),digest(dirs[1]+'/'+path))
fs.writeFileSync('proof/v60/equivalence.json',JSON.stringify(stats,null,2));console.log(stats)
