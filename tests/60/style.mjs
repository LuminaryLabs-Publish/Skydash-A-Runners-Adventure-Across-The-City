import {makeRun} from '../../src/sim.mjs'
import assert from 'node:assert/strict'
for(const side of [-1,0,1]){
 const r=makeRun(0,'city')
 for(let n=0;n<90;n++){
  r.input.jump=n===2;r.input.slide=n===15||n===66
  r.input.left=+(side===-1&&n===15);r.input.right=+(side===1&&n===15)
  r.frame(1/60)
 }
 assert.equal(r.s.stats.tricks,1)
 assert.equal(r.s.technique.spin,['Reverse','Air spin','Corkscrew'][side+1])
 assert.equal(r.s.technique.grade,'Perfect')
}
const r=makeRun(0,'city');r.input.jump=r.input.act=true
for(let n=0;n<12;n++)r.frame(1/60)
assert.equal(r.s.stats.uses,1)
console.log('Directional tricks, grade and launch priority passed')
