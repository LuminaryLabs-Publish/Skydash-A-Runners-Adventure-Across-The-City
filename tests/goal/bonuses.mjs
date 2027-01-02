// Complete each run bonus with the same controls as the full city run.
// None of them can win the city or pay twice.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Rescue} from '../../src/profiles.mjs'
import {control} from '../61/drive.mjs'
import {makeRun} from '../../src/sim.mjs'
import {courseRoof} from '../../src/rules.mjs'
import {taskValue} from '../../src/city-state.mjs'
import {startingWards} from '../../src/city-screen.mjs'
import {cityProgress,sideProgress,bonusAvailable} from '../../src/city-progress.mjs'
import {hash} from '../../.agent/skydash-kit/common.mjs'
const rows=[]
for(const [goal,max] of Rescue.taskTargets.entries()){
 const run=makeRun(1,'city','2027-01-01',undefined,{circuit:true,goal}),s=run.s,t=s.town,m=t.memory
 assert.deepEqual(startingWards(m,0),[0])
 assert(bonusAvailable(m,goal))
 let completed,threshold
 for(let i=0;i<35000;i++){
  Object.assign(run.input,control(s,courseRoof(s,Math.floor(s.z/34))))
  run.frame(1/60);s.events.length=0
  assert(!s.restart&&!s.ended)
  // A ward change occurs at the end of the tick, after the bonus check.
  // Discoveries and through-distance are credited at the next city tick.
  if(taskValue(s)>=max)threshold??=s.tick
  if(t.goalMet)assert(taskValue(s)>=max)
  else if(threshold!=null)assert(goal>=2&&threshold===s.tick&&s.z<1)
  if(t.goalMet){
   completed??=s.tick
   assert.equal(completed,threshold+(goal>=2?1:0))
   assert.equal(t.finishedAt,completed)
   assert.equal(m.milestones,1)
   if(s.tick-completed>90)break
  }else assert.equal(m.milestones,0)
 }
 assert(completed)
 assert.equal(sideProgress(s),'Complete')
 assert(!cityProgress(m).complete)
 if(t.crossings)assert(startingWards(m,0).includes(10))
 rows.push({task:Rescue.tasks[goal],threshold,tick:completed,paid:m.milestones,wards:cityProgress(m).settled})
}
console.log(rows)
fs.writeFileSync('proof/goal/bonuses.json',JSON.stringify({build:hash('index.html'),rows},null,2)+'\n')
