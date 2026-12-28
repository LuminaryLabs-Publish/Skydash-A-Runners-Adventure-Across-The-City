import fs from 'node:fs'
import assert from 'node:assert/strict'
import {makeRun} from '../src/sim.mjs'
import {driver} from './endure4.mjs'
import {hydrateRun,vault} from '../src/city-save.mjs'
import {validCity} from '../src/city-state.mjs'
const map=new Map()
const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}
const slot=vault(storage)
const a=makeRun(0,'city',undefined,driver(),{memory:slot.memory})
for(let n=0;n<216000;n++){
 a.frame(1/60);a.s.events.length=0
 if(n%3600===3599)assert.ok(slot.commit(a.s))
}
const first={ward:a.s.town.node,wards:a.s.town.memory.seen.length,seconds:a.s.active/60,meters:a.s.meters,people:a.s.safe,x:a.s.x,z:a.s.z}
assert.equal(first.seconds,3600)
const after=vault(storage);assert.ok(after.run);assert.ok(validCity(after.memory))
const b=makeRun(after.run.kit,'city',undefined,driver(),{memory:after.memory,resume:hydrateRun(after.run)})
function compare(){
 for(const k of ['x','z','state','vx','vz','h','vy','active','meters','safe','score','tick','kit','stun','time','mode','combo','cd'])assert.equal(a.s[k],b.s[k],k+' at '+a.s.active)
 for(const k of ['node','length','crossings','plan','goal'])assert.equal(a.s.town[k],b.s.town[k])
}
compare()
for(let n=0;n<7200;n++){
 for(const r of [a,b]){r.frame(1/60);r.s.events.length=0}
 compare()
}
assert.deepEqual(a.s.town.memory,b.s.town.memory)
assert.ok(!b.s.ended&&b.s.active===223200)
const sizes=Object.fromEntries([...map].map(([k,v])=>[k,v.length]))
const result={assertion:'Saved at one simulated hour. Resumed into a new engine. The next 7,200 ticks agree with the uninterrupted run.',first,sizes,final:{node:b.s.town.node,meters:b.s.meters,seconds:b.s.active/60,safe:b.s.safe}}
fs.writeFileSync('proof/v4/hour.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result))
