// Reach each approach using normal controls. Browser starts from the actual
// suspension to exercise load, cue, obstruction and recovery in one sequence.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {makeRun} from '../../src/sim.mjs'
import {freezeRun} from '../../src/city-save.mjs'
import {courseRoof} from '../../src/rules.mjs'
import {control} from '../61/drive.mjs'
const out=process.env.CAPTURE||'proof/lanes/fixtures'
fs.mkdirSync(out,{recursive:true})
for(const [laneSeed,lane] of [[6,1],[14,-1],[12,0]]){
 const g=makeRun(1,'city',undefined,undefined,{linear:true,circuit:true,laneSeed}),s=g.s
 for(let i=0;i<3500;i++){
  const r=courseRoof(s,Math.floor(s.z/34)),c=r.closure
  if(c&&c.lane===lane&&s.z-r.base>=17.9){
   fs.writeFileSync(out+'/gate'+lane+'.json',JSON.stringify({revision:2,run:freezeRun(s),memory:s.town.memory}))
   console.log(lane,c.z,s.z,s.x);break
  }
  Object.assign(g.input,control(s,r));g.frame(1/60);s.events.length=0
  assert(!s.restart&&i<3499)
 }
}
