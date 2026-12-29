import fs from 'node:fs'
import {makeRun} from './legacy51.mjs'
import {courseRoof,neutral} from '../src/rules.mjs'
import {axis} from '../src/lanes.mjs'
export const routes={
 skyline:'00L00RLR0L0RL0R0LRL0',
 west:'LLLLLLLLLLLLLLLLLLL0',
 east:'RRRRRRRRRRRRRRRRRRR0',
 switch:'0LRLRLRLRLRLRLRLRLR0',
 climb:'00R00LRL0R0LR0L0RLR0'
}
export function steerRoute(s,input,route=routes.west,exit=0){
  Object.assign(input,neutral())
  const i=Math.floor(s.z/34),r=courseRoof(s,i),u=s.z-r.base
  const dir=route[i]==='L'?-1:route[i]==='R'?1:0
  const kind=dir?(dir===1?r.sky.right:r.sky.left):r.sky.center
  let x=0
  if(dir){
   const p=r.city.surfaces.filter(p=>p.sky&&p.side===dir&&Math.abs(p.x)<9)
   const want=r.base+Math.min(22.9,Math.max(9,u+1.45))
   const piece=p.find(q=>q.z+q.d/2>=want)||p.at(-1)
   x=axis(piece,want)
  }
  // Regroup between islands. All motion here is ordinary keyboard input.
  if(u>23.77)x=i===19?exit*3:0
  const delta=x-s.x-s.vx*(s.h>.05?.121:.063)
  input.left=+(delta<-.205);input.right=+(delta>.205)
  input.up=+(Math.abs(x-s.x)<1.4||u>=7.02&&u<=23.77||u<3.45||u>23.77&&u<27.4)
  if(!s.h&&!s.wall&&!s.grab){
   if(kind==='hurdle'&&u>10&&u<12.9)input.jump=true
   if(kind==='slide'&&u>11.3&&u<13.65&&!s.duck)input.slide=true
   if(kind==='skip'&&u>9.8&&u<12.6)input.jump=true
   if(kind==='cut'&&(u>6.48&&u<7.67||u>16.6&&u<18.45))input.jump=true
   if((kind==='crown'||kind==='rise')&&u>5.94&&u<7.62)input.jump=true
   if(kind==='crown'&&u>19.4&&u<21.7)input.jump=true
   if((kind==='escape'||kind==='roof'||kind==='skip')&&u>18.45&&u<22.48)input.jump=true
   if(!dir&&r.rise>0&&u>20.04&&u<23.3)input.jump=true
  }
  return {i,u,kind}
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
if(process.argv[1].endsWith('drive51.mjs')){
 for(const [key,route] of Object.entries(routes)){
  const out=drive(route)
  console.log(key,out.ward,out.active,out.safe,out.fail,Math.round(out.near),out.ward?out.stats.grabs:JSON.stringify(out.trace.slice(-3)))
  fs.writeFileSync('proof/v51/'+key+'.json',JSON.stringify(out))
 }
}
