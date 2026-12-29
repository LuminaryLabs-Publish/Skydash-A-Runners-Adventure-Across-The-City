// Replay the recorded buttons on the real fixed step to collect native sound cues.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {makeRun} from '../src/sim.mjs'
import {neutral} from '../src/rules.mjs'
const keys={KeyW:'up',KeyA:'left',KeyD:'right',Space:'jump',KeyC:'slide',KeyE:'act'}
for(const id of ['corner','east','west']){
 const path='proof/v52/'+id
 const {moves,active,safe,ward}=JSON.parse(fs.readFileSync(path+'.json'))
 const {s,input,frame}=makeRun(0,'city')
 const events=[],down={},poses=[]
 for(let i=0;i<active;i++){
  while(moves.length&&moves[0][0]===i){
   const [,key,v]=moves.shift();down[keys[key]]=v
  }
  poses.push([s.x,s.y,s.z].map(u=>+u.toFixed(2)))
  Object.assign(input,neutral(),down)
  frame(1/60)
  for(const e of s.events)events.push([i,e.k,+e.pan.toFixed(2)])
  s.events.length=0
 }
 assert.equal(s.safe,safe);assert.equal(s.town.node,ward)
 fs.writeFileSync(path+'-events.json',JSON.stringify({events,poses}))
 console.log(id,events.length,poses.length,s.safe,ward)
}
