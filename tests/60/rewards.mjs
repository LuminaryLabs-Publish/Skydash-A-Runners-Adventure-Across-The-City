import {makeRun} from '../../src/sim.mjs'
import assert from 'node:assert/strict'
const report=[]
for(const mode of ['city','shift','endless']){
 for(let node=0;node<(mode==='city'?60:1);node++){
  for(const keys of [[],[15],[56],[15,56]]){
   const {s,input,frame}=makeRun(0,mode,undefined,undefined,{node})
   for(let i=0;i<85;i++){input.jump=i===2;input.slide=keys.includes(i);frame(1/60)}
   const spin=+keys.includes(15),timed=+keys.includes(56)
   assert.deepEqual([s.stats.tricks,s.stats.precision,s.score],[spin,timed,spin*125+timed*150],mode+' '+node+' '+keys)
   report.push({mode,node,keys,score:s.score})
  }
 }
}
console.log('Technique checks',report.length)
