import {steer as steer53} from '../.agent/skydash-kit/pathway-solver/steer.mjs'
import {steerRoute as steer52} from './drive52.mjs'
import {steerRoute} from './drive51.mjs'
import {aerial} from '../src/skyline.mjs'
import assert from 'node:assert/strict'
import {makeRun} from '../src/sim.mjs'
import {courseRoof} from '../src/rules.mjs'
import {validCity,newCity} from '../src/city-state.mjs'
import {freezeRun} from '../src/city-save.mjs'
import fs from 'node:fs'
export function driver(){
 let j=-1,g=-1
 return (s,input)=>{
  if(aerial(s)&&s.town.skyline===53)return steer53(s,input)
  if(aerial(s)&&s.town.skyline===52)return steer52(s,input)
  if(aerial(s))return steerRoute(s,input,'0LLLLLLLLLLLLLLLLLL0')
  const r=courseRoof(s,Math.floor(s.z/34)),a=s.z-r.base,id=s.town.crossings*20+r.i
  input.up=1;input.left=+(s.x>.22);input.right=+(s.x<-.22)
  if(a>=10.2&&a<13.3&&j!==id&&s.h<.01){
   input.jump=r.main==='hurdle';input.slide=r.main==='slide';j=id
  }
  if(a>=26.15&&a<29.3&&r.exit!=='bridge'&&r.exit!=='pad'&&g!==id&&s.h<.01){input.jump=true;g=id}
 }
}
function long(ticks,node,kit){
 const {s,frame}=makeRun(kit,'city',undefined,driver(),{node,memory:newCity(1234),plan:kit})
 let peaks=0,maxPeople=0,peakHistory=0,maxBytes=0,marks=[],i=0
 for(;i<ticks&&!s.ended;i++){
  frame(1/60);s.events.length=0
  peaks=Math.max(peaks,s.regions.size);peakHistory=Math.max(peakHistory,s.history.length);maxPeople=Math.max(maxPeople,s.chain.length)
  if(i%3600===3599){
   maxBytes=Math.max(maxBytes,Buffer.byteLength(JSON.stringify(freezeRun(s))))
   if(i%54000===53999)marks.push([i+1,s.meters,s.safe,s.town.crossings,s.town.memory.total])
  }
 }
 const out={ticks:i,node,kit,meters:s.meters,active:s.active,safe:s.safe,entered:s.town.crossings,visited:s.town.memory.seen.length,regions:peaks,history:peakHistory,followers:maxPeople,snapshot:maxBytes,marks}
 if(s.ended||s.restart)throw Error(JSON.stringify({out,z:s.z,town:s.town.node,reason:s.fail}))
 assert.ok(validCity(s.town.memory));assert.equal(s.safe,s.town.memory.total);assert.ok(peaks<=3&&peakHistory<=850&&maxPeople<=36)
 return out
}
if(process.argv[1].endsWith('endure4.mjs')){
 const seconds=Number(process.argv[2]||3660)
 const list=process.argv[3]==='all'?Array.from({length:60},(_,i)=>[i,i%5]):[[0,0]]
 const runs=[]
 for(const [node,kit] of list){
  const run=long(seconds*60,node,kit);runs.push(run)
  assert.ok(run.entered,JSON.stringify(run))
  if(node===0)console.log('completed',run.active,run.meters,run.safe,run.entered,run.regions,run.history)
 }
 fs.mkdirSync('proof/v4',{recursive:true})
 fs.writeFileSync('proof/v4/endure-'+seconds+'.json',JSON.stringify({seconds,description:'Automated 60 Hz engine ticks with jump/slide inputs. Time is simulated.',runs},null,2))
 console.log('PASS',runs.length,seconds)
}
