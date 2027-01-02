// Full 40.8 km route uses only input decisions. Spawn / storage probes use
// independent games copied from checkpoints reached by that run.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {control} from '../61/drive.mjs'
import {makeRun} from '../../src/sim.mjs'
import {courseRoof,fresh,neutral,pause,settle,supported} from '../../src/rules.mjs'
import {metres,sectionAt} from '../../src/circuit.mjs'
import {levelOf,onward,levels,checkpoint,archZ,position,wardAt} from '../../src/campaign.mjs'
import {cityPause,cityResult} from '../../src/city-screen.mjs'
import {cityProgress,exitLabel} from '../../src/city-progress.mjs'
import {hubs,navigate,selectExit,validCity,newCity} from '../../src/city-state.mjs'
import {freezeRun,hydrateRun,vault} from '../../src/city-save.mjs'
import {hash} from '../../.agent/skydash-kit/common.mjs'
const slot='skydash.city.v4',today='2027-01-01'
function disk(){
 const rows=new Map()
 return {setItem:(k,v)=>rows.set(k,v),getItem:k=>rows.get(k)??null}
}
const store=disk(),save=vault(store)
const start=(memory,rc=null,circuit=true)=>makeRun(rc?.kit??checkpoint(memory)?.kit??1,'city',today,undefined,{linear:true,circuit,memory,resume:rc})
const cap=process.env.CAPTURE
if(cap)fs.mkdirSync(cap,{recursive:true})
function fixture(name,g){
 if(cap)fs.writeFileSync(cap+'/'+name+'.json',JSON.stringify({memory:g.s.town.memory,run:freezeRun(g.s),revision:3}))
}
const order=Array.from({length:60},(_,i)=>i%6*10+Math.floor(i/6))
assert.equal(levels,60);assert.deepEqual(order.map(levelOf),order.map((_,i)=>i+1))
assert.deepEqual(order.map((_,i)=>wardAt(i+1)),order)
const g=start(save.memory),{s}=g,t=s.town,m=t.memory
assert.equal(t.node,0);assert.equal(t.linear,true)
const report={build:hash('index.html'),entries:[],checkpoints:[],suspensions:0,classic:0,restores:0,legacy:0}
const ids=new Set()
let last=null,previous=metres(s),actualCrash,wait,immobile
function testPad(state,classic){
 const m=state.memory,p=checkpoint(m),resume=start(m,null,!classic),a=resume.s
 assert.equal(a.town.node,p.node)
 assert.equal(a.z,archZ(p.roof))
 assert.equal(a.town.length,p.length)
 assert.equal(a.town.crossings,p.crossings)
 assert.equal(a.kit,p.kit)
 assert.equal(a.vz,0)
 if(!classic)assert.equal(a.circuit.completed,Math.floor(metres(a)/500))
 const r=courseRoof(a,Math.floor(a.z/34))
 assert(supported(a,r,0,a.z),JSON.stringify({p,classic,z:a.z,r:r.i}))
 resume.frame(.25)
 assert(!a.restart&&!a.fall&&!a.ended&&Number.isFinite(a.y),JSON.stringify({p,classic,reason:a.fail}))
 if(classic)report.classic++
 else report.restores++
}
function inspect(){
 const p=checkpoint(m),level=levelOf(t.node)
 assert.equal(p.node,t.node);assert.equal(p.crossings,t.crossings)
 assert.equal(t.node,order[t.crossings%60])
 assert.equal(t.length,680*t.crossings)
 assert(t.exits.every(n=>n===onward(t.node)))
 assert.equal(t.exit,1);assert.equal(t.preferred,null);assert.equal(t.trail.length,0)
 if(p.roof===-1){
  report.entries.push({level,node:t.node,distance:metres(s),tick:s.tick})
  if(t.crossings>0)assert(s.vz>0)
  if(level===60)fixture('level60',g)
  if(t.crossings%10===0)console.log('Level',level,'at',t.length,'m, rescues',m.total)
  if(t.crossings===60)return
  assert.match(exitLabel(cityProgress(m),t),/NEXT|FINISH/)
  pause(s)
  assert(!selectExit(s,2))
  assert(!navigate(s,onward(t.node),()=>fresh(1,'city',today)))
  assert(!navigate(s,t.node===0?9:0,()=>fresh(1,'city',today),true))
  assert.doesNotMatch(cityPause(s,save),/data-action="(?:turn|travel|place)/)
  pause(s)
 }else report.checkpoints.push([level,p.roof])
 const d=vault(store)
 assert.deepEqual(d.memory.checkpoint,p)
 assert(d.run)
 if(p.roof===-1){
  const b=start(d.memory,hydrateRun(d.run)).s
  assert.deepEqual([b.town.node,b.active,b.z,b.vz,b.score,b.safe,b.town.length],[t.node,s.active,s.z,s.vz,s.score,s.safe,t.length])
  assert.deepEqual(b.circuit,s.circuit)
  report.suspensions++
 }
 testPad({memory:structuredClone(d.memory)},false)
 testPad({memory:structuredClone(d.memory)},true)
}
for(let frame=0;frame<510000;frame++){
 if(t.save){assert(save.commit(s));assert(validCity(m))}
 if(last!==m.checkpoint){last=m.checkpoint;inspect()}
 if(t.crossings===60)break
 if(t.node===59&&s.z>665&&!wait){fixture('finish',g);wait=true}
 if(levelOf(t.node)===2&&s.z>34&&!actualCrash){actualCrash=store.getItem(slot);fixture('second',g)}
 if(levelOf(t.node)===1&&s.z>674&&!immobile){fixture('seam',g);immobile=true}
 ids.add(sectionAt(metres(s)).profile.id)
 Object.assign(g.input,control(s,courseRoof(s,Math.floor(s.z/34))))
 g.frame(1/60);s.events.length=0
 assert(!s.ended&&!s.restart,'Unexpected failure '+s.fail+' on '+t.node+' at '+s.z)
 assert(metres(s)>=previous&&metres(s)-previous<.75,JSON.stringify([previous,metres(s),s.tick]))
 previous=metres(s)
}
assert.equal(ids.size,20);assert.equal(t.crossings,60)
assert.equal(t.loops,1);assert.equal(t.node,0);assert.equal(m.checkpoint.loops,1)
assert.equal(m.seen.length,60);assert.equal(cityProgress(m).settled,60)
assert.equal(s.safe,m.total);assert.equal(report.suspensions,60)
assert.deepEqual(report.checkpoints,order.flatMap((_,i)=>hubs.map(r=>[i+1,r])))
assert.match(s.notice,/60 levels cleared/)
assert.equal(position(vault(store).memory).loops,1)
Object.assign(report,{meters:metres(s),profiles:ids.size,residents:m.total,settled:cityProgress(m).settled,loops:t.loops,ticks:s.tick})
// Both steering directions before a seam must keep the only scheduled exit.
for(const key of ['left','right']){
 const probe=start(structuredClone(m),hydrateRun(JSON.parse(JSON.stringify(freezeRun(s)))))
 assert(!navigate(probe.s,10,()=>fresh(1,'city',today)))
 for(let i=0;i<8;i++){probe.input.down=1;probe.input[key]=1;probe.frame(1/60)}
 assert.equal(probe.s.town.node,0)
}
// A playable second-level save must survive closing during the death animation.
const d=disk()
d.setItem(slot,actualCrash)
const first=vault(d),bad=start(first.memory,hydrateRun(first.run)),a=bad.s
assert.equal(a.town.node,10)
Object.assign(bad.input,neutral(),{up:1,right:1})
let retired=false
for(let i=0;i<2000&&!a.ended;i++){
 bad.frame(1/60)
 if(a.restart&&!retired){
  assert(first.commit(a,false));retired=true
  const during=vault(d)
  assert(!during.run);assert.equal(checkpoint(during.memory).node,10)
 }else if(a.town.save&&!a.restart)assert(first.commit(a))
}
assert(a.ended&&retired);assert(settle(a,{}));assert(first.commit(a,false))
const after=vault(d),restored=start(after.memory)
assert.equal(position(after.memory).node,10);assert.equal(restored.s.z,archZ(after.memory.checkpoint.roof))
assert.equal(after.memory.total,a.town.memory.total);assert(after.memory.total>0)
assert.match(cityResult(a),/Level 2 \/ 60/)
report.fall={reason:a.fail,resumed:restored.s.z,level:levelOf(restored.s.town.node),residents:after.memory.total}
assert(first.commit(restored.s))
d.setItem(slot,'bad JSON')
const recovered=vault(d)
assert(recovered.recovered&&recovered.memory.total===after.memory.total)
assert.equal(position(recovered.memory,recovered.run).node,10)
// v4 layouts can have a chosen exit, a back trail and no linear metadata.
for(const node of order){
 const old=makeRun(1,'city',today,undefined,{node,circuit:true}),q=old.s
 q.town.preferred=0;q.town.exit=0;q.town.trail=[(node+59)%60]
 old.input.up=1;old.frame(.3)
 const snap=JSON.parse(JSON.stringify(freezeRun(q))),previous=structuredClone(q.town.memory)
 const rc=start(previous,hydrateRun(snap)).s
 assert.equal(rc.z,q.z);assert.equal(rc.town.node,node);assert.equal(rc.town.exit,1)
 assert.equal(rc.town.preferred,null);assert.deepEqual(rc.town.trail,[])
 assert.deepEqual(rc.circuit,q.circuit)
 assert.deepEqual(rc.town.exits,Array(3).fill(onward(node)))
 const retired=start(q.town.memory).s
 assert.equal(retired.town.node,node);assert.equal(retired.town.length,(levelOf(node)-1)*680)
 report.legacy++
}
const conflict=disk(),a1=vault(conflict),a2=vault(conflict)
assert(a1.commit(start(a1.memory).s));assert(!a2.commit(start(a2.memory).s)&&a2.conflict)
const session=vault(null),live=start(session.memory)
assert(!session.commit(live.s)&&session.offline&&session.run)
assert.equal(checkpoint({...newCity(),checkpoint:{node:60}}),null)
const invalid=disk()
invalid.setItem(slot,JSON.stringify({revision:4,memory:{...after.memory,checkpoint:{node:8,roof:17}},run:{}}))
assert.equal(vault(invalid).memory.total,after.memory.total);assert(!checkpoint(vault(invalid).memory))
console.log('Traversed',report.meters,'m. Restores',report.restores,'classic',report.classic,'legacy',report.legacy,report.fall)
fs.writeFileSync('proof/linear/campaign.json',JSON.stringify(report,null,2)+'\n')
