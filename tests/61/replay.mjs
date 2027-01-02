// Replay archived button changes through the Engine input reader while changing
// the render interval. The reader never consults the route or the player.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {makeRun} from '../../src/sim.mjs'
import {neutral} from '../../src/rules.mjs'
import {metres} from '../../src/circuit.mjs'
const get=name=>JSON.parse(readFileSync((process.env.REPLAY_LANES&&name.startsWith('endless')?'proof/lanes/':'proof/v61/')+name+'.json'))
const rates=[30,60,90,120,24,144,45],report={rates,runs:[]}
for(const mode of ['city','endless']){
 const run=get(mode+'-run'),moves=get(mode+'-input')
 const held=neutral()
 let k=0,frame=0,done=false,previous=0,joins=0
 const read=(s,input)=>{
  if(done)return // One render frame may service several simulation ticks.
  if(s.tick>=run.finish.tick){
   assert.equal(s.tick,run.finish.tick)
   assert.equal(s.circuit.completed,20)
   assert.equal(+metres(s).toFixed(3),run.finish.d)
   assert.equal(s.score,run.score)
   assert.equal(s.safe,run.finish.safe)
   assert.deepEqual(s.stats,run.stats)
   assert.equal(k,moves.length)
   done=true
  }
  while(k<moves.length&&moves[k][0]===s.active){
   const [,command,v]=moves[k++]
   held[command]=v
  }
  Object.assign(input,held)
  if(s.circuit.completed!==previous){
   assert.equal(s.circuit.completed,previous+1)
   assert.equal(s.tick,run.seams[joins].after.tick)
   previous=s.circuit.completed
   joins++
  }
 }
 const g=makeRun(1,mode,'2027-01-01',read,{circuit:true,laneSeed:run.laneSeed??null})
 for(;!done&&frame<130000;frame++){
  g.frame(1/rates[frame%rates.length])
  assert(!g.s.restart&&!g.s.ended)
  g.s.events.length=0
 }
 assert(done&&joins===20)
 report.runs.push({mode,frame,buttons:k,joins,target:run.finish})
}
console.log(report)
writeFileSync(process.env.REPLAY_LANES?'proof/lanes/replay.json':'proof/v61/replay.json',JSON.stringify(report,null,2)+'\n')
