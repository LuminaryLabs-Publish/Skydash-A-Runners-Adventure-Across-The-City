// Continuous key-input trace. No coordinate writes, restarts or clock skips.
// Tactics read the exposed geometry and issue the same actions as a player.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {makeRun} from '../../src/sim.mjs'
import {courseRoof,neutral} from '../../src/rules.mjs'
import {metres,sectionAt,lapLength,ferry} from '../../src/circuit.mjs'
import {freezeRun} from '../../src/city-save.mjs'
const run=mode=>makeRun(1,mode,'2027-01-01',undefined,{circuit:true,laneSeed:Number(process.env.LANE_SEED??1234)})
const trace=process.env.TRACE
const out=process.env.CAPTURE
const jumpSet=new Set(['hurdle','grid','wall','climb','steps','gap','long','launch','glide','fork','reach','rescue'])
const branch=new Set(['split','rescue','fork','reach'])
const steer=new Set(['offset','weave','beacon'])
export function control(s,r){
 const c=r.circuit,b=c.beat,u=s.z-r.base,n=neutral()
 const ahead=u+.16*Math.max(6,s.vz)
 n.up=1
 let x=0
 if(b==='heli'&&u<21)x=-c.side*1.25
 if(branch.has(b)&&u<24.2)x=b==='reach'?-c.side*2.02:b==='rescue'?c.side*2.42:2.02
 if(steer.has(b)){
  const q=c.spans.find(q=>ahead<=q.hi)
  if(q&&ahead>q.lo)x=q.x+q.slope*(ahead+r.base-q.z)
 }
 // A diversion changes arrival time. Aim at a real moving platform rather
 // than hoping the route's double jumps happen to collect a boarding.
 const board=b==='swing'&&!s.town&&(!s.stats.boardings||s.ride?.startsWith('cross-'))
 if(board&&u<19)x=ferry(c.rides[0],s.time+Math.max(0,(15-u)/11.6)).x
 // Read the next merge only after landing. Do not change the authored jump.
 if(r.closure&&u>=23.4&&s.z<=r.closure.back)x=r.closure.x*.82
 const predict=s.x+s.vx*(s.h>.01?.104:.063)
 if(x-predict>.36)n.right=1
 if(x-predict<-.36)n.left=1
 const grounded=s.h<.01&&!s.grab&&!s.wall&&!s.vault
 if((b==='slide'||b==='press')&&u>11&&u<13.5&&grounded&&!s.duck)n.slide=true
 if(jumpSet.has(b)){
  const edge=b==='climb'||b==='steps'?5.8:b==='wall'?10.4:c.lip?c.lip-.81:10.5
  if(u>=edge&&u<edge+.86&&grounded)n.jump=true
 }
 if(c.rides.length){
  if(grounded&&u<7.64&&u>(board?4.3:6.85))n.jump=true
  if(s.ride?.startsWith('cross-')&&u>13.65)n.jump=true
  if(!grounded&&!s.doubleSpent&&u>14.7&&u<17&&s.vy<0&&!board)n.jump=true
 }
 if(['launch','long','glide'].includes(b)&&s.h>1.4&&s.vy>2&&!s.trick)n.slide=true
 if(s.trick&&s.vy<0&&s.h<.64&&!s.brace)n.slide=true
 return n
}
export function drive(mode='city',to=lapLength+60){
 const game=run(mode),{s}=game,groups=[],closures=[],successes={},rides={},seams=[],samples=[],seen=new Set(),moves=[]
 let prev=-1,last={},old=-1,recorded=0
 const stamp=()=>({d:+metres(s).toFixed(3),x:+s.x.toFixed(2),y:+s.y.toFixed(2),vz:+s.vz.toFixed(2),crew:s.chain.length,safe:s.safe,tick:s.tick})
 for(let step=0;step<to*12;step++){
  const d=metres(s)
  if(d>=to)break
  const r=courseRoof(s,Math.floor(s.z/34)),c=r.circuit,a=sectionAt(d),u=s.z-r.base
  const n=control(s,r)
  Object.assign(game.input,n)
  if(mode==='city'&&out){
   const key=a.profile.id
   const signature={downtown:'hurdle',steelworks:'beam','vertical-city':'wall','crane-yard':'swing',express:'switch',
    'night-market':'awning',labyrinth:'weave','rescue-district':'rescue',spillway:'long',harbor:'barge',
    'freight-towers':'hoist','wind-corridor':'gust','glass-district':'glass','solar-heights':'launch','power-grid':'grid',
    blackout:'beacon',airspace:'heli',skybridges:'reach',collapse:'crumble',homecoming:'rescue'}
   if(u>3&&u<5&&c.beat===signature[key]&&!seen.has(key)){
    seen.add(key);fs.writeFileSync(out+'/'+key+'.json',JSON.stringify({run:freezeRun(s),memory:s.town.memory,revision:1}))
   }
   if(d>=499.2+recorded*500&&recorded<20){
    ++recorded
    fs.writeFileSync(out+'/seam'+recorded+'.json',JSON.stringify({run:freezeRun(s),memory:s.town.memory,revision:1}))
   }
  }
  if(trace&&d>+trace&&step%4===0)console.log(c.beat,stamp(),u.toFixed(1),s.h?.toFixed(1),s.vy?.toFixed(2),s.surface,s.ride,n.jump,!!s.grab)
  if(a.number!==old){
   old=a.number;groups.push({id:a.profile.id,...stamp()})
   if(process.env.VERBOSE)console.log(mode,groups.at(-1))
  }
  if(out)for(const k of ['up','left','right','jump','slide'])if(!!last[k]!==!!n[k])moves.push([step,k,Number(n[k])])
  last=n
  if(s.ride?.startsWith('cross-'))rides[c.beat]=(rides[c.beat]||0)+1
  const guard=s.circuit.completed,chain=s.chain,lens=s.lens,ward=s.town?.crossings
  const before=stamp(),now=s.time
  game.frame(1/60)
  if(r.closure&&u<r.closure.z-r.base&&s.z>=r.closure.z){
   assert(Math.abs(s.x-r.closure.x)<=r.closure.clear+1e-6)
   closures.push([r.i,r.closure.lane])
  }
  if(s.circuit.completed!==guard){
   assert.equal(s.circuit.completed,guard+1)
   assert.strictEqual(s.lens,lens)
   if(s.town?.crossings===ward)assert.strictEqual(s.chain,chain)
   seams.push({before,after:stamp()})
  }
  if(d>prev&&d-r.base>=0&&u>=23.4&&u<23.8&&prev<d-u+23.4)successes[c.beat]=(successes[c.beat]||0)+1
  if(s.restart||s.ended||!Number.isFinite(s.x+s.y+s.z+s.lens.fov)||metres(s)-d>.69||s.time<now)throw Error(JSON.stringify({mode,beat:c.beat,was:before,after:stamp(),why:s.fail,block:r.i,prev,stats:s.stats}))
  if(step%180===0){
   if(samples.length&&metres(s)-samples.at(-1)<.5)throw Error('Stalled '+JSON.stringify([c.beat,stamp(),s.surface,s.grip]))
   samples.push(metres(s))
  }
  prev=d
  // Equivalent to the render loop consuming the event queue.
  s.events.length=0
 }
 assert(metres(s)>=to)
 assert.equal(s.circuit.completed,Math.floor(to/500))
 assert.equal(seams.length,s.circuit.completed)
 assert.equal(s.stats.laps,Math.floor(to/lapLength))
 assert(s.safe>100&&s.stats.boardings>0&&s.stats.tricks>0&&s.stats.slides>0)
 assert.equal(new Set(groups.map(k=>k.id)).size,20)
 assert(s.regions.size<=3)
 if(mode==='city'&&out)assert.equal(seen.size,20)
 if(out)fs.writeFileSync(out+'/'+mode+'-input.json',JSON.stringify(moves))
 const report={mode,laneSeed:s.circuit.laneSeed,closures,sections:groups,seams,successes,rides,finish:stamp(),stats:s.stats,score:s.score,wards:s.town?.crossings}
 fs.writeFileSync('proof/v61/'+mode+(to>lapLength+60?'-'+to:'')+'-run.json',JSON.stringify(report,null,2)+'\n')
 console.log(mode,JSON.stringify({finish:stamp(),seams:seams.length,rides,stats:s.stats}))
 return report
}
if(import.meta.filename===process.argv[1]){
 for(const mode of process.argv.length>2?[process.argv[2]]:['city','endless'])drive(mode,Number(process.env.TO)||undefined)
}
