// Course, warnings and collisions share the same fixed-step clock and world coordinates.
import courses from './encounters.json' with {type:'json'}
export const names={electric:'Live grid',fan:'Crosswind',steam:'Steam jet',crane:'Cargo swing',glass:'Glass',drone:'Drone lock',slick:'Rain slick',rotor:'Turbine',debris:'Rockfall',barrel:'Blast'}
export const advice={electric:'Jump the live grid',fan:'Lean into the wind',steam:'Wait for the vent',crane:'Slide below cargo',glass:'Sprint through glass',drone:'Dodge the beam',slick:'Brake before the blue',rotor:'Jump the blade',debris:'Clear the shadow',barrel:'Blast from cover'}
export const dimensions={electric:[1.73,1.28,.31],fan:[1.79,1.18,2.14],steam:[1.62,1.18,1.91],crane:[1.62,.63,2.04],glass:[1.86,.38,2.17],drone:[1.27,1.19,2.9],slick:[1.71,1.31,.12],rotor:[1.66,.48,1.45],debris:[1.38,.94,1.19],barrel:[1.34,.82,1.29]}
export function danger(s,r,out={}){
 const n=r.i,stage=r.level??s.entered.get(n)??Math.min(4,Math.floor(s.active/(s.limit/5)))
 const c=r.sling?{id:r.path.id,kind:'crane',period:Math.round(161/r.path.rate),offset:13,at:14,x:4.86*r.side,variant:n%3}:courses[stage*20+(r.encounter??n%20)],{kind:k,period:basePeriod,offset}=c,change=s.route?.route[n%18]
 const period=Math.round(basePeriod*(r.cadence??1))
 const phase=((s.tick+offset+(r.phase||0)+(change?.[0]||0))%period)/period,angle=phase*6.2831853
 const timed=['electric','steam','drone','debris'].includes(k)
 const hot=timed?phase>=.52&&phase<.8:k==='rotor'?Math.abs(Math.cos(angle))>.42:true
 const warn=timed&&phase>=.21&&phase<.52
 const [width,depth,height]=dimensions[k]
 const z=r.base+c.at,base=r.y+r.rise*Math.max(0,Math.min(1,(c.at-18)/7))
 const x0=c.x*(change?.[1]||1)*(s.express?1:(n<2?1.25:(stage>0&&n%4===0||stage>2&&n%5===2)?.29:1))
 let x=k==='crane'?Math.max(-5,Math.min(5,x0+Math.sin(angle)*2.29)):k==='drone'&&(warn||hot)?(s.aim.get(n)??x0):x0
 // Keep the marked centre approach open to precise rail timing. Side
 // challenges still sweep the upper line and can hit the tail independently.
 if(r.path&&Math.abs(x)<width+.68)x=(Math.sign(x)||r.side)*(width+.68)
 const y=base+(k==='drone'?3.52+.16*Math.sin(angle):k==='debris'?Math.min(6,Math.max(0,(.52-phase)*29,(phase-.8)*30)):k==='crane'?.92:0)
 const age=s.destroyed.has(n)?s.tick-s.destroyed.get(n):-1
 const variant=r.variant??change?.[2]??c.variant
 if(out.kind!==k||out.variant!==variant)out.id='sd-'+k+'-'+variant
 out.kind=k;out.variant=variant;out.key=n;out.course=c.id
 out.x=x;out.y=y+(r.sling?r.path.height:0);out.z=z;out.base=base+(r.sling?r.path.height:0);out.phase=phase;out.angle=angle
 out.hot=hot;out.warn=warn;out.width=width;out.depth=depth;out.height=height;out.age=age
 return out
}
export function contact(q,p){
 if(q.age>=0||!q.hot||p.wall||Math.abs(p.x-q.x)>q.width||Math.abs(p.z-q.z)>q.depth||p.h>=q.height)return ''
 if(q.kind==='crane'&&p.duck)return ''
 if(q.kind==='glass'&&(p.dash||Math.abs(p.vz)>=8.45))return 'shatter'
 if(q.kind==='slick'||q.kind==='fan'||q.kind==='steam'&&p.h>1)return 'stumble'
 return 'hit'
}
export function effectEvent(s,k,p,impact=0,fx=k){
 s.events.push({k,fx,x:p.x,y:p.y,z:p.z,impact,t:s.time,at:s.active/60,pan:Math.max(-1,Math.min(1,(p.x-s.x*.4)/7)),stage:s.endless?s.section%5:Math.min(4,Math.floor(s.active/(s.limit/5))),combo:s.combo})
}
export function prize(s,key,points,label){
 if(s.rewarded.has(key))return
 s.rewarded.add(key);s.score+=points;s.xp+=Math.round(points/20)
 s.notice=label+'  +'+points;s.ttl=52
 effectEvent(s,'reward',s,.1)
}
export function destroy(s,q,byPower){
 if(q.age>=0||s.destroyed.has(q.key))return
 s.destroyed.set(q.key,s.tick)
 const k=q.kind,p={...q,y:q.base+.7}
 effectEvent(s,k,p,.6,k==='glass'?'shards':k==='barrel'?'blast':'metal')
 prize(s,'destroy'+q.key,100,'Demolition')
 if(k==='barrel'){
  s.blasts.push({x:q.x-Math.sign(q.x)*1.04,y:q.base+.5,z:q.z,key:q.key,start:s.tick+12,byPower})
  s.stats.blasts++
 }
}
export function blasts(s){
 for(let j=s.blasts.length-1;j>=0;j--){
  const b=s.blasts[j],age=s.tick-b.start
  if(!age){
   effectEvent(s,'barrel',b,.8,'shock');s.stats.blasts++
   if(b.byPower)prize(s,'chain'+b.key,500,'Chain blast')
  }
  if(age>10)s.blasts.splice(j,1)
 }
}
export function closeBlast(s,p){
 return s.blasts.find(b=>!b.byPower&&s.tick>=b.start&&Math.hypot(b.x-p.x,b.z-p.z,b.y-p.y)<2.58)
}
export function playerHazard(s,q,prev){
 if(q.kind==='drone'){
  if(q.warn){
   const delta=Math.max(-.026,Math.min(.026,s.x-q.x))
   s.aim.set(q.key,q.x+delta)
  }else if(!q.hot)s.aim.delete(q.key)
 }
 if(q.z>s.z+3.4&&q.z<s.z+5.8&&Math.abs(q.x-s.x)<3.3&&!s.taught.has(q.kind)&&!s.ttl){
  s.taught.add(q.kind);s.notice=advice[q.kind];s.ttl=59
 }
 const b=closeBlast(s,s),hit=contact(q,s),k=b?'barrel':q.kind
 if(hit==='shatter'){destroy(s,q,false);return}
 if((hit||b)&&s.tick>=(s.cool.get(b?'blast'+b.key:q.key)??0)){
  const heavy=hit!=='stumble'
  s.cool.set(b?'blast'+b.key:q.key,s.tick+58)
  s.stats.impacts++;s.combo=0;s.dropped=true;s.clean=false
  if(!b&&k==='barrel')destroy(s,q,false)
  if(k==='fan')s.wind=-Math.sign(q.x)*17
  else if(k==='slick')s.skid=47
  else{
   s.vz*=heavy?.32:.68
   if(k==='glass')s.vz=-2
   if(k==='steam'){s.vy=6.8;s.h=.01}
   if(k==='crane'||k==='barrel')s.vx=-Math.sign(q.x)*4
   if(k==='electric'||k==='drone')s.stun=12
  }
  effectEvent(s,k,s,heavy?.76:.34)
  s.notice=advice[k];s.ttl=50
 }else if(prev<q.z&&s.z>=q.z&&q.hot&&q.age<0&&!hit&&!s.cool.has(q.key)&&
  (Math.abs(Math.abs(s.x-q.x)-q.width)<.38||s.h>=q.height&&s.h<q.height+.46&&Math.abs(s.x-q.x)<q.width)){
  prize(s,'dodge'+q.key,50,'Perfect dodge')
 }
}
