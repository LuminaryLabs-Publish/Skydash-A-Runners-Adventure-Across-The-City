// One bounded city slot, with the last committed version retained for recovery.
import {checkpoint} from './campaign.mjs'
import {newCity,validCity} from './city-state.mjs'
const slot='skydash.city.v4'
const maps=['stranded','cool','entered','aim','destroyed','broken','cleared']
const sets=['rewarded','taken','taught']
const omit=new Set(['events','presentation','regions','prior','lens','town','render','lastView'])
export function freezeRun(s){
 if(!s?.town||s.ended||s.restart)return null
 const out={}
 for(const [k,v] of Object.entries(s)){
  if(omit.has(k))continue
  out[k]=v instanceof Map||v instanceof Set?[...v]:v
 }
 const {memory,api,...town}=s.town
 return {...out,town}
}
export function hydrateRun(snapshot){
 if(!snapshot||snapshot.course!=='city'||!Number.isInteger(snapshot.town?.node)||snapshot.town.node<0||snapshot.town.node>=60||snapshot.ended||snapshot.restart||
 !Number.isFinite(snapshot.z)||snapshot.z<0||snapshot.z>680||!Array.isArray(snapshot.history)||snapshot.history.length>850||!Array.isArray(snapshot.chain)||snapshot.chain.length>36||!Number.isInteger(snapshot.kit)||snapshot.kit<0||snapshot.kit>4)return null
 if(snapshot.circuit!==undefined&&snapshot.circuit!==false){
  const c=snapshot.circuit
  if(!c||c.version!==61||!Number.isSafeInteger(c.completed)||c.completed<0)return null
 }
 const t=snapshot.town
 const index=(n,max)=>Number.isInteger(n)&&n>=0&&n<max
 if(t.preferred!=null&&!index(t.preferred,3))return null
 if(!index(t.first,60)||!index(t.goal,4)||!index(t.plan,5)||!index(t.exit,3)||!Array.isArray(t.trail)||t.trail.length>64||!t.trail.every(n=>index(n,60))||
  !Array.isArray(t.exits)||t.exits.length!==3||!t.exits.every(n=>index(n,60))||!Array.isArray(t.walk)||t.walk.length>36||
  !t.walk.every(w=>w&&index(w.home,360)&&index(w.job,5)&&index(w.skin,20)&&index(w.key,30720)&&Number.isFinite(w.to))||
  !Array.isArray(snapshot.falls)||!Array.isArray(snapshot.blasts)||!snapshot.stats||!snapshot.endless||
  ![snapshot.x,snapshot.y,snapshot.active,snapshot.tick,snapshot.time,snapshot.vx,snapshot.vz,t.peak,t.length,t.crossings].every(Number.isFinite)||
  !maps.concat(sets).every(k=>Array.isArray(snapshot[k])))return null
 const out=JSON.parse(JSON.stringify(snapshot))
 for(const k of maps)out[k]=new Map(out[k])
 for(const k of sets)out[k]=new Set(out[k])
 return out
}
export function vault(storage,seed=1234){
 const data={memory:newCity(seed),run:null,revision:0,offline:!storage,recovered:false}
 const read=(name)=>{
  const raw=storage.getItem(name)
  if(!raw)return false
  const d=JSON.parse(raw)
  if(!validCity(d.memory)||!Number.isSafeInteger(d.revision))throw Error('Bad slot')
  data.memory=d.memory;data.revision=d.revision
  // Ignore malformed optional checkpoint metadata without losing older cities.
  if(!checkpoint(data.memory))delete data.memory.checkpoint
  try{data.run=d.run&&hydrateRun(d.run)?d.run:null}catch{data.run=null}
  return true
 }
 let restored=false
 try{restored=read(slot)}catch{data.recovered=true}
 if(!restored)try{if(read(slot+'.old'))data.recovered=true}catch{data.offline=true}
 let known=storage&&null
 try{known=storage.getItem(slot)}catch{data.offline=true}
 data.commit=(s,keep=true)=>{
  const t=s.town
  if(!t)return false
  if(t.linear&&t.memory.checkpoint)t.memory.checkpoint.kit=s.kit
  const d={revision:data.revision+1,memory:t.memory,run:keep?freezeRun(s):null}
  const raw=JSON.stringify(d)
  // A suspension is needed only on Continue. The fallback pad lives in memory.
  // Keep an immutable serialized snapshot without parsing every checkpoint.
  let pending=keep&&d.run?raw:null,ready=null
  Object.defineProperty(data,'run',{configurable:true,enumerable:true,
   get(){if(pending){ready=JSON.parse(pending).run;pending=null}return ready},
   set(v){ready=v;pending=null}})
  data.memory=t.memory;data.revision=d.revision;t.save=false
  try{
   if(!storage)throw Error('Session')
   if(storage.getItem(slot)!==known){data.conflict=true;throw Error('Different tab')}
   if(known&&!data.recovered)storage.setItem(slot+'.old',known)
   storage.setItem(slot,raw);known=raw;data.offline=false;data.recovered=false
   if(!d.run)storage.setItem(slot+'.old',raw)
   t.api.persist.setDescriptor('slots','checkpoint',{revision:d.revision,node:t.node,active:s.active,residents:d.memory.total,suspended:!!d.run})
   return true
  }catch{data.offline=true;return false}
 }
 return data
}
