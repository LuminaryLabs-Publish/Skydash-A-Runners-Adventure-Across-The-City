import assert from 'node:assert/strict'
import fs from 'node:fs'
import {makeRun} from '../src/sim.mjs'
import {fresh,neutral,skills,followers,advance,pause,recover,settle,TARGET,roof,deck,shuttle,LIMIT,LEASE,WALL} from '../src/rules.mjs'
const records=[]
function test(name,f){f();console.log('PASS',name);records.push(name)}
function run(s,t,keys={}){advance(s,t,{...neutral(),...keys});return s}
const routes=JSON.parse(fs.readFileSync('proof/routes.json'))
test('The Nexus tick honours long deltas and stops at 18,000 active ticks',()=>{
 const {s,frame,engine}=makeRun()
 frame(299.5);assert.equal(s.active,17970);assert.equal(s.ended,false);frame(.5);assert.equal(s.mode,'loss')
 assert.ok(engine.getLastTickCommit().committed);frame(1.2);assert.equal(s.active,LIMIT)
})
test('Repeated pauses and forced expiry cannot exceed 420 seconds',()=>{
 const {s,frame,input}=makeRun();input.up=1;frame(.4);let z=s.z
 pause(s);frame(20);assert.equal(s.z,z);assert.equal(s.lease,6000)
 pause(s);frame(.7);pause(s);frame(98.5);assert.equal(s.lease,90)
 frame(1.5);assert.equal(s.mode,'play');pause(s);assert.equal(s.mode,'play')
 frame(340);assert.equal(s.lease,0);assert.equal(s.active,LIMIT);assert.equal(s.wallTime,WALL)
})
test('Acceleration and braking retain momentum for several steps',()=>{
 let s=fresh();run(s,1/60,{up:1});let v=s.vz;run(s,.4,{up:1});assert.ok(s.vz>v&&v>0)
 run(s,.05);assert.ok(s.vz>0);run(s,.21);assert.equal(s.vz,0)
})
test('Wall entry, wall kick, air control and delayed wall poses',()=>{
 let s=fresh()
 run(s,.5,{up:1,right:1});run(s,.95,{up:1,right:1,jump:true})
 assert.ok(s.wall===1&&s.h>1.9&&followers(s).some(f=>f.wall===1))
 const x=s.x;run(s,.3,{up:1,jump:true});assert.ok(s.x<x&&s.h>2.2&&s.kick&&s.stats.kicks===1)
 assert.ok(followers(s).some(f=>f.kick))
})
test('Solid rail catches, strong jump clears and slide clears violet',()=>{
 let s=fresh();run(s,1.7,{up:1});assert.equal(s.fail,'Jump the red rail')
 s=fresh();s.z=10;s.vz=8.65;run(s,.61,{up:1,jump:true});assert.equal(s.crashes,0)
 s=fresh();s.z=44;s.vz=8.65;run(s,.6,{up:1,slide:true});assert.equal(s.crashes,0)
 s=fresh();s.z=44;s.vz=8.65;run(s,.6,{up:1});assert.equal(s.fail,'Slide under violet')
})
test('Vault, landing recovery and takeoff pad work on distinct surfaces',()=>{
 let s=fresh();s.z=80;s.y=roof(2).y;s.vz=8.65;run(s,.31,{up:1})
 assert.equal(s.stats.vaults,1);assert.ok(s.vault&&s.h>1)
 run(s,.7,{up:1});assert.ok(s.h<.1)
 s=fresh();s.z=60.6;s.y=deck(roof(1),s.z);run(s,.2,{up:1});assert.ok(s.h>1&&s.stats.jumps)
})
test('Fracture panels collapse after contact, with time to jump clear',()=>{
 const s=fresh();s.z=45;s.x=4.8;run(s,.29);assert.equal(s.fail,'');assert.equal(s.stats.collapses,1)
 run(s,.45);assert.equal(s.fail,'Missed the roof')
 const t=fresh();t.z=45;t.x=4.8;run(t,.2);run(t,.64,{jump:true,up:1});assert.equal(t.crashes,0)
})
test('Shuttle support follows the moving platform and a missed gap costs the chain',()=>{
 let s=fresh();s.z=133.5;s.x=shuttle(s,roof(3));run(s,.08)
 assert.equal(s.stats.moving,1);assert.equal(s.crashes,0)
 s=fresh();s.z=30;run(s,.22);assert.equal(s.fail,'Missed the roof')
})
test('Reversal crashes, airborne crossings survive, banks persist',()=>{
 let s=fresh();run(s,.8,{up:1});assert.ok(s.chain.length>0)
 run(s,.8,{down:1});assert.equal(s.fail,'Train collision');assert.equal(s.chain.length,0)
 for(const flying of [false,true]){
  let f=fresh();f.safe=11;f.z=5;f.dist=1.6;f.chain=[{key:0,skin:1}]
  f.history=[{x:0,y:0,z:5,h:0,angle:0,dist:0}]
  if(flying){f.h=f.y=2.44;f.vy=1}
  run(f,1/60);assert.equal(f.crashes,flying?0:1);assert.equal(f.safe,11)
 }
})
test('A long line can replay turns and jumps without dropping stored samples',()=>{
 let s=fresh();s.chain=Array.from({length:36},(_,k)=>({key:1000+k,skin:k%19+1}))
 s.history=Array.from({length:710},(_,k)=>({dist:71-k*.1,x:Math.sin(k*.01),y:k%2,z:71-k*.1,h:k%2,step:k,duck:0,wall:0}))
 s.dist=71;const line=followers(s);assert.equal(line.length,36)
 assert.equal(new Set(line.map(a=>a.dist)).size,36)
})
test('A single equipped action fires once and respects its cooldown',()=>{
 for(let k=0;k<5;k++){
  const s=fresh(k);s.z=4;s.h=s.y=.88;s.vy=1
  run(s,.05,{up:1,act:true})
  assert.equal(s.stats.uses,1)
  if(k===0)assert.ok(s.dash&&s.vz>18)
  if(k===1)assert.ok(s.vy>8)
  if(k===2)assert.ok(s.slow&&s.time<.04)
  if(k===3)assert.ok(s.rope&&s.h>.88)
  if(k===4)assert.ok(s.pulse&&s.cleared.has(0))
  run(s,.13,{act:true});assert.equal(s.stats.uses,1);assert.ok(s.cd)
 }
})
test('Shockwave removes rail collision and grapple clears a blocked route',()=>{
 const s=fresh(4);s.z=6;run(s,1.25,{up:1,act:true});assert.equal(s.crashes,0);assert.ok(s.stats.blasts>0)
 const f=fresh(3);f.z=6;run(f,.6,{act:true});assert.ok(f.y>3.5);run(f,.62,{up:1});assert.ok(!f.rope&&f.z>=18&&f.crashes===0)
})
test('Combos expire, repeat visits do not farm XP and final-minute bank value doubles',()=>{
 const s=fresh();s.z=13.8;s.x=3.83;s.vz=8;run(s,.07,{up:1});assert.equal(s.stats.near,1)
 const xp=s.xp;s.z=13.8;s.vz=8;run(s,.07,{up:1});assert.equal(s.xp,xp)
 run(s,4);assert.equal(s.combo,0)
 for(const n of [14300,14400]){
  let f=fresh();f.active=n;f.wallTime=n;f.z=93.26;f.safe=TARGET-1;f.chain=[{key:1,skin:3}]
  run(f,.1);assert.equal(f.score,n===14400?200:100);assert.equal(f.chain.length,0);run(f,300);assert.equal(f.mode,'win')
 }
})
test('Earned XP, corrupt save handling, lock thresholds and one settlement per run',()=>{
 const p=recover('{');assert.equal(p.kit,0)
 assert.equal(recover('{"xp":100,"kit":4}').kit,0)
 assert.deepEqual(skills.map(s=>s[1]),[0,500,1500,3000,5000])
 const s=fresh();s.xp=500;assert.equal(settle(s,p),false);s.ended=true
 assert.ok(settle(s,p));assert.equal(settle(s,p),false);assert.equal(p.xp,500)
 p.kit=1;assert.equal(recover(JSON.stringify(p)).kit,1)
})
test('Five full routes produce the same scores at three render cadences',()=>{
 for(const r of routes)for(const span of [1,7,41]){
  const s=fresh(r.k),input=neutral()
  let j=0
  for(let t=0;t<LIMIT;){
   if(r.moves[j]?.[0]===t){
    const [,k,p]=r.moves[j++]
    Object.assign(input,{up:+k.includes('w'),down:+k.includes('s'),left:+k.includes('a'),right:+k.includes('d')})
    if(p.includes('e'))input.act=true
    if(p.includes('j'))input.jump=true
    if(p.includes('c'))input.slide=true
   }
   const n=Math.min(span,(r.moves[j]?.[0]??LIMIT)-t)
   advance(s,n/60,input);t+=n
  }
  assert.equal(s.safe,r.outcome.safe);assert.equal(s.score,r.outcome.score);assert.equal(s.xp,r.outcome.xp)
  assert.equal(s.stats.uses,r.outcome.uses);assert.equal(s.crashes,1);assert.equal(s.mode,'win')
 }
})
fs.writeFileSync('proof/rules.json',JSON.stringify({build:JSON.parse(fs.readFileSync('proof/candidate.json')).game,checks:records},null,2))

