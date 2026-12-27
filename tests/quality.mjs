import assert from 'node:assert/strict'
import {qualityPlan} from '../src/quality.mjs'
import {recover} from '../src/rules.mjs'
import {resetOptions} from '../src/options.mjs'
const feed=(q,n,dt)=>{while(n-->0)q.sample(dt)}
const a=qualityPlan()
assert.deepEqual([a.scale,a.level,a.target],[1,1,60])
for(const x of [0,-1,1.5,NaN,Infinity])assert.equal(a.sample(x),false)
feed(a,12,.1);assert.equal(a.scale,1)
feed(a,90,.1);assert.deepEqual([a.scale,a.level,a.target],[.66,0,60])
a.reset()
feed(a,400,.016);assert.equal(a.scale,.66)
feed(a,3000,.016);assert.deepEqual([a.scale,a.level,a.target],[1,2,60])
for(const [mode,hz,level,cap] of [[1,30,0,.83],[2,60,1,1],[3,60,2,1]]){
 const q=qualityPlan(mode)
 assert.equal(q.level,level)
 assert.equal(q.target,hz)
 assert.equal(q.scale,cap)
 let total=0
 for(let t=0;t<120;t++)if(q.draw(t/120*1000,false))total++
 assert.equal(total,hz)
 assert.ok(q.draw(993,true))
 feed(q,200,.12);assert.equal(q.scale,mode===3?1:.66)
 assert.equal(q.level,level)
 feed(q,4000,.016);assert.equal(q.scale,cap)
}
for(const rate of [60,90,120,144,165,240]){
 const q=qualityPlan()
 let count=0
 for(let i=0;i<rate*5;i++)if(q.draw(i*1000/rate))count++
 assert.equal(count,300,'Auto submissions at '+rate+' Hz')
}
const capped=qualityPlan(0,60)
feed(capped,50,.15);feed(capped,4200,.016)
assert.equal(capped.scale,.6)
assert.equal(recover('{"detail":"high"}').detail,0)
const prefs=recover('{"xp":5374,"detail":3,"kit":4}')
assert.equal(prefs.detail,3)
resetOptions(prefs)
assert.deepEqual([prefs.detail,prefs.xp,prefs.kit],[0,5374,4])
console.log('OK · Frame pacing, downshift, recovery, user ceiling, preset persistence and reset')
