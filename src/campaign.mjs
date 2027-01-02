// The former through route visits every stop of one borough, then the next.
// UI level numbers never replace a ward, shelter or resident key in v4.
import {Rescue} from './profiles.mjs'
const across=Rescue.boroughs.length, stops=Rescue.stops.length
export const levels=across*stops
export const levelOf=n=>(n%across)*stops+Math.floor(n/across)+1
export const wardAt=level=>Math.floor((level-1)/stops)+(level-1)%stops*across
export const onward=n=>wardAt(levelOf(n)%levels+1)
export const levelLabel=n=>'Level '+levelOf(n)+' / '+levels
export const archZ=roof=>roof<0?1.55:roof*34+26
const index=(i,max)=>Number.isInteger(i)&&i>=0&&i<max
export function checkpoint(m){
 const p=m.checkpoint
 if(!p||!index(p.node,levels)||!m.seen.includes(p.node)||!index(p.kit,Rescue.skills.length)||
    ![p.length,p.crossings,p.loops].every(v=>Number.isSafeInteger(v)&&v>=0)||
    !(p.roof===-1||Rescue.hubs.includes(p.roof)))return null
 return p
}
export function position(m,run){
 const point=checkpoint(m)
 const node=run?.town.node??point?.node??m.seen.at(-1)??0
 return {node,started:!!(run||point||m.seen.length),loops:point?.loops??0}
}
// A small, independent fallback survives a fall, a broken suspension or a
// reload during the crash. Only hard landing pads become respawn points.
export function markPad(s,roof){
 const t=s.town,m=t.memory
 if(!t.linear)return
 const old=checkpoint(m)
 if(old&&old.node===t.node&&old.crossings===t.crossings&&old.roof>=roof)return
 m.checkpoint={node:t.node,roof,length:t.length,crossings:t.crossings,kit:s.kit,loops:t.loops,laneSeed:t.laneSeed}
 t.save=true
 if(roof>=0)t.padAt=s.tick
}
export function startRoute(t,options){
 const p=checkpoint(t.memory)
 t.linear=true
 t.node=position(t.memory,options.resume).node
 t.loops=p?.loops??0
 // Suspensions retain their actual distance, course, followers and motion.
 // Old accounts without a suspended run continue at the last visited ward.
 if(options.resume){
  t.trail=[];t.exit=1;t.preferred=null;t.exits=Array(3).fill(onward(t.node))
  return
 }
 t.first=t.node
 // Keep the same diversions after a fall, even when only the safe pad survives.
 t.laneSeed=(p?.laneSeed??options.laneSeed??t.memory.seed)>>>0
 t.crossings=p?.crossings??levelOf(t.node)-1
 t.length=p?.length??680*t.crossings
 t.startMetres=t.length+(p?.roof>=0?archZ(p.roof):0)
 t.plan=Rescue.defaultJobs[t.node%across]
}
