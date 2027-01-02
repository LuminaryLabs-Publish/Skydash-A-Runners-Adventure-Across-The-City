// Exercise the existing v4 storage format using played checkpoints. No
// synthetic residents and no new achievement keys are required.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {hash} from '../../.agent/skydash-kit/common.mjs'
import {makeRun} from '../../src/sim.mjs'
import {neutral,courseRoof,pause} from '../../src/rules.mjs'
import {hydrateRun,vault} from '../../src/city-save.mjs'
import {selectExit,validCity,exits} from '../../src/city-state.mjs'
import {cityProgress,cityMoment,nextRescue,bonusAvailable,exitLabel} from '../../src/city-progress.mjs'
import {planner,cityResult} from '../../src/city-screen.mjs'
import {control} from '../61/drive.mjs'
const cap=process.env.CAPTURE||'proof/goal/fixtures'
const fixture=id=>fs.readFileSync(cap+'/'+id+'.json','utf8')
function slot(raw){
 const map=new Map([['skydash.city.v4',raw]])
 return {setItem:(k,v)=>map.set(k,v),getItem:k=>map.get(k)??null}
}
const resume=save=>makeRun(save.run.kit,'city',undefined,undefined,{circuit:true,memory:save.memory,resume:hydrateRun(save.run)})
// Suspension between residents. Only admitted people are in the count.
const disk=slot(fixture('first')),save=vault(disk)
const run=resume(save),s=run.s,t=s.town,m=t.memory
assert(t.walk.length>0);assert.equal(m.total,1)
assert.equal(cityProgress(m).settled,1)
assert.equal(nextRescue(cityProgress(m),0).turn,1)
assert(!bonusAvailable({...m,open:Array(10).fill(31)},1))
const when=t.openedAt
for(let i=0;i<2000&&cityProgress(m).shelters<2;i++){
 Object.assign(run.input,control(s,courseRoof(s,Math.floor(s.z/34))))
 run.frame(1/60);s.events.length=0
}
assert.equal(cityProgress(m).shelters,2)
assert.equal(cityProgress(m).settled,1)
assert.equal(when,t.openedAt)
assert(validCity(m))
pause(s);assert(selectExit(s,2));assert(save.commit(s));pause(s)
const previous=vault(disk)
assert.equal(previous.run.town.preferred,2)
assert.match(planner(previous,{node:0,goal:0,plan:0}),/straight toward/)
assert.equal(nextRescue(cityProgress(m),0).turn,1)
assert.equal(t.preferred,2)
const before=m.total,active=m.open.slice()
Object.assign(run.input,neutral(),{right:1})
for(let i=0;i<1200&&!s.ended;i++)run.frame(1/60)
assert(s.ended);assert(save.commit(s,false))
const after=vault(disk)
assert(after.memory.total>=before);assert.deepEqual(after.memory.open,active)
assert.equal(after.run,null);assert.match(cityResult(s),/1 \/ 60 wards/)
const restarted=makeRun(0,'city',undefined,undefined,{memory:after.memory,circuit:true})
assert.equal(restarted.s.safe,0);assert.equal(cityProgress(after.memory).settled,1)
// Existing slot, with no new transient presentation timestamps.
const old=JSON.parse(fixture('complete'))
delete old.run.town.openedAt;delete old.run.town.openedWard
const v=vault(slot(JSON.stringify(old))),last=resume(v).s
assert(cityProgress(v.memory).complete);assert.equal(cityMoment(last,cityProgress(v.memory)),'')
assert.equal(bonusAvailable(v.memory,2),false)
const city=cityProgress(vault(slot(fixture('last-arrival'))).memory)
let directed=0
for(let node=0;node<60;node++)for(let exit=0;exit<3;exit++){
 const town={node,exit,exits:exits({node}),preferred:null}
 const text=exitLabel(city,town)
 assert.equal(town.exit,exit)
 assert.equal(town.preferred,null)
 if(town.exits[exit]===59)assert(text.endsWith('RESCUE'))
 if(text.includes('RESCUE'))directed++
}
assert(directed>0)
const out={build:hash('index.html'),first:1,repeat:before,sheltered:cityProgress(m).settled,afterFall:after.memory.total,existingCity:cityProgress(v.memory).settled,exitLabels:180,directed,services:active}
console.log(out)
fs.writeFileSync('proof/goal/continuity.json',JSON.stringify(out,null,2)+'\n')
