import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {streetscape} from '../src/city-detail.mjs'
import {hubs} from '../src/city-state.mjs'
const receipt=JSON.parse(readFileSync('kit/boroughs-receipt.json'))
const families=Object.values(receipt.outputs.state)
const expected=new Set(families.flatMap(a=>Object.keys(a.files))),actual=new Set()
assert.equal(expected.size,300)
for(let node=0;node<60;node++)for(let i=0;i<20;i++){
 const q=streetscape(node,i)
 assert.deepEqual(q,streetscape(node,i))
 for(const [k,v] of Object.entries(q)){
  if(k==='workshop'&&i%3!==1||k==='train'&&i%4!==1||!v)continue
  if(k==='shelter')assert(hubs.includes(i))
  assert(expected.has(v),v);assert.equal(Number(v.split('-')[1])%10,node%10)
  actual.add(v)
 }
}
assert.deepEqual(actual,expected)
const ng=JSON.parse(readFileSync('proof/candidate.json'))
assert.equal(ng.glbs,2670)
writeFileSync('proof/v43/boroughs.json',JSON.stringify({build:ng.game,checked:1200,wards:60,boroughs:10,reachable:actual.size,families:families.map(q=>Object.keys(q.files).length)}))
console.log('PASS 300 new district models addressable at 1,200 deterministic block positions')
