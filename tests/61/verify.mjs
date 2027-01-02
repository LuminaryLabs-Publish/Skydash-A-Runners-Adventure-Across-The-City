// Verify the assembled candidate against its own receipts and retained evidence.
// Replaying inputs or browser captures is a separate operation.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {gate} from '../../.agent/skydash-kit/gate.mjs'
import {json,hash} from '../../.agent/skydash-kit/common.mjs'
import {compile} from '../../kit/runbook.mjs'
const dir='proof/v61/',read=name=>json(dir+name+'.json')
const client=hash('index.html'),circuit=read('validation'),spine=json('spine.json')
const update=spine.cityGoal
const linear=spine.linear
const lanes=spine.laneClosures
const evidence=lanes?json(lanes.evidence):linear?json(linear.evidence):update?json('proof/goal/validation.json'):circuit
assert.equal(json('proof/candidate.json').game,client,'First run node assemble.mjs')
assert.equal(client,evidence.build)
assert.equal(spine.v61.build,circuit.build)
if(update){
 assert.equal(update.before,circuit.build)
 if(linear){
  assert.equal(linear.before,update.build)
  assert.equal(linear.build,lanes?.before??client)
  const {verifyCampaign}=await import('../linear/verify.mjs')
  verifyCampaign(linear.build,json(linear.evidence))
  if(lanes){
   assert.equal(lanes.build,client)
   assert.equal(evidence.before,linear.build)
   verifyCampaign(client,evidence,'proof/lanes/')
   const {verifyLanes}=await import('../lanes/verify.mjs')
   verifyLanes(client,lanes.before)
  }
 }
 const {verifyGoal}=await import('../goal/verify.mjs')
 verifyGoal(update.build,json('proof/goal/validation.json'))
}
for(const [p,digest] of Object.entries(evidence.sha256))assert.equal(hash(p),digest,p)
const {state,stamp}=await compile(false)
assert.deepEqual(stamp,json('kit/runbook-receipt.json'))
assert.deepEqual(state,json('src/runbook.json'))
const {legs,span}=state.Circuit
assert.equal(span,500)
assert.equal(legs.length,20)
assert.equal(readdirSync('kit/circuit').filter(n=>n.endsWith('.nexus')).length,20)
const classic=json('.agent/skydash-kit/reports/totals.json')
assert.equal(classic.pilot,gate().build)
assert.equal(classic.build,client)
assert.deepEqual(classic.failed,[])
assert.equal(classic.graphics.count,0)
assert.equal(classic.wards,60);assert.equal(classic.routes,181)
const geom=read('geometry'),cases=read('contracts'),legacy=read('compat')
assert(geom.blocks===1200&&geom.maxFour<3072&&geom.maxFourWithApproach<4096&&!geom.errors)
assert(cases.blocks===1500&&cases.factory===20&&cases.restored===20&&cases.wardTurns===3)
assert(legacy.arrivals===60&&legacy.slots===60&&legacy.roofs===1200&&legacy.motion===4800)
const checks=readFileSync(dir+'checks.txt','utf8').trim().split('\n')
assert(checks.length===19&&checks.every(s=>s.startsWith('PASS ')))
assert.equal(Object.keys(read('skills')).length,6)
for(const mode of ['city','endless']){
 const run=read(mode+'-run'),long=read(mode+'-20060-run')
 assert(run.finish.d>=10060&&run.seams.length===20&&!run.stats.fatal)
 assert(long.finish.d>=20060&&long.seams.length===40&&!long.stats.fatal)
 assert.equal(long.stats.laps,2)
 assert.deepEqual(read('replay').runs.find(r=>r.mode===mode).target,run.finish)
 for(const [i,row] of long.seams.entries()){
  const d=(i+1)*span
  // The recorded position rounds to the nearest millimetre. The input replay
  // checks the exact crossing tick and contracts.mjs covers both sides.
  assert(row.before.d<=d&&row.after.d>=d&&row.after.d>row.before.d&&row.after.d-row.before.d<.7)
  assert.equal(long.sections[i].id,legs[i%20].id)
 }
}
const renders=read('render'),preview=read('gallery')
assert(renders.endless&&renders.classic&&!renders.errors.length&&!preview.errors.length)
assert.deepEqual(renders.classicState,['city','play','',false])
assert.equal(preview.joins.length,20)
for(const [i,leg] of legs.entries()){
 assert.equal(renders.frames[i][1][0],leg.id)
 assert.equal(preview.screens[i][0],leg.id)
 const strip=preview.joins[i]
 assert.equal(strip.length,12)
 assert.equal(new Set(strip.map(v=>v[1])).size,12)
 assert.equal(preview.entries[i],leg.id)
 assert.equal(strip.at(-1)[0],leg.next)
 assert(strip.every(v=>v.at(-1)==='play'))
}
const touch=read('interaction/skydash61-input')
assert(touch.length===3&&touch.every(v=>!v.errors.length))
const pair=read('paired')
// The older comparative frame samples are archived with the circuit baseline.
assert.equal(pair.builds[1],circuit.build)
const reverse=read('reverse')
assert.deepEqual(reverse.builds,[...pair.builds].reverse())
for(const test of [pair,reverse]){
 assert(test.errors.length===0&&test.runs.every(v=>v.frames.length===48))
 for(const [i,frame] of test.runs[0].frames.entries())assert.deepEqual(frame.slice(3),test.runs[1].frames[i].slice(3))
}
console.log('PASS  Skydash 6.1  '+(linear?'linear campaign  ':'')+client+'  | 20 datasets, both modes, 60 wards, 181 classic routes, 19 regression checks, controls and browser evidence')
