import {makeRun} from '../../src/sim.mjs'
import {hydrateRun,freezeRun} from '../../src/city-save.mjs'
import {validCity} from '../../src/city-state.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const source=pathToFileURL(resolve(process.argv[2]||'../base/game')+'/src/').href
const old=await import(source+'sim.mjs'),save=await import(source+'city-save.mjs')
const pack=x=>JSON.parse(JSON.stringify(x))
const keys=['active','score','safe','tick','kit','cd','dist','time','x','y','z','vx','vy','vz']
const progress=s=>[...keys.map(k=>s[k]),s.town.node,s.town.skyline,s.town.memory.total,s.chain.length]
const resume=(s,read)=>makeRun(s.kit,'city',undefined,undefined,{resume:hydrateRun(pack(read(s))),memory:pack(s.town.memory)})
const csv={build:createHash('sha256').update(readFileSync('index.html')).digest('hex'),wards:0,midair:0,postSaveTicks:0}
for(let node=0;node<60;node++){
 const a=old.makeRun(node%5,'city',undefined,undefined,{node})
 for(let i=0;i<84;i++){a.input.up=1;a.input.jump=i===64;a.frame(1/60)}
 const b=resume(a.s,save.freezeRun)
 assert.deepEqual(progress(b.s),progress(a.s))
 assert.equal(b.s.town.skyline,53)
 if(a.s.h>0)csv.midair++
 const c=resume(b.s,freezeRun)
 for(let i=0;i<136;i++){
  for(const r of [b,c]){
   r.input.up=+(i<85);r.frame(1/60)
   assert(Number.isFinite(r.s.z+r.s.x+r.s.y))
  }
  assert.deepEqual(progress(c.s),progress(b.s));csv.postSaveTicks++
 }
 assert(validCity(b.s.town.memory));assert(!b.s.ended)
 csv.wards++
}
assert.equal(csv.midair,60)
writeFileSync('proof/v60/import53.json',JSON.stringify(csv,null,2))
console.log(csv)
