// Re-use genuine save points from the long run. Search only controls. A
// successful trace must settle onto the ride, then land on the far pad.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {makeRun} from '../../src/sim.mjs'
import {courseRoof,neutral} from '../../src/rules.mjs'
import {hydrateRun} from '../../src/city-save.mjs'
import {ferry} from '../../src/circuit.mjs'
const start=name=>{
 const d=JSON.parse(readFileSync(process.env.CAPTURE+'/'+name+'.json'))
 return makeRun(d.run.kit,'city',d.run.day,undefined,{circuit:true,resume:hydrateRun(d.run),memory:d.memory})
}
const results={}
for(const name of ['crane-yard','express','harbor','freight-towers','airspace']){
 search:for(const wait of name==='airspace'?[0,15,45,85,140,200,260]:[0])for(const edge of [4.3,5,3.1,5.7,6.96,3.72])for(const bias of [0,-.66,.61,-1.1,1.1]){
  const g=start(name),s=g.s,r=courseRoof(s,Math.floor(s.z/34)),c=r.circuit
  const goal=c.rides.at(-1)
  for(let i=0;i<wait;i++)g.frame(1/60)
  let board='',takeoff=false,ticks=0,land=0
  const keys=[]
  for(let i=0;i<230;i++){
   const n=neutral(),u=s.z-r.base
   n.up=1
   const t=ferry(goal,s.time+Math.max(0,(15-u)/11.6))
   const dx=(u>19?0:t.x+bias)-s.x-s.vx*.084
   if(dx>.38)n.right=1
   if(dx<-.38)n.left=1
   if(u>=edge&&!takeoff){n.jump=true;takeoff=true}
   if(s.ride?.startsWith('cross-')){
    board=s.ride
    if(++ticks===4){land=u;n.jump=true}
   }
   if(u>=23.45&&s.h===0&&s.vy===0&&Math.abs(s.x)<7.55){
    if(ticks>=4){
     results[name]={beat:c.beat,wait,edge,bias,board,launch:land,exit:u,inputs:keys}
     break search
    }
    break
   }
   const code=['up','left','right','jump'].filter(k=>n[k]).join('+')
   if(code!==keys.at(-1)?.[1])keys.push([i,code])
   Object.assign(g.input,n);g.frame(1/60)
   if(s.restart||s.y<-4||u>33.9)break
  }
 }
 console.log(name,results[name]?.launch??'miss')
}
// At least one physical wall kick, including the existing side normal check.
search:for(const at of [7.8,8.45,9.35,10.05])for(const lag of [4,8,13]){
 const g=start('vertical-city'),s=g.s,r=courseRoof(s,Math.floor(s.z/34))
 let frames=0,jumped=false,done=false,wall=false
 for(let i=0;i<225;i++){
  const n=neutral(),u=s.z-r.base
  n.up=1
  if(!jumped&&u>at){n.jump=true;jumped=true}
  if(jumped&&!done)n[r.circuit.side>0?'right':'left']=1
  if(s.wall){wall=true;if(++frames===lag){n.jump=true;done=true}}
  if(done&&Math.abs(s.x)>.85&&s.x*r.circuit.side<0)n[r.circuit.side>0?'right':'left']=1
  if(wall&&done&&s.stats.kicks>0&&s.h===0&&u>=23.4&&u<33){results.wall={at,lag,frames};break search}
  Object.assign(g.input,n);g.frame(1/60)
  if(s.restart||u>33.9)break
 }
}
console.log('Wall',results.wall)
assert.equal(Object.keys(results).length,6)
writeFileSync('proof/v61/skills.json',JSON.stringify(results,null,2)+'\n')
