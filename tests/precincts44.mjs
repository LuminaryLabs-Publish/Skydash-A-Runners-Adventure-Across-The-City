import fs from 'node:fs'
import assert from 'node:assert/strict'
import {precinct,panelSet} from '../src/precinct.mjs'
import {hubs} from '../src/city-state.mjs'
import {railSection,carPitch,bodyHalf} from '../src/metropolis.mjs'
import {rotorRate} from '../src/city-view.mjs'
const get=f=>JSON.parse(fs.readFileSync(f))
const expected=new Set(Object.values(get('kit/precincts-receipt.json').outputs.state).flatMap(s=>Object.keys(s.files)))
const seen=new Set(),layouts=new Set()
let placements=0,cases=0
for(let node=0;node<60;node++)for(let block=0;block<20;block++){
 const q=precinct(node,block)
 assert.deepEqual(precinct(node,block),q)
 if(q.home)assert(hubs.includes(block))
 if(q.marker)assert.equal(block%2,0)
 if(q.car)assert.equal(block%4,1)
 for(const k of Object.values(q))if(k){assert(expected.has(k),k);seen.add(k);placements++}
 for(const d of [-1,1]){
  const profile=panelSet(node,block,d)
  if(!profile)continue
  layouts.add(JSON.stringify(profile))
  for(const [x,y,z,w,h,depth,tint,tilt] of profile){
   const r=(Math.abs(Math.sin(tilt))*h+Math.abs(Math.cos(tilt))*depth)/2
   assert(z-r>5.3999&&z+r<20.8001&&x-w/2>=6.44)
   assert(w*h*depth>0&&tint>=0&&tint<=0xffffff)
   if(tilt)assert((y-2.208)*tilt>0)
  }
 }
}
assert.equal(seen.size,300)
assert.deepEqual(seen,expected)
assert.equal(layouts.size,40)
assert(Math.abs(carPitch-2*bodyHalf-.46)<1e-7)
for(let t=0;t<480;t++)for(const direction of [-1,1]){
 const spans=[]
 for(let i=0;i<8;i++){
  const z=((carPitch*i+direction*t*9/60)%72+72)%72-6
  const pair=railSection(z)
  if(!pair)continue
  const [mid,d]=pair
  assert(mid-d/2>.5999&&mid+d/2<22.4001&&d>.01)
  spans.push([mid-d/2,mid+d/2])
 }
 spans.sort((a,b)=>a[0]-b[0])
 assert(spans.length>=3)
 for(let i=1;i<spans.length;i++){
  assert(Math.abs(spans[i][0]-spans[i-1][1]-.46)<1e-6)
  assert(spans[i][0]<=22.386&&spans[i-1][1]>=.614)
  cases++
 }
}
assert(rotorRate>0&&rotorRate<14)
const report={build:get('proof/candidate.json').game,models:seen.size,addresses:1200,layouts:layouts.size,activeSites:placements,gapsTested:cases,rotorRate}
console.log('PASS',report)
fs.writeFileSync('proof/v44/sites.json',JSON.stringify(report,null,2))
