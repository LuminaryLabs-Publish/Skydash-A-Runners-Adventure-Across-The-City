// Compare v4 files written by a separate 6.0 checkout against both clients.
import {writeFileSync} from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {makeRun} from '../../src/sim.mjs'
import {hydrateRun} from '../../src/city-save.mjs'
import {courseRoof,fresh,neutral} from '../../src/rules.mjs'
import {routeChoice} from '../../src/city-state.mjs'
const source=pathToFileURL(path.resolve(process.argv[2],'src')+'/')
const old=await import(new URL('sim.mjs',source))
const save=await import(new URL('city-save.mjs',source))
const original=await import(new URL('rules.mjs',source))
const checks={source:'6.0',slots:0,roofs:0,motion:0,arrivals:0}
const json=v=>JSON.parse(JSON.stringify(v))
const motion=s=>[s.tick,s.time,s.x,s.y,s.z,s.vx,s.vy,s.vz,s.kit,s.cd,s.trick,s.ride,s.safe,s.score,s.chain.length,s.town.node,s.town.length,s.mode]
for(let node=0;node<60;node++){
 const day='2027-01-01',kit=node%5
 const g=old.makeRun(kit,'city',day,undefined,{node})
 g.input.up=1
 g.frame(.55)
 g.input.jump=true
 g.frame(.14)
 const packet=json({run:save.freezeRun(g.s),memory:g.s.town.memory})
 assert(packet.run&&!('circuit' in packet.run))
 const a=old.makeRun(kit,'city',day,undefined,{memory:json(packet.memory),resume:save.hydrateRun(packet.run)})
 const b=makeRun(kit,'city',day,undefined,{memory:json(packet.memory),resume:hydrateRun(packet.run),circuit:true})
 assert(!b.s.circuit&&b.s.nextCircuit)
 assert.deepEqual(motion(a.s),motion(b.s))
 checks.slots++
 for(let i=0;i<20;i++){
  const r=original.courseRoof(a.s,i),q=courseRoof(b.s,i)
  assert.deepEqual(q.city.surfaces,r.city.surfaces)
  assert.deepEqual(q.city.rides,r.city.rides)
  assert.deepEqual(q.people,r.people)
  checks.roofs++
 }
 for(let i=0;i<80;i++){
  a.input.up=b.input.up=1
  a.frame(1/60);b.frame(1/60)
  assert.deepEqual(motion(a.s),motion(b.s))
  checks.motion++
 }
 // Independent end-of-ward fixture after testing the live resume.
 const s=makeRun(kit,"city",day,undefined,{memory:json(packet.memory),resume:hydrateRun(packet.run),circuit:true}).s
 s.chain.length=s.town.walk.length=0
 s.z=679.3
 routeChoice(s,neutral(),()=>fresh(kit,'city',day))
 assert.equal(courseRoof(s,0).circuit.p.id,'steelworks')
 assert(s.circuit&&s.town.length===680)
 checks.arrivals++
}
console.log(checks)
writeFileSync('proof/v61/compat.json',JSON.stringify(checks,null,2)+'\n')
