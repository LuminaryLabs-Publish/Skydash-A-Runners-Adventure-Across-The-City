// Replay a saved approach from the actual pre-diversion build. It must not
// gain a shutter mid-ward, even if it resumes on a future shutter's plane.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import {makeRun} from '../../src/sim.mjs'
import {hydrateRun} from '../../src/city-save.mjs'
import {courseRoof} from '../../src/rules.mjs'
import {control} from '../61/drive.mjs'
import {hash,json} from '../../.agent/skydash-kit/common.mjs'
const dir=resolve(process.argv[2])
const load=name=>import(pathToFileURL(resolve(dir,'src',name+'.mjs')))
const old=await load('sim'),save=await load('city-save'),rules=await load('rules')
const data={source:hash(resolve(dir,'index.html')),build:hash('index.html'),restored:0,ticks:0}
assert.equal(data.source,json('spine.json').laneClosures.before)
const opts={linear:true,circuit:true},day='2027-01-01'
const a=old.makeRun(1,'city',day,undefined,opts)
const copy=x=>JSON.parse(JSON.stringify(x))
const pose=s=>[s.x,s.y,s.z,s.tick,s.vx,s.vy,s.vz,s.score,s.safe,s.town.node,s.chain.length]
let b,marks=[41,65.55,66,126,315,535,677]
for(let i=0;i<6000&&a.s.town.crossings===0;i++){
 if(a.s.z>=marks[0]){
  marks.shift()
  const resume=hydrateRun(copy(save.freezeRun(a.s)))
  assert.equal(resume.town.laneSeed,undefined)
  b=makeRun(1,'city',day,undefined,{...opts,resume,memory:copy(a.s.town.memory),laneSeed:6})
  for(let j=0;j<20;j++)assert(!courseRoof(b.s,j).closure)
  data.restored++
 }
 const n=control(a.s,rules.courseRoof(a.s,Math.floor(a.s.z/34)))
 Object.assign(a.input,n);a.frame(1/60);a.s.events.length=0
 if(b){
  Object.assign(b.input,n);b.frame(1/60);b.s.events.length=0
  assert.deepEqual(pose(a.s),pose(b.s))
  data.ticks++
 }
}
assert.equal(marks.length,0);assert.equal(b.s.town.crossings,1)
data.next=Array.from({length:20},(_,i)=>courseRoof(b.s,i)).filter(r=>r.closure).length
assert(data.next>=2)
console.log(data)
fs.writeFileSync('proof/lanes/upgrade.json',JSON.stringify(data,null,2)+'\n')
