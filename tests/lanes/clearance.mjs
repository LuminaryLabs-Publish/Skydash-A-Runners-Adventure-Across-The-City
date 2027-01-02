// Coverage for generated layouts and isolated contact fixtures. Full playable
// runs use tests/linear/campaign.mjs and tests/61/drive.mjs without pose edits.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Group,Object3D} from 'three'
import {makeRun} from '../../src/sim.mjs'
import {courseRoof,neutral} from '../../src/rules.mjs'
import {support} from '../../src/crossings.mjs'
import {Circuit} from '../../src/profiles.mjs'
import {newCity} from '../../src/city-state.mjs'
import {wardAt} from '../../src/campaign.mjs'
import {freezeRun,hydrateRun} from '../../src/city-save.mjs'
import {laneNotice,shutterContact} from '../../src/closures.mjs'
import {circuitView} from '../../src/circuit-view.mjs'
import {streetsAbove} from '../../src/skyline-view.mjs'
import {hash} from '../../.agent/skydash-kit/common.mjs'
const day='2027-01-01',spec=Circuit.closures
const report={build:hash('index.html'),windows:0,lanes:[0,0,0],layouts:0,hardStops:0,clear:0,
 retries:0,reloads:0,approaches:0,bridges:0,openWidth:spec.opening,margin:spec.shoulder,maxFour:0,maxWithPreview:0,abilities:0}
const copy=x=>JSON.parse(JSON.stringify(x))
const city=(options={})=>makeRun(1,'city',day,undefined,{circuit:true,linear:true,...options})
const rows=(s,k=0)=>Array.from({length:20},(_,i)=>courseRoof(s,k*20+i))
const key=rr=>rr.filter(r=>r.closure).map(r=>[r.i,r.closure.lane])
const signatures=new Set()
const near=(a,b)=>assert(Math.abs(a-b)<1e-5,[a,b])
function inspect(s,roofs){
 const list=roofs.filter(r=>r.closure)
 assert(list.length===2||list.length===3)
 let prev=-2,last=0
 for(const r of list){
  const g=r.closure
  assert(!r.gate&&!r.bonus&&!r.station&&r.i%20>=1&&r.i%20<18)
  assert(r.i-prev>=3&&g.lane!==last)
  prev=r.i;last=g.lane
  report.lanes[1+g.lane]++
  assert.equal(laneNotice({z:g.z-spec.warning-.005},r),'')
  assert(laneNotice({z:g.z-spec.warning},r).includes('NEXT'))
  assert(laneNotice({z:g.front},r).includes('OPEN'))
  assert.equal(laneNotice({z:g.back+.01},r),'')
  const panel=spec.depth/2+spec.shoulder
  near(g.front,g.z-panel);near(g.back,g.z+panel)
  for(const side of [-1,1]){
   for(const zp of [g.front-.03,g.back+.03]){
    const roof=r.city.surfaces.find(q=>q.kind==='roof'&&q.side===side&&q.z>r.base+15)
    let h=g.y
    for(let v=0;v<=Math.abs(roof.x);v+=.125){
     const a=support(s,r,v*side,zp)
     assert(a&&Math.abs(a.y-h)<.39,'disconnected lateral approach '+r.i)
     h=a.y
    }
    report.bridges++
   }
   // Probe either shoulder inside and outside the opening, including
   // a whole-tick sweep through both faces and reverse approach.
   for(const dir of [1,-1])for(const delta of [-.01,.01]){
    const x=g.x+side*(g.clear+delta)
    const p={x,z:g.z+dir*2,vz:dir*21,vx:3,rope:{},kick:1,dash:1}
    shutterContact(p,g,x,g.z-dir*2)
    if(delta>0){near(p.z,dir>0?g.front:g.back);assert.equal(p.vz,0);assert.equal(p.vx,3);report.hardStops++}
    else{near(p.z,g.z+dir*2);assert.equal(p.vz,dir*21);report.clear++}
   }
  }
  report.windows++
 }
 report.layouts++
 return key(roofs)
}
function render(s,rr){
 const count=[]
 for(const r of rr){
  const group=new Group(),place=()=>new Object3D()
  const box=()=>{const m=place();group.add(m);return m}
  streetsAbove(s,r,box,place)
  const track=circuitView(s,r,box,place)
  count.push(group.children.length)
  if(!r.closure)continue
  const g=r.closure
  track({z:g.front,broken:new Map()},0,false)
  const bases=group.children.map(o=>o.matrix.elements).filter(m=>Math.abs(m[14]+g.z)<1e-5&&Math.abs(m[5]-2.62)<1e-5)
  assert.equal(bases.length,2)
  near(bases[1][12]-bases[0][12]-(bases[0][0]+bases[1][0])/2,spec.opening)
  near(bases[0][13]-bases[0][5]/2,g.y)
  for(const dz of [0,1,4,-1]){
   track({z:g.back+dz,broken:new Map()},0,false)
   for(const o of group.children)if(o.visible)assert(o.matrix.elements.every(Number.isFinite))
  }
  report.approaches++
 }
 return count
}
const counts=[]
for(let k=0;k<60;k++){
 const memory=newCity(),node=wardAt(k+1)
 memory.seen=[node]
 memory.checkpoint={node,roof:-1,length:k*680,crossings:k,loops:0,kit:1,laneSeed:1234}
 const {s}=city({memory}),rr=rows(s),pattern=inspect(s,rr)
 counts.push(...render(s,rr))
 const snap=copy(freezeRun(s))
 s.regions.clear()
 assert.deepEqual(key(rows(s)),pattern)
 const restored=city({memory:copy(memory),resume:hydrateRun(snap)})
 assert.deepEqual(key(rows(restored.s)),pattern);report.reloads++
 for(const i of [0,4,8,12,16,19]){
  const m=copy(memory);m.checkpoint.roof=i
  const retry=city({memory:m,laneSeed:111222}).s
  assert.deepEqual(key(rows(retry)),pattern)
  assert(!courseRoof(retry,i).closure);report.retries++
 }
}
const maxPreview=Math.max(...counts.filter((v,i)=>i%20===0))
for(let i=0;i<counts.length;i++)report.maxFour=Math.max(report.maxFour,counts.slice(i,i+4).reduce((a,b)=>a+b,0))
report.maxWithPreview=report.maxFour+maxPreview
assert(report.maxFour<3072&&report.maxWithPreview<4096)
for(let n=0;n<32;n++){
 const {s}=city({laneSeed:n})
 signatures.add(JSON.stringify(inspect(s,rows(s))))
 const q=makeRun(1,'endless',day,undefined,{circuit:true,laneSeed:n}).s
 for(let k=0;k<8;k++){
  q.section=k
  const a=inspect(q,rows(q,k))
  q.regions.clear()
  assert.deepEqual(key(rows(q,k)),a)
 }
}
assert(signatures.size>=12);report.uniqueFirstLevels=signatures.size
for(const s of [city({circuit:false}).s,city({linear:false}).s,makeRun(1,'endless').s])assert(!key(rows(s)).length)
// A pre-update suspension stays unobstructed in the current ward.
const orig=city(),snap=copy(freezeRun(orig.s))
delete snap.town.laneSeed
delete orig.s.town.memory.checkpoint.laneSeed
const old=city({memory:orig.s.town.memory,resume:hydrateRun(snap)})
assert.equal(key(rows(old.s)).length,0)
// Fixed-step, isolated contacts include both outer returns, each ability,
// straight runs, a jump, and a slide. All exits require player steering.
for(const seed of [6,14])for(const x of [-14,0,14])for(let k=0;k<8;k++){
 const game=city({laneSeed:seed}),{s,input}=game,r=courseRoof(s,1),g=r.closure
 const z=g.front-2.1,floor=support(s,r,x,z)
 assert(floor)
 Object.assign(s,{kit:k%5,x,y:floor.y,z,vz:10,entered:new Map(),surface:floor.kind})
 input.up=1
 if(k===0||k===1||k===6)input.jump=true
 if(k===7)input.slide=true
 for(let j=0;j<92;j++){
  if(j===5&&k<5)input.act=true
  game.frame(1/60);s.events.length=0
  assert(s.z<=g.front+.000001&&!s.restart&&!s.ended)
 }
 near(s.z,g.front)
 if(k<5){assert(s.stats.uses>0,'power '+k);report.abilities++}
 for(let j=0;j<270&&s.z<g.back+.3;j++){
  const dx=g.x-s.x
  Object.assign(input,neutral(),{up:1,left:+(dx<-.55),right:+(dx>.55)})
  game.frame(1/60)
  assert(!s.restart&&!s.ended)
  if(s.z>g.front&&s.z<g.back)assert(Math.abs(s.x-g.x)<=g.clear+.000001)
 }
 assert(s.z>g.back)
 report.contacts=(report.contacts||0)+1
}
console.log(report)
fs.writeFileSync('proof/lanes/clearance.json',JSON.stringify(report,null,2)+'\n')
