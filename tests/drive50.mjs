import fs from 'node:fs'
import {makeRun} from './legacy50.mjs'
import {courseRoof,neutral} from '../src/rules.mjs'
import {driver} from './endure4.mjs'
import {laneX} from '../src/bezier.mjs'
export function run(turns={},exit=0,kit=0,limit=8800){
 const {s,input,frame}=makeRun(kit,'city')
 const go=driver(),moves=[],records=[],flags={},branches=[],trace=[]
 let side=0,swap=false,last=-1,jumped=-1,was='',maxZ=0
 function target(x,near=.24){
  const d=x-s.x-s.vx*(s.h>.05?.115:.062)
  input.left=+(d< -near);input.right=+(d>near)
 }
 for(let t=0;t<limit&&!s.ended&&!s.restart&&!s.town.crossings;t++){
  Object.assign(input,neutral())
  const i=Math.floor(s.z/34),r=courseRoof(s,i),u=s.z-r.base
  if(i!==last){
   if(i in turns){side=turns[i];swap=true}
   last=i
  }
  if(swap){
   const x=laneX(s,side,s.z)
   target(x)
   if(Math.abs(x-s.x)<.62&&Math.abs(s.vx)<2.1)swap=false
  }else if(!side){
   go(s,input)
   if(i===19&&u>=18)target(exit*2.95)
  }else{
   input.up=1;target(laneX(s,side,s.z+1.6),.34)
   const type=side<0?r.flowBlock.left:r.flowBlock.right
   if(type==='street'&&u>18.1&&u<24&&s.h<.04&&!s.wall&&!s.grab)input.jump=true
   if((type==='climb'||type==='high')&&u>7.5&&u<21&&s.h<.04&&jumped!==i){input.jump=true;jumped=i}
  }
  for(const [k,c] of Object.entries({up:'KeyW',left:'KeyA',right:'KeyD',jump:'Space',slide:'KeyC'})){
   if(!!input[k]!==!!flags[c])moves.push([t,c,+input[k]])
   flags[c]=input[k]
  }
  const key=i+'-'+(s.surface||'middle')
  if(was!==key){trace.push([t,key,+s.x.toFixed(1),+s.y.toFixed(1),+s.z.toFixed(1),s.chain.length]);was=key}
  if(u>14&&u<16&&!branches[i])branches[i]=[i,Math.abs(s.x)>7.02?Math.sign(s.x):0,s.surface||'middle']
  if(t%120===0)records.push([t,s.x,s.y,s.z,s.safe])
  maxZ=Math.max(maxZ,s.z)
  frame(1/60);s.events.length=0
 }
 return {moves,records,branches,trace,ward:s.town.node,safe:s.safe,maxZ,fail:s.fail,stats:s.stats,active:s.active}
}
export const paths={
 center:{},west:{0:-1,19:0},east:{0:1,19:0},
 atrium:{9:-1,11:0},exchange:{6:1,9:0},vertical:{11:1,12:0},span:{17:-1,18:0},
 weave:{2:1,3:0,6:1,9:-1,11:1,12:0,14:-1,15:0,17:-1,18:0}
}
if(process.argv[1].endsWith('drive50.mjs')){
 for(const [name,turns] of Object.entries(paths)){
  const result=run(turns)
  console.log(name,result.ward,result.fail,result.active,result.safe,result.stats.climbs,result.stats.boardings,JSON.stringify(result.trace.slice(-3)))
  fs.writeFileSync('proof/v50/'+name+'.json',JSON.stringify(result))
 }
}
