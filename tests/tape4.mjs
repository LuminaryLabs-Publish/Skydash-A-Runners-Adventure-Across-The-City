import {makeRun} from '../src/sim.mjs'
import {driver} from './endure4.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const moves=[],go=driver(),codes={up:'KeyW',left:'KeyA',right:'KeyD',slide:'KeyC',jump:'Space'}
const last={}
const {frame,s}=makeRun(0,'city',undefined,(s,input)=>{
 go(s,input)
 for(const k of Object.keys(codes)){
  if(!!input[k]!==!!last[k]){
   moves.push([s.active,codes[k],!!input[k]]);last[k]=input[k]
  }
 }
})
let seam
for(let i=0;i<4800;i++){
 frame(1/60);s.events.length=0
 if(s.town.crossings&&!seam)seam=i+1
}
assert.ok(seam&&s.active===4800&&s.town.node===10)
const data={ticks:4800,seam,moves,expected:{safe:s.safe,meters:s.meters,ward:s.town.node,local:s.z}}
fs.writeFileSync('proof/v4/crossing-inputs.json',JSON.stringify(data,null,2))
console.log(seam,moves.length,data.expected)
