import {levelOf,levels,onward} from './campaign.mjs'
// City progress is a view of admitted residents. No parallel save, unlock
// counters. Rescue completion is independent of the route checkpoint.
import {boroughs,stops,hubs,projects,exits,nameOf,taskValue} from './city-state.mjs'
import {Rescue} from './profiles.mjs'

const census=new WeakMap()
export const wardCount=boroughs.length*stops.length
export const goalLine='Open a shelter in every ward'

export function cityProgress(memory){
 const previous=census.get(memory)
 if(previous&&previous.total===memory.total&&previous.homes===memory.homes)return previous
 const wards=new Uint16Array(wardCount),districts=new Uint8Array(boroughs.length)
 let settled=0,shelters=0
 for(const [key,home] of Object.entries(memory.homes)){
  const node=Math.floor(+key/hubs.length)
  if(home.n<1||node<0||node>=wardCount)continue
  if(!wards[node]){settled++;districts[node%boroughs.length]++}
  wards[node]+=home.n
  shelters++
 }
 const city={total:memory.total,homes:memory.homes,wards,districts,settled,shelters,
  complete:settled===wardCount,routes:new Map()}
 census.set(memory,city)
 return city
}
export const wardScore=c=>c.settled+' / '+wardCount
export const localScore=(c,n)=>c.districts[n%boroughs.length]+' / '+stops.length
// Only offer discovery bonuses while the city still has enough targets.
// Previously suspended runs keep their target, even when partly fulfilled.
export function bonusAvailable(m,index){
 if(index===2)return wardCount-m.seen.length>=Rescue.taskTargets[2]
 if(index===1){
  let left=0
  for(const mask of m.open)for(let j=0;j<projects.length;j++)if(!(mask&(1<<j)))left++
  return left>=Rescue.taskTargets[1]
 }
 return true
}
export function sideProgress(s){
 const t=s.town,i=t.goal
 const v=taskValue(s)
 const max=Rescue.taskTargets[i]
 return t.goalMet?'Complete':Math.min(max,v).toLocaleString('en-US')+' / '+max.toLocaleString('en-US')
}
// Use the real directed exits. Prefer straight at an equal distance and
// never change a player's turn, even when a shorter route is available.
export function nextRescue(city,node){
 if(city.complete)return null
 if(city.routes.has(node))return city.routes.get(node)
 const queue=[{node,turn:null,depth:0}],seen=new Set([node])
 for(const step of queue){
  const choices=exits(step)
  for(const turn of [1,0,2]){
   const target=choices[turn]
   if(seen.has(target))continue
   const item={node:target,turn:step.turn??turn,depth:step.depth+1}
   if(!city.wards[target]){city.routes.set(node,item);return item}
   seen.add(target);queue.push(item)
  }
 }
 return null
}
export function exitLabel(city,t){
 if(t.linear)return levelOf(t.node)===levels?'FINISH  /  LEVEL '+levels:'NEXT  /  '+levelOf(onward(t.node))+'  '+nameOf(onward(t.node)).toUpperCase()
 const next=t.exits[t.exit],destination=['‹ ','↑ ','› '][t.exit]+nameOf(next).toUpperCase()
 if(city.complete)return destination
 // Keep the selected exit visible. Only suggest a change if that exit
 // already has shelter and the player hasn't chosen a turn at a break.
 if(!city.wards[next])return destination+'  /  RESCUE'
 const route=t.preferred==null&&nextRescue(city,t.node)
 if(route&&route.turn!==t.exit)return destination+'  /  '+['‹','↑','›'][route.turn]+' RESCUE'
 return destination
}
export function outcome(city,node){
 if(city.complete)return 'City restored'
 if(city.districts[node%boroughs.length]===stops.length)return boroughs[node%boroughs.length]+' restored'
 return nameOf(node)+' sheltered'
}
export function cityMoment(s,city){
 const t=s.town,age=s.tick-t.openedAt
 if(s.restart||t.openedAt==null||age<0||age>=(city.complete?Rescue.finishTicks:Rescue.wardTicks))return ''
 return outcome(city,t.openedWard)
}
export const residentCount=city=>city.total.toLocaleString('en-US')+(city.total===1?' resident':' residents')
export function citySummary(city){
 return (city.complete?'City restored':wardScore(city)+' wards sheltered')+' · '+residentCount(city)
}
export function services(t){
 return projects.filter((_,i)=>t.memory.open[t.node%boroughs.length]&(1<<i)).map(p=>p[2])
}

// A first-time player gets one instruction at a time. After the first
// delivery, preserve course warnings, section previews and rescue calls.
export function firstDelivery(s,roof){
 if(!s.town||s.town.memory.total||s.restart||s.z>27.1||s.town.walk.length)return ''
 if(!s.chain.length)return 'Run through a gold +'
 if(s.z<14.5){
  if(roof.main==='hurdle')return 'Jump the red rail'
  if(roof.main==='slide')return 'Slide under violet'
 }
 return 'Cross the green arch'
}
