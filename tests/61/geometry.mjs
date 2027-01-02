// Exercise both the kit's existing roof solids and the circuit's moving pieces
// at several phases, including a reduced-motion frame and a falling bridge.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {Group,Object3D} from 'three'
import {makeRun} from '../../src/sim.mjs'
import {courseRoof} from '../../src/rules.mjs'
import {streetsAbove} from '../../src/skyline-view.mjs'
import {circuitView} from '../../src/circuit-view.mjs'
const counts=[],report={wards:60,blocks:0,transforms:0,phases:0,maxFour:0,maxFourWithApproach:0,errors:0}
const volumes=[[0,0],[12,.31],[17.01,.78],[23,1.76],[33.8,5]]
for(let node=0;node<60;node++){
 const {s}=makeRun(0,'city',undefined,undefined,{circuit:true,node})
 s.town.length=node*680
 for(let j=0;j<20;j++){
  const r=courseRoof(s,j)
  const g=new Group()
  g.matrixAutoUpdate=false
  g.matrix.set(1,0,-r.bend,r.origin,0,1,0,0,0,0,1,0,0,0,0,1)
  const place=()=>new Object3D(),box=()=>{const p=place();g.add(p);return p}
  const {trim}=streetsAbove(s,r,box,place)
  const animate=circuitView(s,r,box,place)
  counts.push(g.children.length)
  report.blocks++
  if(r.circuit.spans.some(q=>q.fragile!==undefined))s.broken.set(r.i,0)
  for(const [z,t] of volumes){
   trim(r.base+z,r.y)
   animate(s,t,t===1.76)
   g.updateMatrixWorld(true)
   const seen=new Set()
   for(const o of g.children){
    if(!o.visible)continue
    const e=o.matrixWorld.elements
    assert(e[0]>0&&e[5]>0&&e[10]>0&&e.every(Number.isFinite),[node,j,z,r.circuit.beat,e])
    const k=[0,4,5,8,9,10,12,13,14].map(a=>Math.round(1e5*e[a])).join(',')
    if(seen.has(k)){
     if(report.errors<4)console.error('Duplicate',node,j,z,r.circuit.beat,k)
     report.errors++
    }
    seen.add(k)
    report.transforms++
   }
   report.phases++
  }
 }
}
const sum=a=>a.reduce((acc,v)=>acc+v,0)
report.maxFour=Math.max(...counts.map((_,i)=>sum(counts.slice(i,i+4))))
report.maxFourWithApproach=report.maxFour+Math.max(...counts.filter((_,i)=>i%20===0))
console.log(report)
assert.equal(report.errors,0)
assert(report.maxFour<3072&&report.maxFourWithApproach<4096)
writeFileSync('proof/v61/geometry.json',JSON.stringify(report,null,2)+'\n')
