import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {makeRun} from '../src/sim.mjs'
import {fresh,advance,neutral,courseRoof,roof,SPAN,freshSave,recover,settle} from '../src/rules.mjs'
import {scheme} from '../src/express.mjs'
import {journey,advanceJourney,sectionLength} from '../src/endless.mjs'
import {danger} from '../src/hazards.mjs'
import pack from '../src/signal.json' with {type:'json'}

const checks=[]
function test(name,check){check();checks.push(name);console.log('PASS',name)}
const tick=(s,t,input={})=>advance(s,t/60,{...neutral(),...input})
test('All three producers match the Signal contract',()=>{
 assert.deepEqual(pack.ui.panel,[32,48]);assert.equal(pack.ui.border,1)
 assert.equal(pack.ui.frames.length,8)
 assert.equal(Buffer.from(pack.noise.bytes,'base64').length,128*128)
 assert.equal(pack.noise.layers,4)
 assert.equal(pack.course.choices.flat().length,1920)
 assert.equal(sectionLength,680);assert.equal(SPAN,pack.course.span)
})
test('Double Jump shares one airborne charge with Skill through landing',()=>{
 for(const mode of ['shift','endless','daily','escape']){
  const s=fresh(1,mode)
  tick(s,21,{jump:true})
  const apex=s.y
  tick(s,2,{jump:true,act:true})
  assert.equal(s.stats.uses,1);assert.ok(s.vy>9&&s.y>apex&&s.doubleSpent)
  tick(s,1,{jump:true});tick(s,1,{act:true});assert.equal(s.stats.uses,1)
  tick(s,102);assert.equal(s.cd,0);assert.ok(!s.doubleSpent)
  tick(s,18,{jump:true});tick(s,1,{act:true});assert.equal(s.stats.uses,2)
 }
 for(const k of [0,2,3,4]){
  const s=fresh(k);tick(s,21,{jump:true});tick(s,1,{jump:true});assert.equal(s.stats.uses,0)
 }
})
test('Wall kick takes priority over airborne input',()=>{
 const s=fresh(1,'endless')
 tick(s,30,{up:1,right:1});tick(s,57,{up:1,right:1,jump:true})
 assert.ok(s.wall)
 tick(s,1,{up:1,jump:true,act:true})
 assert.equal(s.stats.kicks,1);assert.equal(s.stats.uses,0)
})
test('Seeded districts reproduce after eviction and share collision geometry',()=>{
 const a={...fresh(0,'endless'),...journey(731)},b={...fresh(0,'endless'),...journey(732)}
 let different=0
 const first=courseRoof(a,2)
 for(let i=0;i<2000;i++){
  a.z=i*SPAN+1;b.z=a.z
  advanceJourney(a,roof);advanceJourney(b,roof)
  const r=courseRoof(a,i),next=courseRoof(a,i+1),q=danger(a,r)
  assert.ok(Math.abs(r.y+r.rise-next.y)<1e-7)
  assert.equal(r.base,i*SPAN);assert.ok(q.z>r.base&&q.z<next.base)
  assert.ok(q.variant>=0&&q.variant<3&&Number.isFinite(q.phase))
  if(r.gate)assert.equal(r.exit,'bridge')
  assert.ok(a.regions.size<=3)
  if(r.main!==courseRoof(b,i).main)different++
  assert.equal(scheme(a),Math.floor(i/20)%5)
 }
 assert.ok(different>1000);assert.ok(!a.regions.has(0))
 assert.deepEqual(first,courseRoof(a,2))
 assert.ok(courseRoof(a,1999).cadence<courseRoof(a,100).cadence)
})
test('No district retrigger on backtracking and bounded history',()=>{
 const s=fresh(0,'endless')
 for(let i=0;i<50;i++){
  s.z=(i+1)*sectionLength-1;assert.equal(advanceJourney(s,roof),false)
  s.z++;assert.equal(advanceJourney(s,roof),true)
  for(const table of [s.cool,s.destroyed,s.aim,s.broken,s.entered,s.cleared])table.set(i*20,1)
  s.taken.add(i*120);s.stranded.set(i,{z:i*sectionLength+7})
  s.z-=20;assert.equal(advanceJourney(s,roof),false)
 }
 for(const table of [s.cool,s.destroyed,s.aim,s.broken,s.entered,s.cleared,s.stranded,s.taken])assert.ok(table.size<=2)
})
test('A single crash ends the run. Only distance survives',()=>{
 const s=fresh(1,'endless'),save=recover('{"xp":799,"kit":1,"record":10,"runs":5}')
 const before=structuredClone(save)
 tick(s,210,{up:1})
 assert.ok(s.ended&&s.crashes===1&&s.mode==='loss')
 assert.equal(settle(s,save),true);assert.equal(settle(s,save),false)
 assert.deepEqual(save,{...before,bestMeters:s.meters})
 assert.deepEqual(recover(JSON.stringify(save)),save)
 const clean=fresh(1,'endless')
 assert.equal(clean.safe+clean.crashes+clean.xp+clean.meters+clean.track.length,0)
 assert.equal(recover('{}').bestMeters,freshSave().bestMeters)
})
function traverse(seed,kit=1){
 const {s,input,frame}=makeRun(kit,'endless')
 s.seed=seed
 let j=-1,g=-1,enter=0,peak=0
 for(let t=0;t<28000&&!s.ended;t++){
  const r=courseRoof(s,Math.floor(s.z/SPAN)),a=s.z-r.base
  input.up=1
  input.left=+(s.x>.22);input.right=+(s.x<-.22)
  if(a>=10.2&&a<13.3&&j!==r.i&&s.h<.01){
   input.jump=r.main==='hurdle'
   input.slide=r.main==='slide'
   j=r.i
  }
  if(a>=26.15&&a<29.3&&r.exit!=='bridge'&&r.exit!=='pad'&&g!==r.i&&s.h<.01){input.jump=true;g=r.i}
  frame(1/60)
  for(const e of s.events)if(e.k==='sector')enter++
  s.events.length=0
  peak=Math.max(peak,s.regions.size)
 }
 return {seed,kit,distance:s.meters,section:s.section,enter,peak,failure:s.fail,active:s.active,safe:s.safe,track:s.track.length}
}
const runs=[]
test('Six automated seeded routes continue past both timed caps',()=>{
 for(let seed=0;seed<6;seed++){
  const r=traverse(seed,seed%5)
  assert.equal(r.failure,'');assert.ok(r.distance>=7*680)
  assert.equal(r.active,28000);assert.equal(r.enter,r.section)
  assert.equal(r.track,0);assert.ok(r.peak<=3&&r.safe>60)
  runs.push(r)
 }
 assert.deepEqual(traverse(1,1),runs[1])
})
const build=createHash('sha256').update(fs.readFileSync('index.html')).digest('hex')
fs.mkdirSync('proof/v30',{recursive:true})
fs.writeFileSync('proof/v30/endless.json',JSON.stringify({build,checks,runs,method:'Automated fixed-step simulation. Forward movement, recentering, jump and slide inputs. No equipped abilities used during the six long routes.'},null,2)+'\n')

if(process.argv.includes('--soak')){
 const samples=[]
 for(let i=0;i<64;i++){
  const r=traverse(Math.imul(i+17,0x9e3779b1)>>>0,i%5)
  assert.equal(r.failure,'',JSON.stringify(r))
  assert.ok(r.distance>=7*680&&r.peak<=3&&r.track===0&&r.active===28000&&r.enter===r.section,JSON.stringify(r))
  samples.push(r)
 }
 fs.writeFileSync('proof/v30/soak.json',JSON.stringify({build,method:'64 distinct seeds. Central line using jump, slide and recentering, no active ability. 28,000 ticks per run.',samples},null,2)+'\n')
 console.log('PASS 64 seeded routes',samples.reduce((n,s)=>n+s.distance,0),'metres')
}
