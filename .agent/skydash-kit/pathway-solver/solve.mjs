import {steer as steerRoute} from './steer.mjs'
import {makeRun} from '../../../src/sim.mjs'
import {rideCorner,routes} from '../../../tests/drive52.mjs'
import {freezeRun,hydrateRun} from '../../../src/city-save.mjs'
import {contacts} from './contacts.mjs'
import {ward,signature} from '../city-generator/generate.mjs'
import {write,kit,reports} from '../common.mjs'
import data from '../../../src/wards.json' with {type:'json'}
import assert from 'node:assert/strict'
const pose=s=>[s.x,s.y,s.z].map(u=>+u.toFixed(2))
const keys={up:'KeyW',left:'KeyA',right:'KeyD',jump:'Space',slide:'KeyC',act:'KeyE'}
export function play(node,name,exit=0,ability=0,record=false,sample=()=>{}){
 const route=routes[name]??name,run=makeRun(ability,'city',undefined,undefined,{node})
 const {s,input,frame}=run,flags={},moves=[],poses=[],events=[],surfaces={},blocks=new Set(),branches=[]
 assert.equal(s.town.skyline,53)
 const target=s.town.exits[exit+1]
 let hold=0,peak=0,previous='',u,i,kind,clone,compared=0,jumps=0
 for(let t=0;t<9200&&!s.ended&&!s.restart&&!s.town.crossings;t++){
  ;({u,i,kind}=steerRoute(s,input,route,exit))
  if(name==='corner')rideCorner(s,input,t)
  blocks.add(i)
  if(!branches[i]&&u>=14)branches[i]=[kind,Math.sign(s.x)]
  const state=s.wall?'wall':s.grab?'hang':s.surface
  if(state!==previous){surfaces[state]=(surfaces[state]||0)+1;previous=state}
  if(input.jump)jumps++
  if(record){
   for(const [k,c] of Object.entries(keys)){
    if(!!input[k]!==!!flags[c])moves.push([t,c,+input[k]])
    flags[c]=input[k]
   }
   poses.push(pose(s))
  }
  if(t%6===0&&s.lens)sample(s,t,i)
  if(!clone&&name==='corner'&&s.wall){
   const resume=hydrateRun(JSON.parse(JSON.stringify(freezeRun(s))))
   assert.equal(resume.town.skyline,53)
   clone=makeRun(ability,'city',undefined,undefined,{resume,memory:structuredClone(s.town.memory)})
  }
  if(clone&&compared<120){Object.assign(clone.input,input);clone.frame(1/60);clone.s.events.length=0}
  const old=s.z;frame(1/60)
  if(clone&&compared<120){assert.deepEqual(pose(s),pose(clone.s));compared++}
  if(record)for(const e of s.events)events.push([t,e.k,+e.pan.toFixed(2)])
  s.events.length=0
  hold=s.z-old<.0001?hold+1:0
  peak=Math.max(peak,s.chain.length)
  if(hold>120)break
 }
 const ok=!!(s.town.crossings===1&&s.town.node===target&&s.safe>0&&blocks.size===20&&jumps&&peak&&
   (name!=='corner'||s.stats.transfers&&s.stats.kicks&&compared===120))
 const result={node,name,route,ability,exit,target,ward:s.town.node,ok,active:s.active,safe:s.safe,peak,jumps,kicks:s.stats.kicks||0,transfers:s.stats.transfers||0,compared,surfaces,branches}
 if(!ok)result.error={block:i,kind,u,z:s.z,x:s.x,y:s.y,reason:s.fail||'incomplete or missed exit'}
 if(record&&ok){
  const path=reports+'/ward-'+node+'-'+name
  write(path+'.json',JSON.stringify({...result,moves}));write(path+'-events.json',JSON.stringify({events,poses}))
 }
 return result
}
export const plans=node=>[['west',-1,node%5],['east',1,(node+1)%5],['weave',0,(node+2)%5],...node===0?[['corner',0,0]]:[]]
export function solve(node,record=false,sample=()=>{}){
 const checks=contacts(node)
 const runs=plans(node).map(([k,x,a])=>play(node,k,x,a,record&&[0,1,2,3,4].includes(node),sample))
 const bad=runs.filter(x=>!x.ok)
 return {node,checks,runs,ok:!bad.length&&!checks.failed.length}
}
// The isolated compiler mutates only its own JSON import. The game reads
// the accepted, packed artifact in a fresh process during verification.
export async function choose(id,initial,repairLog=[],sample=()=>{}){
 const fixes={}
 for(let pass=0;pass<4;pass++){
  const rows=pass===0&&initial?initial:await ward(id,fixes)
  data.wards[id]=rows
  const result=solve(id,false,sample)
  if(result.ok)return {rows,fixes,result}
  const issues=[...result.checks.failed,...result.runs.filter(x=>!x.ok).map(x=>[x.name,x.error.block,x.error])]
  const prior=JSON.stringify(fixes)
  for(const [,i] of issues)if(Number.isInteger(i)&&i>=0&&i<20){
   fixes[i]=pass===0?{left:'stair',right:'roof'}:pass===1?{left:'roof',right:'stair'}:{left:'stair',right:'stair'}
  }
  repairLog.push({id,pass,from:signature(rows),issues:issues.slice(0,12),fixes:structuredClone(fixes)})
  if(JSON.stringify(fixes)===prior)break
 }
 throw Error('Unresolved ward '+id+' '+JSON.stringify(repairLog.at(-1)))
}
