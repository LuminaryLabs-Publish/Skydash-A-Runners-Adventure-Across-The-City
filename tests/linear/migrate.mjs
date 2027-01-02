// Two separate builds. Compare data from the released branch with the
// public linear launch, including a suspended jump and its old exit choice.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {makeRun} from '../../src/sim.mjs'
import {vault,hydrateRun} from '../../src/city-save.mjs'
import {levelOf,onward} from '../../src/campaign.mjs'
const original=resolve(process.argv[2]),load=async file=>import(pathToFileURL(resolve(original,'src',file)).href)
const old=await load('sim.mjs'),city=await load('city-state.mjs'),rules=await load('rules.mjs'),jobs=await load('city-save.mjs')
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const result={source:hash(resolve(original,'index.html')),build:hash('index.html'),snapshots:0,frames:0,retired:0}
assert.equal(result.source,JSON.parse(fs.readFileSync('spine.json')).linear.before)
const motion=s=>[s.tick,s.x,s.y,s.z,s.vx,s.vy,s.vz,s.ride,s.rope,s.kit,s.cd,s.town.node,s.town.length,s.chain.length,s.score,s.safe]
for(let id=0;id<60;id++)for(const circuit of [false,true]){
 const oldRun=old.makeRun(id%5,'city','2027-01-01',undefined,{node:id,circuit}),s=oldRun.s
 oldRun.input.up=1;oldRun.frame(.55);oldRun.input.jump=true;oldRun.frame(.14)
 rules.pause(s);assert(city.selectExit(s,id%2?2:0))
 const storage=new Map(),slots={getItem:key=>storage.get(key)??null,setItem:(key,v)=>storage.set(key,v)}
 const prev=jobs.vault(slots)
 assert(prev.commit(s))
 const read=vault(slots),ent=hydrateRun(read.run)
 const live=makeRun(ent.kit,'city',undefined,undefined,{linear:true,circuit,memory:read.memory,resume:ent})
 assert.deepEqual(motion(live.s),motion(s));result.snapshots++
 assert.equal(live.s.town.preferred,null);assert.deepEqual(live.s.town.exits,[onward(id),onward(id),onward(id)])
 rules.pause(s);live.input.up=1
 for(let i=0;i<30;i++){
  oldRun.frame(1/60);live.frame(1/60)
  assert.deepEqual(motion(live.s),motion(s))
  result.frames++
 }
 assert(prev.commit(s,false))
 const oldRetired=vault(slots)
 assert(!oldRetired.run)
 const after=makeRun(1,'city',undefined,undefined,{linear:true,circuit,memory:oldRetired.memory})
 assert.equal(after.s.town.node,id);assert.equal(after.s.town.length,(levelOf(id)-1)*680)
 result.retired++
}
fs.writeFileSync('proof/linear/migration.json',JSON.stringify(result,null,2)+'\n')
console.log(result)
