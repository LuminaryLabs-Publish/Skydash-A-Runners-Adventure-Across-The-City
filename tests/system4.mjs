import assert from 'node:assert/strict'
import fs from 'node:fs'
import {makeRun} from '../src/sim.mjs'
import {courseRoof,neutral,fresh,pause,supported} from '../src/rules.mjs'
import {freezeRun,hydrateRun,vault} from '../src/city-save.mjs'
import {newCity,validCity,exits,has,navigate,routeChoice,hubs,jobAt} from '../src/city-state.mjs'
import {transit,clock} from '../src/city-screen.mjs'
import {houseIndex,designs,walkingPose} from '../src/city-detail.mjs'
import {driver} from './endure4.mjs'
const boot=(node=0,plan=0,memory=newCity(),more={})=>makeRun(plan,'city',undefined,undefined,{node,plan,memory,...more})
const results={},id=new Set()
for(let node=0;node<60;node++){
 const a=boot(node),b=boot(node),s=a.s
 assert.equal(s.seed,b.s.seed);id.add(s.seed)
 assert.equal(new Set(exits(s.town)).size,3)
 assert.equal(courseRoof(s,19).exit,'bridge')
 for(let i=0;i<20;i++){
  const r=courseRoof(s,i),q=courseRoof(b.s,i)
  assert.deepEqual([r.main,r.path.id,r.exit,r.side,r.origin,r.bend],[q.main,q.path.id,q.exit,q.side,q.origin,q.bend])
  assert.equal(r.station,hubs.includes(i))
  if(i===19)for(const x of [-4.5,0,4.5])assert.equal(supported(s,r,x,677),true)
 }
}
assert.equal(id.size,60);results.topology={seedCount:id.size,pairs:1200,exits:180}
const actual=new Set()
for(let node=0;node<60;node++)for(let i=0;i<20;i++){
 const d=designs(node,i)
 for(let k=0;k<d.length;k++){
  if(k===5&&i%3||k===7&&!hubs.includes(i))continue
  actual.add(d[k].join('-'))
 }
 if(hubs.includes(i))for(let plan=0;plan<5;plan++){
  const num=houseIndex(node,i,plan);assert.equal(num%5,plan)
  actual.add('house-'+num)
 }
}
const jobs=['ward','vista','house','works','metro','locals','crown','market','horizon']
const all=jobs.flatMap(k=>Object.keys(JSON.parse(fs.readFileSync('proof/'+k+'.json'))))
assert.equal(all.length,700);assert.ok(all.every(k=>actual.has(k)),'unaddressed '+all.filter(k=>!actual.has(k)).slice(0,20))
results.newAssetsAddressable=all.length
const rows=[]
for(let plan=0;plan<5;plan++){
 const a=boot(0,plan),s=a.s,m=s.town.memory
 const go=driver()
 for(let tick=0;tick<430&&s.z<24.08;tick++){go(s,a.input);a.frame(1/60)}
 a.input.up=0;assert.ok(s.town.walk.length>0)
 const w=s.town.walk[0],q=walkingPose(w,w.start+38+w.delay,1)
 assert.ok(Math.abs(q.x-w.side*5.31)<1e-6&&q.z>w.to)
 assert.ok(!m.total)
 const shot=JSON.parse(JSON.stringify(freezeRun(s))),copy=JSON.parse(JSON.stringify(m))
 const b=boot(0,plan,copy,{resume:hydrateRun(shot)})
 a.frame(1.8);b.frame(1.8)
 assert.deepEqual(m,copy)
 assert.equal(m.total,3);assert.equal(m.homes[0].job,plan)
 assert.ok(validCity(m));assert.equal(m.open[0],1<<plan)
 const back=boot(0,(plan+1)%5,m).s
 assert.equal(jobAt(back.town,0),plan)
 assert.equal(jobAt(back.town,4),(plan+1)%5)
 assert.equal(courseRoof(back,1).exit,plan===0?'bridge':'gap')
 if(plan===1)assert.ok(courseRoof(back,1).city.rides.find(x=>x.kind==='lift'))
 if(plan===2)assert.ok(courseRoof(back,2).city.rides.find(x=>x.kind==='train'))
 if(plan===3)assert.ok(courseRoof(back,3).city.rides.find(x=>x.kind==='heli'))
 if(plan===4){
  s.stranded.set(9,{skin:3,x:0,y:0,z:14,after:1});a.frame(.02)
  assert.equal(s.stranded.size,0);assert.equal(s.town.walk.length,1)
  a.frame(1);assert.equal(m.total,4)
 }
 assert.ok(transit(s).includes('travel9'))
 assert.equal(transit(s).includes('>Rail ·'),plan===2);assert.equal(transit(s).includes('>Fly ·'),plan===3)
 pause(s);const active=s.active;a.frame(200);assert.equal(s.active,active);assert.equal(s.mode,'pause')
 pause(s)
 const up=()=>fresh(s.kit,'city',s.day)
 assert.ok(navigate(s,9,up));assert.ok(!has(s.town,plan))
 s.z=.52;routeChoice(s,{down:1},up)
 assert.equal(s.town.node,0);assert.ok(has(s.town,plan));assert.equal(s.safe,plan===4?4:3)
 rows.push({plan,n:m.total,systems:m.open[0]})
}
results.projects=rows
const choices=[]
for(const [x,target] of [[-4.5,9],[0,10],[4.5,1]]){
 const {s}=boot(),q=()=>fresh(0,'city',s.day)
 s.z=674;s.x=x;routeChoice(s,neutral(),q);s.z=679;routeChoice(s,neutral(),q)
 assert.equal(s.town.node,target);assert.equal(s.meters,680);choices.push(target)
}
results.steering=choices
const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}
const stale=vault(storage),latest=vault(storage)
const r=boot();assert.ok(latest.commit(r.s));assert.ok(!stale.commit(boot(2).s));assert.ok(stale.conflict)
assert.deepEqual(vault(storage).memory.seen,[0])
const d=JSON.parse(db.get('skydash.city.v4'));d.run.history=new Array(851)
db.set('skydash.city.v4',JSON.stringify(d));assert.equal(vault(storage).run,null)
assert.equal(clock(216000),'1:00:00');assert.equal(clock(864000),'4:00:00')
results.storage='Stale writer refused. Invalid snapshot discarded. Mid-admission resume matches the original.'
fs.writeFileSync('proof/v4/system.json',JSON.stringify(results,null,2))
console.log('PASS',JSON.stringify(results))
