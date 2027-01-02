import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {makeRun} from '../../src/sim.mjs'
import {Circuit} from '../../src/profiles.mjs'
import {compile} from '../../kit/runbook.mjs'
import {courseRoof,pause,neutral,recover,fresh} from '../../src/rules.mjs'
import {hydrateRun,freezeRun,vault} from '../../src/city-save.mjs'
import {routeChoice,selectExit} from '../../src/city-state.mjs'
import {sectionAt,metres,lapLength,wave,fallDepth,phaseAt,ferry} from '../../src/circuit.mjs'
import {rotor,support} from '../../src/crossings.mjs'
const game=(options={},course='city')=>makeRun(0,course,'2027-01-01',undefined,{circuit:true,...options})
const output={factory:0,blocks:0,joins:0,riders:0,restored:0,wardTurns:0,arrivals:0,pulses:0,coverage:{}}
const a=await compile(false),b=await compile(false)
assert.deepEqual(a,b)
assert.deepEqual(a.stamp,JSON.parse(readFileSync('kit/runbook-receipt.json')))
assert.deepEqual(Circuit,a.state.Circuit)
assert.equal(Circuit.legs.length,20)
assert.equal(lapLength,10000)
assert(Object.isFrozen(Circuit.legs[1].beats))
for(const [i,p] of Circuit.legs.entries()){
 const doc=JSON.parse(readFileSync('kit/circuit/'+p.id+'.nexus'))
 assert.deepEqual(p,doc.profile);output.factory++
 const lo=i*500
 assert.equal(sectionAt(lo).profile.id,p.id)
 assert.equal(sectionAt(lo+499.999).profile.id,p.id)
 assert.equal(sectionAt(lo+500).profile.id,p.next)
 for(const delta of [-.01,0,.01])assert(Math.abs(sectionAt(lo+500+delta).fraction-.5)<.001)
}
assert(recover('{}').circuit)
assert.equal(recover('{"circuit":false}').circuit,false)
for(const mode of ['escape','daily','shift'])assert(!game({},mode).s.circuit)
const check=(s,r)=>{
 const c=r.circuit
 assert(c&&r.sky)
 output.blocks++
 assert.equal(sectionAt(metres(s,r.base+15.5)).profile.id,c.p.id)
 assert(c.spans.length||c.rides.length)
 assert.equal(r.people.length,new Set(r.people.map(x=>x.key)).size)
 for(const person of r.people){
  const foot=support(s,r,person.x,person.z,person.y+.06,.01)
  assert(foot&&Math.abs(foot.y-person.y)<.08,JSON.stringify([r.i,c.beat,person,foot?.kind,foot?.y]))
 }
 for(const q of c.spans){
  assert(q.w>=1.35&&q.d>.8,JSON.stringify([c.p.name,c.beat,q]))
  for(const field of ['w','d','slope','pitch','x','y','z'])assert(Number.isFinite(q[field]))
  const top=support(s,r,q.x,q.z,q.y+.04)
  assert(top&&Math.abs(top.y-q.y)<.05,[c.beat,q.key,q.x,q.y,top?.y])
  if(q.fragile!==undefined){
   s.broken.set(r.i,s.time)
   assert.equal(fallDepth(s,r,q),0)
   assert(fallDepth(s,r,q,s.time+5)>=20)
   assert.notEqual(support(s,r,q.x,q.z,Infinity,0,s.time+5)?.key,q.key)
   s.broken.delete(r.i)
  }
 }
 for(const ride of c.rides){
  for(let n=0;n<8;n++){
   const t=n*ride.period/8,d=ferry(ride,t)
   const top=support(s,r,d.x,d.z,d.y+.03,.002,t)
   assert.equal(top?.key,ride.key,c.beat+' '+ride.key)
   output.riders++
  }
  if(ride.kind==='heli'){
   const d=ferry(ride,s.time)
   assert(!rotor(s,r,d))
   assert(rotor(s,r,{x:d.x+d.side*3.38,z:d.z,y:d.y+1}))
  }
 }
 if(['grid','press'].includes(c.beat)){
  const states=new Set(Array.from({length:90},(_,i)=>wave(c,i/20)))
  assert.equal(states.size,3);output.pulses++
 }
 if(c.beat==='beacon'&&c.p.lit)assert(phaseAt(c,s.time)>=0)
 for(const x of [0,-2,2,-5,5])for(const u of [0,34]){
  const slab=support(s,r,x,r.base+u,Infinity,1e-7)
  assert(slab&&Math.abs(slab.y-(r.y+(u?r.rise:0)))<.01)
  output.joins++
 }
 output.coverage[c.beat]=(output.coverage[c.beat]||0)+1
}
for(let i=0;i<60;i++){
 const {s}=game({node:i})
 s.town.length=i*680
 for(let j=0;j<20;j++)check(s,courseRoof(s,j))
}
const endless=game({},'endless').s
for(let i=0;i<300;i++){
 endless.section=Math.floor(i/20)
 check(endless,courseRoof(endless,i))
 assert(endless.regions.size<=3)
}
for(const beat of new Set(Circuit.legs.flatMap(p=>p.beats)))assert(output.coverage[beat],beat)
// Suspended classic data cannot move an existing collider before arrival.
for(const legacy of [false,undefined]){
 const old=game({circuit:legacy})
 for(let i=0;i<27;i++)old.frame(1/60)
 const file=JSON.parse(JSON.stringify(freezeRun(old.s)))
 const g=game({resume:hydrateRun(file),memory:old.s.town.memory}),s=g.s
 assert(!courseRoof(s,1).circuit)
 assert.equal(s.tick,27)
 s.z=679;routeChoice(s,neutral(),()=>fresh(0,'city'))
 assert.equal(!!courseRoof(s,1).circuit,legacy===undefined)
 output.arrivals++
}
for(const exit of [0,1,2]){
 const {s}=game()
 pause(s);selectExit(s,exit);pause(s)
 const node=s.town.exits[exit]
 Object.assign(s,{x:1,z:680,vx:.5,vz:10.4,y:1.63,vy:-1.4,trick:true,brace:9,flip:18,cd:44,pulse:10,link:3})
 routeChoice(s,neutral(),()=>fresh(0,'city'))
 assert.equal(s.town.node,node)
 for(const [k,v] of Object.entries({x:1,z:0,vx:.5,vz:10.4,y:1.63,vy:-1.4,trick:true,brace:9,flip:18,cd:44,pulse:10,link:3}))assert.equal(s[k],v,k)
 assert.equal(metres(s),680)
 assert.equal(courseRoof(s,0).circuit.p.id,'steelworks')
 output.wardTurns++
}
if(process.env.CAPTURE)for(let number=1;number<=20;number++){
 const file=readFileSync(process.env.CAPTURE+'/seam'+number+'.json','utf8')
 const table=new Map([['skydash.city.v4',file]])
 const slot=vault({getItem:id=>table.get(id)??null,setItem:(id,v)=>table.set(id,v)})
 assert(slot.run)
 const resume=hydrateRun(slot.run)
 assert.equal(resume.circuit.completed,number-1)
 const g=game({resume,memory:slot.memory})
 const s=g.s,pre=metres(s),before=s.tick
 assert(pre<number*500&&pre>number*500-1.1)
 pause(s);g.frame(1);assert.equal(s.tick,before);assert(slot.commit(s))
 pause(s);g.input.up=1;g.frame(.18)
 assert.equal(s.circuit.completed,number,'section '+number)
 const bad=freezeRun(s);bad.circuit={version:77};assert(!hydrateRun(bad))
 output.restored++
}
writeFileSync('proof/v61/contracts.json',JSON.stringify(output,null,2)+'\n')
console.log(output)
