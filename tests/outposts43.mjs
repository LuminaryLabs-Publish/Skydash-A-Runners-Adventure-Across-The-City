import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {outposts} from '../src/city-detail.mjs'
import {routeMark,snapOffset,wardSky} from '../src/art-direction.mjs'
const receipt=JSON.parse(readFileSync('kit/outposts-receipt.json')),cand=JSON.parse(readFileSync('proof/candidate.json'))
const groups=Object.values(receipt.outputs.state),expected=new Set(groups.flatMap(q=>Object.keys(q.files))),reached=new Set()
assert.equal(expected.size,250);assert.equal(wardSky.length,10)
let placements=0
for(let n=0;n<60;n++)for(let i=0;i<20;i++){
 const spec=outposts(n,i);assert.deepEqual(spec,outposts(n,i))
 assert.equal(!!spec.stop,i%4===1);assert.notEqual(!!spec.landmark,!!spec.tower)
 for(const q of Object.values(spec))if(q){
  assert(expected.has(q),q);assert.equal(Number(q.split('-')[1])%10,n%10)
  reached.add(q);placements++
 }
 for(const d of [-1,1]){
  assert.equal(routeMark(i,d,1,true,null),'gate')
  assert.equal(routeMark(i,d,1,false,'gap'),'gap')
  assert.equal(routeMark(i,-d,d,false,'bridge'),null)
 }
}
assert.deepEqual(reached,expected)
for(const width of [32,43])for(let i=-5000;i<=5000;i++){
 const x=i*.137,dx=snapOffset(x,width,1024)
 assert(Math.abs(dx)<=width/2048+1e-10)
 const pixel=(x+dx)*1024/width
 assert(Math.abs(pixel-Math.round(pixel))<1e-9)
}
assert.equal(cand.glbs,2320)
const report={build:cand.game,placements,addresses:1200,models:reached.size,snapChecks:20002,groups:groups.map(q=>Object.keys(q.files).length)}
writeFileSync('proof/v43/outposts.json',JSON.stringify(report))
console.log('PASS',report)
