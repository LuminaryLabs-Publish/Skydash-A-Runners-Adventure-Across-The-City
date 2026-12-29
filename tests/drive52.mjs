import fs from 'node:fs'
import {makeRun} from './legacy52.mjs'
import {courseRoof,neutral} from '../src/rules.mjs'
import {axis} from '../src/lanes.mjs'
export const routes={west:'0LLLLL',east:'0RRRRR',weave:'0LRLRL',climb:'0RLRLR',sprint:'0LLRRL',corner:'0LLLLL'}
export function steerRoute(s,input,route=routes.west,exit=0){
 Object.assign(input,neutral())
 const i=Math.min(19,Math.floor(s.z/34)),r=courseRoof(s,i),u=s.z-r.base
 const k=Math.ceil(i/4),letter=route[k],dir=letter==='L'?-1:letter==='R'?1:0
 const kind=dir?(dir<0?r.sky.left:r.sky.right):r.sky.center
 let x=dir*5.48
 if(kind==='skip'&&u>7&&u<19.6)x=dir*6.48
 if(kind==='stair'&&u>10.1&&u<17.8)x=dir*6.59
 if(kind==='rise'&&u>7&&u<17)x=dir*6.58
 if(kind==='roof'&&u>11&&u<18)x=dir*6.57
 if(r.station&&u>23.59)x=i===19?exit*3:0
 const delta=x-s.x-s.vx*(s.h>.05?.289:.067)
 input.left=+(delta<-.56);input.right=+(delta>.56)
 input.up=+(Math.abs(x-s.x)<1.64||u>=7.2&&u<=23.6||u<3.6||u>23.6&&u<26)
 if(!s.h&&!s.wall&&!s.grab){
  if(kind==='hurdle'&&u>10&&u<12.9)input.jump=true
  if(kind==='skip'&&u>10.32&&u<12.55)input.jump=true
  if(kind==='rise'&&u>6.3&&u<7.6)input.jump=true
  if(kind==='roof'&&r.rise>0&&u>12.78&&u<15.5)input.jump=true
 }
 return {i,u,kind}
}
export function rideCorner(s,q,t){
 if(s.z>74&&s.z<94){
  q.up=1;q.right=1;q.left=0
  if(s.z<77&&!s.h&&!s.wall)q.jump=true
  if(s.wall&&s.z>89){q.jump=true;q.right=0}
  if(s.kick){q.right=0;q.left=0;q.jump=false}
 }
}
export function drive(route,kit=0,exit=0,cb=()=>{}){
 const {s,input,frame}=makeRun(kit,'city')
 const moves=[],flags={},seen=[],trace=[],types={},visits=[]
 let last='',stuck=0,near=0,oldz=0
 for(let t=0;t<9800&&!s.ended&&!s.restart&&!s.town.crossings;t++){
  const {i,u,kind}=steerRoute(s,input,route,exit)
  cb(s,input,t)
  for(const [k,c] of Object.entries({up:'KeyW',left:'KeyA',right:'KeyD',jump:'Space',slide:'KeyC',act:'KeyE'})){
   if(!!input[k]!==!!flags[c])moves.push([t,c,+input[k]])
   flags[c]=input[k]
  }
  if(!seen[i]&&u>14)seen[i]=[i,kind,+s.x.toFixed(2),s.surface]
  if(t%120===0)visits.push([t,s.z,s.y,s.x,s.safe])
  const label=s.grab?'grab':s.wall?'wall':s.surface
  if(last!==label){last=label;types[label]=(types[label]||0)+1;trace.push([t,i,kind,label,...[s.z,s.x,s.y,s.vy].map(a=>+a.toFixed(2))])}
  if(s.z-oldz<.0001)stuck++;else stuck=0
  if(stuck>120)break
  oldz=s.z;near=Math.max(near,s.z)
  frame(1/60);s.events.length=0
 }
 return {moves,route,trace,types,visits,seen,exit,ward:s.town.node,safe:s.safe,near,fail:s.fail,stats:s.stats,active:s.active}
}
if(process.argv[1]?.endsWith('drive52.mjs')){
 for(const [key,route] of Object.entries(routes)){
  const out=drive(route,0,0,key==='corner'?rideCorner:undefined)
  console.log(key,out.ward,out.active,out.safe,out.fail,Math.round(out.near),out.stats.wallRuns,out.stats.transfers,out.stats.kicks,out.moves.length,out.ward?out.stats.grabs:JSON.stringify(out.trace.slice(-3)))
  fs.writeFileSync('proof/v52/'+key+'.json',JSON.stringify(out))
 }
}
