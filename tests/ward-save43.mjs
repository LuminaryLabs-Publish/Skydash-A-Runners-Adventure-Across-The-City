// Derive the gallery profile from actual traversal, keeping the normal v4 save contract.
import {makeRun} from '../src/sim.mjs'
import {driver} from './endure4.mjs'
import {vault} from '../src/city-save.mjs'
import {boroughs} from '../src/city-state.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const map=new Map()
const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}
const slot=vault(storage)
const run=makeRun(0,'city',undefined,driver(),{memory:slot.memory})
for(let j=0;j<216000&&run.s.town.memory.seen.length<60;j++){
 run.frame(1/60);run.s.events.length=0
}
assert.equal(run.s.town.memory.seen.length,60)
assert.ok(slot.commit(run.s,false))
const challenge=vault(storage)
assert.equal(challenge.memory.seen.length,60)
fs.writeFileSync('../district43.json',JSON.stringify({save:map.get('skydash.city.v4'),boroughs,tick:run.s.active}))
console.log('Profile checked',run.s.active,run.s.safe)
