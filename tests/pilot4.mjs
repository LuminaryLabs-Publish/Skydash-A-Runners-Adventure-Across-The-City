import assert from 'node:assert/strict'
import fs from 'node:fs'
import {makeRun} from '../src/sim.mjs'
import {freshSave,settle,courseRoof,neutral} from '../src/rules.mjs'
import {vault,hydrateRun} from '../src/city-save.mjs'
import {newCity,validCity,has,exits,depart,welcome,navigate} from '../src/city-state.mjs'
const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}
let slot=vault(storage)
const boot=(options={})=>makeRun(0,'city',undefined,undefined,{memory:slot.memory,...options})
const r=boot(),s=r.s
assert.equal(courseRoof(s,1).exit,'gap')
let admissions=0
r.input.up=1
for(let n=0;n<900&&!s.ended;n++){
 if(s.z>10.15&&s.z<10.5&&!s.h)r.input.jump=true
 r.frame(1/60)
 if(s.town.walk.length)admissions++
 if(s.town.save)assert.ok(slot.commit(s))
}
assert.ok(admissions>0&&s.safe>=2&&s.ended,s.fail+' @'+s.z+' '+s.safe)
assert.equal(courseRoof(s,1).exit,'bridge')
settle(s,freshSave());slot.commit(s,false)
const total=s.safe
slot=vault(storage)
assert.equal(slot.run,null);assert.equal(slot.memory.total,total);assert.ok(validCity(slot.memory))
const again=boot();assert.equal(again.s.seed,s.seed);assert.equal(courseRoof(again.s,1).exit,'bridge')
assert.ok(courseRoof(again.s,0).people.every(p=>p.x!==0))
console.log('PILOT rescued',s.safe,'first bridge open /',s.fail,'/ reload OK')
again.input.up=1;again.frame(.821);slot.commit(again.s)
slot=vault(storage);const resume=boot({resume:hydrateRun(slot.run)})
assert.equal(resume.s.z,again.s.z)
resume.input.up=1;resume.frame(.12);again.frame(.12);assert.equal(again.s.z,resume.s.z)
const active=db.get('skydash.city.v4')
db.set('skydash.city.v4','corrupt');assert.equal(vault(storage).memory.total,total)
db.set('skydash.city.v4',active)
const tiny=vault({getItem(){return null},setItem(){throw Error('quota')}})
assert.equal(tiny.commit(resume.s),false);assert.ok(tiny.offline)
const nodes=new Set([0])
for(const node of nodes)for(const n of exits({node}))nodes.add(n)
assert.equal(nodes.size,60)
console.log('Resume, recovery, full storage and 60-ward connectivity passed')
