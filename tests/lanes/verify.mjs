import assert from 'node:assert/strict'
import {json} from '../../.agent/skydash-kit/common.mjs'
import {Circuit} from '../../src/profiles.mjs'
export function verifyLanes(build,prior){
 const get=name=>json('proof/lanes/'+name+'.json')
 const c=get('clearance'),web=get('browser'),old=get('upgrade')
 for(const res of [c,web,old])assert.equal(res.build,build)
 assert.equal(old.source,prior)
 assert(old.restored===7&&old.ticks>4000&&old.next>=2)
 assert(c.layouts>=348&&c.windows>=2*c.layouts&&c.windows<=3*c.layouts)
 assert(c.uniqueFirstLevels>=12&&c.lanes.every(n=>n>0)&&c.lanes.reduce((a,b)=>a+b)===c.windows)
 assert(c.approaches>=120&&c.retries===360&&c.reloads===60)
 for(const k of ['hardStops','clear','bridges'])assert.equal(c[k],4*c.windows)
 assert(c.abilities===30&&c.contacts===48&&c.maxFour<3072&&c.maxWithPreview<4096)
 assert.equal(c.openWidth,Circuit.closures.opening);assert.equal(c.margin,Circuit.closures.shoulder)
 assert.deepEqual(web.cases.map(row=>row.lane),['right','left','center'])
 assert(web.cases.some(r=>r.touchSteering)&&web.cases.every(r=>!r.errors.length&&r.after[2]>r.line+1))
 for(const span of [10060,20060]){
  const r=get(span===10060?'endless-run':'endless-20060-run')
  assert(r.finish.d>=span&&r.closures.length>=Math.floor(span/680)*2)
  assert(!r.stats.fatal&&r.stats.boardings>0&&r.stats.slides>0&&r.stats.tricks>0)
  if(span===10060)assert.deepEqual(get('replay').runs.find(q=>q.mode==='endless').target,r.finish)
 }
 assert(get('contracts').restored===20&&!get('geometry').errors&&Object.keys(get('skills')).length===6)
 console.log('PASS  Lane closures, saved approaches, clearance, abilities, touch and Endless replay')
}
