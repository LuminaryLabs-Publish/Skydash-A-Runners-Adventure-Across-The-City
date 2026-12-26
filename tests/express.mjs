import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {fresh,advance,pause,neutral,freshSave,recover,settle,followers,courseRoof,supported} from '../src/rules.mjs'
import {personal,mission,replay,daily,dateKey,weather,looks} from '../src/express.mjs'
import {makeRun} from '../src/sim.mjs'
const day='2026-08-14',rows=[],checks=[]
const test=(name,fn)=>{fn();checks.push(name);console.log('PASS',name)}
const read=f=>JSON.parse(fs.readFileSync(f))
for(const mode of ['escape','daily']){
 execFileSync(process.execPath,['tests/route.mjs',mode,day])
 const routes=read('media/v21/'+mode+'.json')
 test(mode+' finishes on all five abilities at three tick intervals',()=>{
  for(const route of routes)for(const span of [1,7,41]){
   const {s,input,frame}=makeRun(route.k,mode,day)
   assert.equal(s.limit,3600)
   let j=0
   for(let t=0;t<s.limit;){
    if(route.moves[j]?.[0]===t){
     const [,move,taps]=route.moves[j++]
     for(const [k,c]of Object.entries({up:'w',left:'a',right:'d',down:'s'}))input[k]=+move.includes(c)
     for(const [k,c]of Object.entries({jump:'j',slide:'c',act:'e'}))if(taps.includes(c))input[k]=true
    }
    const n=Math.min(span,(route.moves[j]?.[0]??s.limit)-t)
    frame(n/60);t+=n
   }
   assert.equal(s.mode,'win');assert.ok(s.lift&&s.safe>=12&&s.stats.rides>=1)
   assert.equal(s.safe,route.outcome.safe);assert.equal(s.score,route.outcome.score);assert.equal(s.xp,route.outcome.xp)
   assert.equal(s.track.length,600);assert.equal(s.active,3600)
   if(route.k===0)assert.ok(s.stats.precision&&s.stats.tricks)
   const p=freshSave(),xp=s.xp
   assert.ok(settle(s,p));assert.ok(!settle(s,p))
   assert.ok(s.grade&&s.personalBest)
   assert.equal(p.xp,xp+(s.contract?100:0))
   const copy=recover(JSON.stringify(p)),next=fresh(route.k,mode,day)
   personal(next,copy);assert.deepEqual(next.ghost,s.track)
   assert.ok(Number.isFinite(replay(next).z))
   if(mode==='daily'){
    const after=fresh(0,mode,'2026-08-15')
    personal(after,copy);assert.equal(after.ghost,null)
   }
   if(span===7)rows.push({mode,kit:route.k,medal:s.grade,mission:mission(s),met:s.contract,score:s.score,safe:s.safe})
  }
 })
}
test('Jump transfers to the opposite wall with directional input grace and focus recovery',()=>{
 for(const side of [1,-1]){
  const s=fresh(),input={...neutral(),up:1,[side>0?'left':'right']:1}
  Object.assign(s,{wall:side,x:side*5.88,y:2.2,h:2.2,z:4,vz:9})
  advance(s,4/60,input);assert.equal(s.wall,side);input.jump=true
  advance(s,46/60,input)
  assert.equal(s.wall,-side);assert.equal(s.stats.transfers,1);assert.ok(s.flow&&s.focus)
  advance(s,.34,input);assert.equal(s.focus,0)
 }
})
test('Falling edge, missed lift, pause lease, defeat and clean restart',()=>{
 const s=fresh(0,'escape'),input=neutral()
 advance(s,1/60,input);pause(s);advance(s,120,input)
 assert.equal(s.active,1);assert.equal(s.track.length,1)
 advance(s,3.68,input)
 assert.ok(!supported(s,courseRoof(s,0),0,1.55)&&s.crashes>0)
 s.safe=s.target
 advance(s,60,input);assert.equal(s.mode,'loss');assert.ok(!s.lift)
 assert.equal(s.active,3600);assert.equal(s.track.length,600)
 const n=fresh(0,'escape');assert.equal(n.active+n.safe+n.chain.length,0)
 assert.ok(!n.lift&&!n.ended&&n.wave<0)
})
test('Course records, one-time rewards and invalid saves',()=>{
 const profile=freshSave()
 for(let i=0;i<2;i++){
  const s=fresh(0,'escape');s.ended=true;s.mode='win';s.stats.rides=1;s.safe=24;s.score=800
  settle(s,profile);assert.equal(s.grade,'Gold');assert.equal(s.score,i?800:1800);assert.equal(profile.xp,100)
 }
 profile.echo=false;const s=fresh(0,'escape');personal(s,profile);assert.equal(s.ghost,null)
 const old=recover('{"xp":731,"kit":1}');assert.equal(old.xp,731);assert.equal(old.kit,1)
 profile.look=45;profile.records.escape.track=Array(602).fill([1,0,0,0,0])
 const safe=recover(JSON.stringify(profile));assert.deepEqual(safe.records,{});assert.equal(safe.look,0)
})
test('All daily IDs, weather batches and roster are reachable',()=>{
 const ids=new Set()
 for(let i=0;i<366;i++){
  const line=daily(dateKey(new Date(Date.UTC(2026,0,i+1))))
  ids.add(line.id)
  assert.equal(line.route.length,18);assert.ok(line.mission[0] in fresh().stats)
 }
 assert.equal(ids.size,366);assert.equal(looks.length,20)
 for(let i=0;i<5;i++)assert.equal(weather(i).wind.length,84)
})
test('Rescue animation converges on the sampled trail without moving the collision cursor',()=>{
 const s=fresh()
 s.dist=12;s.history=[{dist:10,x:0,y:0,z:8}];s.chain=[{skin:1,key:6,rejoin:{tick:1,x:2,y:0,z:4}}]
 s.tick=13
 assert.equal(followers(s,false)[0].x,0);assert.equal(followers(s)[0].x,1);assert.ok(followers(s)[0].y>.5)
 s.tick=25;assert.deepEqual(followers(s),followers(s,false))
})
fs.writeFileSync('proof/v21/tests.json',JSON.stringify({build:read('proof/candidate.json').game,checks,rows},null,2))
