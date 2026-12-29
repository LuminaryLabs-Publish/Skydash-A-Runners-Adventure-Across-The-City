import fs from 'node:fs'
import assert from 'node:assert/strict'
import {drive,routes} from './drive51.mjs'
let began=0,wall=0,kick=0
const run=drive(routes.skyline,0,0,(s,q,t)=>{
 if(s.z<76.68||s.z>91.5)return
 if(!began){began=t;q.jump=true}
 if(!kick){
  q.up=1;q.right=1;q.left=0
  if(s.wall&&!wall)wall=t
  if(wall&&t-wall>23){q.right=0;q.jump=true;kick=t}
 }
})
console.log(began,wall,kick,run.stats.wallRuns,run.stats.kicks,run.safe,run.ward,run.fail)
assert(wall&&kick&&run.stats.wallRuns&&run.stats.kicks)
fs.writeFileSync('proof/v51/wall.json',JSON.stringify({...run,began,wall,kick}))
