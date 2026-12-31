import {Rescue} from './profiles.mjs'
// Only simulation ticks equip powers. Changing gear cannot clear cooldowns,
// cancel a swing or replenish the second jump in midair.
export function equip(s,index,xp){
 const kit=Rescue.skills[index]
 if(!Number.isInteger(index)||!kit||!s.endless&&!(xp>=kit[1]))return false
 if(s.restart||s.ended||s.mode!=='play')return false
 if(s.kit===index)return true
 if(s.charge||s.rope||s.dash||s.pulse||s.slow||s.doubleSpent||s.pendingDash){
  if(!s.ttl){s.notice='Finish your move first';s.ttl=35}
  return false
 }
 s.events.push({k:'swap',pan:0,stage:0,x:s.x,y:s.y,z:s.z,impact:0,t:s.time,at:s.active/60})
 s.kit=index;s.stats.swaps=(s.stats.swaps||0)+1
 if(s.town){s.town.offer=null;s.town.save=true}
 if(!s.ttl){s.notice=kit[0];s.ttl=40}
 return true
}
