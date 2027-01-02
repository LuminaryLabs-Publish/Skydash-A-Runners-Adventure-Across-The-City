// Follow the public course using the existing keyboard controller. Check that
// entry, travel, rescue and city completion remain separate events.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {control} from '../61/drive.mjs'
import {makeRun} from '../../src/sim.mjs'
import {courseRoof,neutral,pause} from '../../src/rules.mjs'
import {metres} from '../../src/circuit.mjs'
import {validCity,exits} from '../../src/city-state.mjs'
import {freezeRun,hydrateRun,vault} from '../../src/city-save.mjs'
import {cityProgress,cityMoment,firstDelivery,nextRescue,bonusAvailable} from '../../src/city-progress.mjs'
import {cityResult,cityPause,planner} from '../../src/city-screen.mjs'
import {hash} from '../../.agent/skydash-kit/common.mjs'

const cap=process.env.CAPTURE||'proof/goal/fixtures'
fs.mkdirSync(cap,{recursive:true})
const play=(opts={})=>makeRun(1,'city','2027-01-01',undefined,{circuit:true,...opts})
const G=play(),{s}=G,t=s.town,m=t.memory
const opens=[],instructions=new Set(),snap=(name)=>fs.writeFileSync(cap+'/'+name+'.json',JSON.stringify({memory:m,revision:1,run:freezeRun(s)}))
assert.equal(m.seen.length,1);assert.equal(cityProgress(m).settled,0)
let finish=null,pending=false
for(let i=0;i<510000&&t.crossings<60;i++){
 const r=courseRoof(s,Math.floor(s.z/34))
 if(!m.total){
  const hint=firstDelivery(s,r)
  if(hint)instructions.add(hint)
 }
 if(opens.length===59&&t.node===59&&t.walk.length&&!pending){
  assert.equal(m.seen.length,60)
  assert.equal(cityProgress(m).settled,59)
  assert.equal(cityProgress(m).complete,false)
  assert.equal(bonusAvailable(m,2),false)
  for(let start=0;start<59;start++){
   let n=start,count=0
   while(n!==59){
    const route=nextRescue(cityProgress(m),n)
    assert.equal(route.node,59)
    n=exits({node:n})[route.turn]
    assert(++count<15)
   }
  }
  pending=true;snap('last-arrival')
 }
 Object.assign(G.input,control(s,r))
 const prior=m.total
 G.frame(1/60);s.events.length=0
 if(s.ended||s.restart)throw Error(JSON.stringify({ward:t.node,z:s.z,meters:metres(s),why:s.fail,beat:r.circuit.beat,opens:opens.length,tick:s.tick}))
 if(m.total!==prior){
  const c=cityProgress(m)
  if(opens.length!==c.settled){
   assert.equal(c.settled,opens.length+1);assert.equal(t.openedAt,s.tick);assert(t.save)
   const label=cityMoment(s,c)
   assert(label)
   opens.push({node:t.node,label,metres:+metres(s).toFixed(2),residents:m.total,tick:s.tick})
   if(opens.length===1)snap('first')
   if(c.complete){
    assert.equal(label,'City restored');assert.equal(nextRescue(c,t.node),null)
    assert.equal(new Set(opens.map(o=>o.node)).size,60)
    assert.deepEqual([...c.districts],Array(10).fill(6))
    finish=opens.at(-1);snap('complete')
    pause(s);assert.match(cityPause(s,{}),/restored/);pause(s)
   }
  }
  t.save=false
 }
}
assert(pending&&finish);assert.equal(t.crossings,60);assert(metres(s)>finish.metres)
assert.equal(cityMoment(s,cityProgress(m)),'')
assert.equal(cityProgress(m).settled,60);assert(validCity(m))
assert.equal(s.safe,m.total)
const completeRun={distance:metres(s),rescued:s.safe,occupied:cityProgress(m).shelters,sections:s.circuit.completed,ticks:s.tick}
const storage=new Map(),slot={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}
const live=vault(slot);assert(live.commit(s));const saved=vault(slot)
assert(validCity(saved.memory));assert(saved.run)
const again=play({memory:saved.memory,resume:hydrateRun(saved.run)})
assert.equal(again.s.town.node,t.node)
assert.equal(cityProgress(again.s.town.memory).settled,60)
assert.match(planner(saved,{node:0,goal:0,plan:0}),/restored/)
const before=m.total
Object.assign(G.input,neutral(),{right:1})
for(let i=0;i<1300&&!s.ended;i++)G.frame(1/60)
assert(s.ended);assert(live.commit(s,false))
const lost=vault(slot)
assert.equal(lost.run,null);assert(lost.memory.total>=before)
assert.match(cityResult(s),/restored/)
const retry=play({memory:lost.memory})
assert.equal(retry.s.safe,0)
assert.equal(cityProgress(retry.s.town.memory).settled,60)
assert.equal(cityMoment(retry.s,cityProgress(lost.memory)),'')
const report={build:hash('index.html'),instructions:[...instructions],opens,finish,completeRun,pending,fall:s.fail,afterRetry:lost.memory.total}
console.log({...report,opens:opens.length})
fs.writeFileSync('proof/goal/city.json',JSON.stringify(report,null,2)+'\n')
