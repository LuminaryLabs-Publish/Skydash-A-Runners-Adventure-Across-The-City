import {shutterContact} from './closures.mjs'
import {markPad} from './campaign.mjs'
import {sectionNotice,circuitPace,crossingEvents,wave,crosswind} from './circuit.mjs'
import {equip} from './powers.mjs'
import {landAction,clearAir,aerialInput} from './air.mjs'
import {Rescue} from './profiles.mjs'
import {Motion} from './profiles.mjs'
import {faceContact} from './sky-contact.mjs'
import {street} from './skyline.mjs'
import {depart,cityTick,routeChoice} from './city-state.mjs'
import {support,rotor} from './crossings.mjs'
import {carry,launch,outside,followRide} from './platforms.mjs'
import {steer,release,rideWall,towerContact} from './flow.mjs'
import {downtown} from './bezier.mjs'
import {heading,climb} from './movement.mjs'
import {lens,snapshot} from './camera.mjs'
import {lane,ledge} from './routes.mjs'
import {formation} from './formation.mjs'
import {respond,action} from './followers.mjs'
import {journey,advanceJourney,streamRoof} from './endless.mjs'
import {historyAt,writeSample} from './history.mjs'
import {segment,routeState,skyStage,railFace,loadProfile,record,tape} from './express.mjs'
import {danger,contact,playerHazard,prize,effectEvent,destroy,blasts,closeBlast} from './hazards.mjs'
// Skydash • metres, +z forward. Simulation time and the run clock are separate.
export const FPS=60,LIMIT=18000,LEASE=7200,WALL=25200,TARGET=60,SPAN=34
export const skills=Rescue.skills
export const districts=['Breakwater','Jade Heights','Ochre Works','Violet Exchange','Night Market']
export const engineskin=['blaze','comet','sunny','mint','kiwi','dune','indigo','pop','orbit','fern','chili','salsa','jet','poppy','flash','swift','coral','moss','sam','opal']
export const freshSave=()=>({circuit:true,bestMeters:0,look:0,echo:true,records:{},xp:0,best:0,kit:0,sound:true,shadows:false,reduced:false,runs:0,wins:0,evacuated:0,record:0,volume:75,music:52,ambience:48,spatial:true,menuFx:true,distance:100,contrast:false,scale:100,detail:0,hud:100,swap:false,buttons:0,particles:true,arrival:true,bindings:{}})
export function recover(raw){
 const q=freshSave()
 try{const o=JSON.parse(raw)
 for(const k of Object.keys(q))if(typeof o[k]===typeof q[k]&&(typeof q[k]==='boolean'||Number.isSafeInteger(o[k])&&o[k]>=0))q[k]=o[k]
 for(const [k,lo,hi] of [['volume',0,100],['music',0,100],['ambience',0,100],['distance',85,125],['hud',85,125],['scale',60,100],['detail',0,3],['buttons',0,2]])q[k]=Math.min(hi,Math.max(lo,q[k]))
 const used=new Set()
 for(const k of ['up','left','down','right','jump','slide','act']){
  const b=o?.bindings?.[k]
  if(typeof b==='string'&&/^(Key[A-OQ-Z]|Digit[0-9]|Space|ShiftLeft)$/.test(b)&&!used.has(b)){q.bindings[k]=b;used.add(b)}
 }
 loadProfile(q,o)
 if(!skills[q.kit]||skills[q.kit][1]>q.xp)q.kit=0
 }catch{}
 return q
}
export function settle(s,save){
 if(s.settled||!s.ended)return false
 s.settled=true
 if(s.town){
  const a=s.town.memory
  s.personalBest=s.meters>a.best
  a.best=Math.max(a.best,s.meters);a.longest=Math.max(a.longest,s.active)
  return true
 }
 if(s.endless){
  s.personalBest=s.meters>save.bestMeters
  save.bestMeters=Math.max(s.meters,save.bestMeters)
  return true
 }
 record(s,save);save.wins+=Number(s.mode==='win');save.evacuated+=s.safe;save.record=Math.max(save.record,s.best);save.xp+=s.xp;save.runs++;save.best=Math.max(save.best,s.score);return true
}
export const neutral=()=>({up:0,down:0,left:0,right:0,jump:false,slide:false,act:false})
export const zone=skyStage
const heights=[0,0,1.7,3.4,3.4,1.7,0,1.7,0,0,1.7,1.7]
const plans=new Map()
export function roof(i){
 i=Math.max(0,i)
 if(plans.has(i))return plans.get(i)
 const y=heights[i%12],rise=heights[(i+1)%12]-y,base=SPAN*i,side=(i%4<2?1:-1)
 const main=['hurdle','slide','vault','slide','hurdle','vault','hurdle','slide','slide','vault','hurdle','slide'][i%12]
 const gate=i%3===2,bonus=i%6===1,exit=gate?'bridge':i%5===1?'pad':i%5===3?'moving':'gap'
 const recruits=[[0,5],[0,8.8],[0,19.5],[side*5.5,8],[-side*5.5,12],[side*5.5,16.4]]
 const people=recruits.map(([x,z],j)=>({x,z:base+z,key:i*6+j,skin:1+(i*6+j)%19,high:j>2}))
 const r={i,y,rise,base,side,gate,bonus,main,exit,people,weak:i%3!==0}
 if(plans.size>=160)plans.delete(plans.keys().next().value)
 plans.set(i,r);return r
}
export function deck(r,z){return r.y+r.rise*Math.max(0,Math.min(1,(z-r.base-18)/7))}
export const ground=z=>deck(roof(Math.floor(z/SPAN)),z)
export const bankX=r=>r.gate?0:r.bonus?r.side*4.91:Infinity
export function shuttle(s,r){return 3.86*Math.sin(s.time*1.66+r.i*1.4)}
export function sweeper(s,r){return r.side*(3.68+1.28*Math.sin(s.time*(1.8+zone(s)*.19)+r.i))}
export function sink(s,i){const x=s.broken.get(i);return x===undefined?0:Math.min(9,Math.max(0,s.time-x-.38)**2*13)}
export function fresh(kit=0,course="shift",day){return {...routeState(course,day),...(course==='endless'?journey():course==='city'?journey(1234):{}),doubleSpent:false,kit,active:0,wallTime:0,lease:LEASE,mode:'play',ended:false,settled:false,fraction:0,time:0,sub:0,
 x:0,z:1.55,y:0,h:0,vy:0,vx:0,vz:0,angle:Math.PI,dist:0,step:0,wall:0,hang:0,kick:0,vault:0,duck:0,fall:0,land:0,coyote:0,dash:0,rope:null,slow:0,cd:0,pulse:0,charge:0,
 safe:0,score:0,xp:0,combo:0,peak:0,since:0,crashes:0,best:0,restart:0,fail:'',tick:0,clean:true,dropped:false,lastSafe:0,wind:0,skid:0,stun:0,cool:new Map(),stranded:new Map(),entered:new Map(),aim:new Map(),taught:new Set(),destroyed:new Map(),blasts:[],chain:[],history:[],taken:new Set(),rewarded:new Set(),broken:new Map(),cleared:new Map(),events:[],notice:'',ttl:0,
 falls:[],stats:{boardings:0,airlifts:0,fatal:0,evades:0,grabs:0,climbs:0,catches:0,rides:0,transfers:0,precision:0,tricks:0,escapes:0,lost:0,stumbles:0,returns:0,impacts:0,jumps:0,wallRuns:0,kicks:0,slides:0,vaults:0,gaps:0,near:0,uses:0,deliveries:0,shortcuts:0,moving:0,collapses:0,blasts:0}}}
export function pause(s){
 if(s.mode==='pause')s.mode='play'
 else if(s.mode==='play'&&s.lease>0)s.mode='pause'
}
const emit=(s,k,x=s.x,impact=0,fx=k)=>effectEvent(s,k,{x,z:s.z,y:s.y},impact,fx)
function popup(s,msg,ttl=47){s.notice=msg;s.ttl=ttl}
function award(s,key,xp,near=false){
 if(s.rewarded.has(key))return
 s.rewarded.add(key)
 s.combo=s.since<216?s.combo+1:1;s.peak=Math.max(s.peak,s.combo);s.since=0
 if(near){freeze(s);s.score+=50;s.stats.near++;emit(s,'near');popup(s,'Close call  ×'+s.combo)}
 s.xp+=Math.max(1,Math.round((xp+Math.min(8,s.combo-1))/8));s.score+=xp*10+Math.min(15,s.combo)*5
}
const expressRoofs=new Map()
export function courseRoof(s,i){
 if(s.endless)return streamRoof(s,s.circuit&&s.town?Math.min(19,i):i,roof)
 const base=roof(i),t=segment(s,base.i)
 if(!t)return base
 if(!expressRoofs.has(base.i))expressRoofs.set(base.i,{...base,...t,i:base.i,bonus:false,weak:t.tower?false:base.weak})
 return expressRoofs.get(base.i)
}
function freeze(s){
 if(!s.focusDelay&&!s.slow){s.focus=13;s.focusDelay=96}
}
function crash(s,c){
 s.crashes++;s.fail=c;s.restart=59;s.combo=0
 clearAir(s);s.technique=null;s.link=s.recoverStep=s.pendingDash=s.queuedJump=s.flow=s.focus=s.crossTime=s.peel=0;s.clean=false;s.dropped=true;s.stun=s.skid=s.wind=0
 const poses=followers(s,false)
 for(const [j,a] of s.chain.entries())strand(s,a,poses[j]??s,'train')
 s.chain.length=0;s.history.length=0;s.historyHead=undefined;s.rope=null;s.dash=s.duck=s.vault=s.wall=s.hang=s.vx=s.vz=s.vy=s.kick=0
 const r=courseRoof(s,Math.floor(s.z/SPAN)),fx=c==='Train collision'?'train':c==='Moving barrier'?'sweeper':c==='Missed the roof'?(s.z-r.base<29?'fracture':r.exit==='bridge'?'bridge':r.exit==='moving'?'shuttle':'gap'):r.main==='vault'?'crate':r.main==='slide'?'overhead':'hurdle'
 emit(s,'crash',s.x,1,fx);popup(s,c,60)
}
export function supported(s,r,x,z){
 if(r.sky)return !!support(s,r,x,z,Infinity,.032)
 const a=z-r.base
 if(r.city&&Math.abs(x)>7.02)return !!support(s,r,x,z)
 if(Math.abs(x)>7.06||s.express&&z<s.wave)return false
 if(a>29.05){
  if(s.town&&r.i===19)return true
  if(r.exit==='bridge')return Math.abs(x)<2.36
  if(r.exit==='moving')return Math.abs(x-shuttle(s,r))<1.93
  return false
 }
 if(!lane(s,r,x,z))return false
 if(r.weak&&x*r.side>=3.35&&a>10&&a<18&&sink(s,r.i)>.36)return false
 return true
}
function remember(s,d){
 if(d<.0001)return
 s.dist+=d;s.step+=d*2.28
 writeSample(s)
}
// Members retain their own replay cursor. Removing a runner never teleports the people behind them.
export function followers(s,animate=true,tail=[]){
 let j=0,count=0
 for(let k=0;k<s.chain.length;k++){
  const a=s.chain[k],t=Math.min(a.cursor??Infinity,s.dist-(k+1)*Motion.spacing)
  let sample=historyAt(s,j)
  while(sample&&sample.dist>t)sample=historyAt(s,++j)
  if(!sample)break
  const pose=tail[count]??={}
  Object.assign(pose,sample)
  pose.skin=a.skin;pose.key=a.key;pose.stumble=a.stumble||0;pose.rejoining=0
  pose.missedRide=false
  if(pose.ride)followRide(s,courseRoof(s,Math.floor(pose.z/SPAN)),pose,animate?{...a}:a,k)
  else if(!animate)a.onboard=a.seatX=a.seatZ=undefined
  if(s.circuit||downtown(s))formation(s,courseRoof(s,Math.floor(pose.z/SPAN)),a,pose,k,animate)
  action(s,a,pose)
  if(animate&&a.rejoin){
   const t=Math.min(1,(s.tick-a.rejoin.tick)/24)
   if(t<1){
    for(const k of ['x','y','z'])pose[k]=a.rejoin[k]+(pose[k]-a.rejoin[k])*t
    pose.y+=.62*Math.sin(t*Math.PI);pose.rejoining=1-t
   }
  }
  count++
 }
 tail.length=count
 return tail
}
function safeSpot(s,p){
 const r=courseRoof(s,Math.floor(p.z/SPAN)),z=p.z-r.base
 if(r.city&&Math.abs(p.x)>7.02){
  const q=support(s,r,p.x,p.z)
  if(q&&!q.ride)return {x:p.x,y:q.y,z:p.z}
  return {x:Math.sign(p.x)*12.7,y:r.y,z:r.base+7}
 }
 if(s.express&&p.z<s.wave+3){const end=courseRoof(s,Math.ceil((s.wave+4)/SPAN));return {x:0,z:end.base+4,y:end.y}}
 if(z>28.92||!supported(s,r,p.x,p.z)||r.weak&&p.x*r.side>=3.35&&z>10&&z<18)
  return {x:Math.sign(p.x)*1.5,z:r.base+26.4,y:r.y+r.rise}
 return {x:p.x,z:p.z,y:ground(p.z)+ledge(s,r,p.x,p.z)}
}
function strand(s,a,p,fx){
 const point=safeSpot(s,p)
 s.stranded.set(a.key,{...point,key:a.key,skin:a.skin,cause:fx,after:s.tick+Rescue.catchDelay})
 s.stats.lost++;s.dropped=true;s.clean=false
 effectEvent(s,'lost',p,.28,fx)
}
const workspaces=new WeakMap()
function workspace(s){
 let w=workspaces.get(s)
 if(!w){
  w={poses:[],lost:new Set(),risks:[],player:{}}
  workspaces.set(s,w)
 }
 return w
}
export function trainStep(s,travel){
 let limit=s.dist
 for(let i=0;i<s.chain.length;i++){
  const a=s.chain[i]
  const target=Math.min(limit-1.32,s.dist-(i+1)*Motion.spacing)
  if(a.stumble>0)a.stumble--
  a.cursor=Math.min(target,(a.cursor??target)+(a.stumble?0:travel+Rescue.catchup))
  limit=a.cursor
 }
 const w=workspace(s),lost=w.lost,poses=followers(s,false,w.poses)
 if(lost.size)lost.clear()
 let numRisks=0
 for(let j=0;j<poses.length;j++){
  const p=poses[j],a=s.chain[j],r=courseRoof(s,Math.floor(p.z/SPAN)),z=p.z-r.base
  if(a.cool>s.tick)continue
  if(p.missedRide){strand(s,a,p,'shuttle');lost.add(a.key);continue}
  let n=0
  while(n<numRisks&&w.risks[n].key!==r.i)n++
  const dangerHere=w.risks[n]??={}
  if(n===numRisks){danger(s,r,dangerHere);numRisks++}
  if(r.sky)dangerHere.hot=dangerHere.warn=false
  if(r.circuit&&(r.circuit.beat==='grid'||r.circuit.beat==='press')&&!s.cleared.has(r.i)){
   const press=r.circuit.beat==='press',phase=wave(r.circuit,s.time)
   Object.assign(dangerHere,{x:0,z:r.base+14,age:-1,kind:press?'crane':'electric',height:press?2.16:.53,
    width:Math.min(r.circuit.width/2,2.44),depth:.68,hot:phase===2,warn:phase===1})
  }
  if(!r.city||Math.abs(p.x)<=7)respond(s,a,p,r,dangerHere)
  let hit=contact(dangerHere,p),cause=dangerHere.kind
  if(rotor(s,r,p)){hit='hit';cause='rotor'}
  if(hit==='shatter'){destroy(s,dangerHere,false);hit=''}
  if(closeBlast(s,p)){hit='hit';cause='barrel'}
  if(!s.cleared.has(r.i)&&!p.rope){
   if(Math.abs(z-14)<.46&&Math.abs(p.x)<(r.sky?2.48:3.32)){
    if(r.main==='hurdle'&&p.h<1.12){hit='hit';cause='hurdle'}
    if(r.main==='slide'&&!p.duck&&p.h<2.14){hit='hit';cause='overhead'}
    if(r.main==='vault'&&!p.vault&&p.h<.94){hit='stumble';cause='crate'}
   }
   if(!r.sky&&!r.gate&&zone(s)>=1&&Math.abs(z-22)<.44&&Math.abs(p.x-sweeper(s,r))<1.09&&p.h<1.14){hit='hit';cause='sweeper'}
  }
  if(!p.wall&&!p.rope&&p.h<.01){
   if(r.weak&&Math.abs(p.x)<7.02&&p.x*r.side>=3.35&&z>10&&z<18&&!s.broken.has(r.i))s.broken.set(r.i,s.time)
   a.miss=supported(s,r,p.x,p.z)?0:(a.miss||0)+1
   if(a.miss>5){hit='hit';cause=z<29?'fracture':r.exit==='moving'?'shuttle':r.exit==='bridge'?'bridge':'gap'}
  }else a.miss=0
  if(!a.miss&&!a.move&&supported(s,r,p.x,p.z))a.grabbed=false
  if(hit==='hit'){
   if(cause==='barrel'&&dangerHere.kind==='barrel')destroy(s,dangerHere,false)
   if(s.endless&&r.path&&p.upper&&['crane','sweeper','barrel','rotor'].includes(cause)){
    a.miss=6;a.grabbed=true
   }
   if(s.endless&&a.miss>5){
    const reach=z>32.25||z<30.42&&z>29||z>=10&&z<18&&Math.abs(p.x)<4.9
    if(reach&&!a.grabbed){
     a.grabbed=true;a.move={kind:'grab',start:s.tick,until:s.tick+32};a.miss=0
     s.stats.catches++;effectEvent(s,'grab',p,.24,'wall');continue
    }
    if(!reach||a.grabbed){
     s.stats.fatal++;s.stats.lost++;s.clean=false;s.dropped=true
     if(s.falls.length===4)s.falls.shift()
     s.falls.push({key:a.key,skin:a.skin,x:p.x,y:p.y,z:p.z,at:s.tick,vz:p.vz||0})
     effectEvent(s,'fatal',p,.69,'rubble');lost.add(a.key);continue
    }
   }
   strand(s,a,p,cause);lost.add(a.key)
  }else if(hit==='stumble'){
   a.stumble=12;a.cool=s.tick+56;s.stats.stumbles++
   effectEvent(s,'trip',p,.16,cause)
  }
 }
 if(lost.size){
  let n=0
  for(const a of s.chain)if(!lost.has(a.key))s.chain[n++]=a
  s.chain.length=n
  n=0
  for(const p of poses)if(!lost.has(p.key))poses[n++]=p
  poses.length=n
  const fell=s.falls.at(-1)?.at===s.tick
  const missed=!fell&&[...lost].some(id=>s.stranded.get(id)?.cause==='shuttle')
  s.notice='−'+lost.size+(fell?'  •  Lost over the edge':missed?'  •  Missed ride · turn back':'  •  Turn back to rescue');s.ttl=67
 }
 for(const [key,p] of s.stranded){
  if(Math.abs(s.z-p.z)>Rescue.guideRange)continue
  if(!supported(s,courseRoof(s,Math.floor(p.z/SPAN)),p.x,p.z))Object.assign(p,safeSpot(s,p))
  if(p.after<=s.tick&&s.chain.length<36&&Math.hypot(p.x-s.x,p.z-s.z)<Rescue.catchRadius&&Math.abs(s.y-p.y)<Rescue.catchHeight){
   s.stranded.delete(key);s.chain.push({key,skin:p.skin,cool:s.tick+Rescue.joinShield,rejoin:{x:p.x,y:p.y,z:p.z,tick:s.tick}})
   s.best=Math.max(s.best,s.chain.length);s.stats.returns++
   prize(s,'return'+key,75,'Comeback');effectEvent(s,'recover',p,.26)
  }
 }
 return poses
}
const toward=(a,b,d)=>a+Math.sign(b-a)*Math.min(d,Math.abs(b-a))
function use(s,input){
 if(s.cd||s.rope||s.restart)return
 const k=s.kit
 if((k===0||k===1)&&s.h<.08&&!s.wall)return
 if(k===0){
  const dx=input.right-input.left
  s.dash=Rescue.dashTicks;s.wall=0;s.facade=false;s.vx=dx?dx*13:downtown(s)?s.vx:0;s.vz=downtown(s)?Math.max(s.vz,dx?12:21):dx?12:21;s.vy=Math.max(0,s.vy*.34);s.kick=14
 }else if(k===1){
  if(s.doubleSpent||s.vault||s.wall)return
  s.doubleSpent=true;s.vy=Rescue.doubleImpulse;s.wall=0;s.kick=14;s.duck=0
 }else if(k===2)s.slow=Rescue.slowTicks
 else if(k===3){
  s.wall=s.duck=s.kick=s.dash=0
  s.ride=null;s.airX=s.airZ=s.liftOff=0
  s.rope={x:s.x,z:s.z+6,y:s.y+7.8,age:0,start:s.y}
 }else{
  s.pulse=Rescue.pulseTicks
  const i=Math.floor(s.z/SPAN)
  for(const r of [courseRoof(s,i),courseRoof(s,i+1)]){
   const q=danger(s,r)
   if(!r.sky&&['barrel','glass','debris','drone','rotor'].includes(q.kind)&&Math.hypot(q.z-s.z,q.x-s.x)<12)destroy(s,q,true)
   if((!r.sky||r.main!=='none')&&Math.hypot(r.base+14-s.z,s.x)<12&&!s.cleared.has(r.i)){
    s.cleared.set(r.i,s.time);s.stats.blasts++;award(s,'blast'+r.i,15);effectEvent(s,'break',{x:0,y:r.y+1,z:r.base+14},.4,'rubble')
   }
  }
 }
 s.cd=Math.round(skills[k][2]*60);s.stats.uses++;s.charge=27;emit(s,'ability'+k)
}
function step(s,input){
 s.tick++;blasts(s)
 if(input.swap!=null){
  equip(s,input.swap,input.unlockedXP)
  delete input.swap;delete input.unlockedXP
 }
 if(s.town)cityTick(s)
 while(s.falls.length&&s.tick-s.falls[0].at>=86)s.falls.shift()
 if(s.restart){if(!--s.restart){
   if(s.endless){s.ended=true;s.mode='loss';emit(s,'loss');return}
   if(s.kit===1){s.doubleSpent=false;s.cd=0}
   const r=courseRoof(s,Math.max(0,Math.floor(s.z/SPAN)))
   if(s.express)s.wave=Math.min(s.wave,r.base-21)
   s.x=s.h=s.fall=s.step=s.dist=s.land=0;s.z=r.base+1.55;s.y=r.y;s.upper=s.grab=s.corner=0;s.angle=Math.PI
  }return}
 if(s.express){
  const old=s.wave
  s.wave=Math.min(4*SPAN,s.wave+5.9/60)
  if(Math.floor(old/SPAN)<Math.floor(s.wave/SPAN)&&s.wave>0){if(s.wave>=SPAN)s.stats.escapes++;effectEvent(s,'rumble',{x:0,y:ground(s.wave),z:s.wave},.35,'rubble')}
 }
 if(s.since++>215)s.combo=0
 for(const k of ['recoverStep','peel','flow','brace','flip','crossTime','kick','land','duck','vault','dash','pulse','charge','coyote'])if(s[k]>0)s[k]--
 const dx=input.right-input.left,dz=input.up-input.down,intent=heading(dx,dz)
 const reactive=!!s.circuit||downtown(s)
 if(reactive&&!input.jump)release(s,dx,dz)
 if(s.wall||s.rope||s.grab)s.queuedJump=0
 const prev=s.z,oldx=s.x,wasAir=s.h>.001,wasWall=s.wall
 const r0=courseRoof(s,Math.floor(s.z/SPAN)),on=(!wasAir&&!s.fall&&!s.rope&&!s.wall)
 const speed=s.stun>0?1.8:Motion.speed+(r0.circuit?circuitPace(s,r0,on,dz):0)+zone(s)*.43+(s.endless?s.intensity*1.25:0)+Math.min(.9,s.combo*.064)+(s.flow?Motion.boostSpeed:0)
 if(s.stun)s.stun--
 if(!s.dash&&!s.rope){
  if(reactive){
   const drift=crosswind(r0,s.z)
   steer(s,drift?{z:intent.z,x:intent.x+drift/Motion.side}:intent,on,speed)
  }
  else{
  s.vz=toward(s.vz,speed*intent.z,(s.skid&&on?.108:on?.78:.42))
  if(!s.kick)s.vx=toward(s.vx,intent.x*Motion.side,s.skid&&on?.115:on?.97:.64)
  }
  if(s.wind){s.vx+=Math.sign(s.wind)*1.02;s.wind-=Math.sign(s.wind)}
 }
 if(reactive){
  // Queue a late press only on the way down and only if it cannot spend
  // Double Jump. Turning or a new contact never creates a jump by itself.
  if(input.jump&&!on&&s.h<Motion.lateJumpHeight&&s.vy<0&&!s.wall&&!s.grab&&!s.rope&&(s.kit!==1||s.doubleSpent))s.queuedJump=Motion.buffer
  else if(s.queuedJump>0){
   if(on){input.jump=true;s.queuedJump=0}
   else s.queuedJump--
  }
 }
 if(s.ride)carry(s,r0,input.jump)
 if(s.skid)s.skid--
 if(reactive&&input.jump&&s.grab){
  s.grab=0;s.grip=null;s.vy=Motion.ledgeLaunch;s.h=.2;s.kick=9;s.vx+=dx*1.6;s.stats.jumps++;emit(s,'jump')
 }else if(input.jump&&!s.rope&&!s.grab){
  if(s.wall){
   s.facade=false
   const cross=dx===-s.wall
   s.lastWall=s.wall;s.crossTime=cross?60:0
   s.vx=-s.wall*(cross?15.8:9.35)+(s.endless?dx*.9:0);s.vz=Math.max(s.vz,8.5)+(s.flow&&cross?Motion.wallBoost:0);s.vy=cross?6.3:8.6;s.wall=0;s.kick=reactive?(cross?20:12):cross?39:24;s.stats.kicks++;emit(s,'kick');award(s,'kick'+r0.i,12);prize(s,'chainWall'+r0.i,100,'Wall chain')
  }else if((on||r0.sky&&s.coyote>0||s.fall>0&&s.fall<=5)&&!s.vault){
   s.queuedJump=s.coyote=0;s.vy=Motion.jump;s.h=.001;s.duck=0;s.stats.jumps++;emit(s,'jump')
  }else if(s.kit===1&&wasAir&&!s.vault)use(s,input)
 }
 if(input.slide&&!on&&!s.wall&&!s.rope&&!s.vault&&!s.fall){
  aerialInput(s,dx,emit)
 }
 if(input.slide&&on&&!s.duck&&!input.jump){s.duck=44;if(s.endless&&s.vz>7)s.vz+=1.2;s.stats.slides++;emit(s,'slide')}
 // Only buffer an aerial dash on the actual launch tick, never fire it from idle.
 if(input.act&&s.kit===0&&s.h<.08&&s.vy>0&&!s.cd)s.pendingDash=Motion.commandGrace
 else if(s.pendingDash>0){
  if(s.h>=.08&&!s.grab&&!s.rope){use(s,input);s.pendingDash=0}
  else s.pendingDash--
 }else if(input.act&&!s.grab&&!(s.kit===1&&input.jump))use(s,input)
 if(s.rope){
  const a=s.rope,t=++a.age/72
  // Hook follows a 12 m swing. The first third reels the cable in, then releases.
  const w=.5-.5*Math.cos(Math.PI*t)
  if(reactive){
   s.vx=toward(s.vx,dx*7,.45)
   s.x+=s.vx/60
   s.vz=toward(s.vz,10+5*Math.sin(Math.PI*t)+dz*1.5,.37)
   s.z+=s.vz/60
  }else s.z=a.z-6+12*w;
  const end=reactive?s.z:a.z+6
  const destination=s.endless&&(r0.sky||Math.abs(reactive?s.x:a.x)>7.02)?support(s,courseRoof(s,Math.floor(end/SPAN)),reactive?s.x:a.x,end,r0.sky?a.start+2.7:Infinity)?.y:undefined
  s.y=a.start+3.8*Math.sin(Math.PI*t)+((destination??ground(end))-a.start)*t
  if(reactive){
   s.angle=Math.atan2(s.vx,-s.vz)
   s.h=Math.max(.01,s.y-(destination??ground(end)))
   if(input.jump&&t>.08){s.rope=null;s.vy=6.3;s.kick=10}
  }else{s.x=a.x;s.vz=8.7;s.vx=0;s.vy=0;s.angle=Math.PI}
  if(t>=1){s.rope=null;s.land=9;emit(s,'land',s.x,.65)}
 }else{
  if(s.wall&&!reactive){s.vz=Math.max(s.vz,10.8+zone(s)*.32);s.vx=0}
  s.z=Math.max(s.town&&s.circuit?0:.52,s.z+s.vz/60);s.x+=s.vx/60
  if(Math.hypot(s.vx,s.vz)>.42)s.angle=Math.atan2(s.vx,-s.vz)
 }
 if(s.endless&&!s.rope)launch(s)
 if(s.town&&!s.circuit&&s.z>679.5)s.z=679.5
 if(s.town&&s.circuit&&s.z>=680){s.overrun=s.z-680;s.z=680}
 if(s.endless&&!s.town&&advanceJourney(s,roof)){
  emit(s,'sector',s.x,.45,'rush');popup(s,'District '+(s.section+1)+'  /  '+s.meters+' m',95)
 }
 const r=courseRoof(s,s.town?Math.min(19,Math.floor(s.z/SPAN)):Math.floor(s.z/SPAN))
 if(r.closure)shutterContact(s,r.closure,oldx,prev)
 if(reactive)towerContact(s,r,oldx,prev)
 const u=s.z-r.base
 if(!r.sky&&reactive&&u>=5.4&&u<=20.8&&r.openSide!==Math.sign(oldx)&&Math.abs(oldx)>7.02&&Math.abs(s.x)<=7.02&&s.y<r.y+4.1){
  s.x=Math.sign(oldx)*7.035;s.vx=0
 }
 const z=s.z-r.base,base=deck(r,s.z),isSide=r.city&&Math.abs(s.x)>7.02,floor=!r.sky&&!isSide&&r.path&&!s.rope?climb(s,r,base,prev,dx):base
 if(!s.entered.has(r.i))s.entered.set(r.i,r.level??zone(s))
 if(r.sky){
  const touch=faceContact(s,r,s.prior,dx,emit,award)
  if(!s.rope&&!touch){
   outside(s,r,{x:oldx,z:prev,y:s.y},on,dx,emit,prize)
   if(on&&s.h>0&&s.vy<0&&!s.grab&&!s.wall)s.coyote=Motion.coyote
   if(s.h===0)s.coyote=0
  }
  if(s.y<=street){s.y=street;return crash(s,'Street contact')}
  if(rotor(s,r,s))return crash(s,'Rotor strike')
  if(r.circuit)crossingEvents(s,r,prev,emit)
  if(!s.cleared.has(r.i)&&!s.rope&&Math.abs(z-14)<.45&&Math.abs(s.x)<2.48){
   if(r.main==='hurdle'&&s.h<1.12)return crash(s,'Jump the red rail')
   if(r.main==='slide'&&!s.duck&&s.h<2.14)return crash(s,'Slide under violet')
   if(r.main==='vault'&&!s.vault&&s.h<.94){
    s.vault=20;s.vy=6.32;s.y+=.18;s.h=.18;s.flow=33;s.stats.vaults++;emit(s,'vault')
   }
  }
  if(prev<r.base+22.5&&z>=22.5){
   award(s,'roof'+r.i,14);emit(s,'clear')
  }
 }else if(isSide&&!s.rope){
  outside(s,r,{x:oldx,z:prev,y:s.y},on,dx,emit,prize)
  if(s.y<base-6.2)return crash(s,'Missed the roof')
  if(rotor(s,r,s))return crash(s,'Rotor strike')
 }else{
 if(!s.rope){
  if(!isSide&&s.surface){s.surface='';if(reactive)s.contactKey='';s.ride=null;s.grip=null;s.grab=0;s.facade=false;s.wall=0}
  const face=railFace(s,r)
  const wallZone=!r.city||z>=5.4&&z<=20.8&&r.openSide!==Math.sign(s.x)
  const inner=!r.city||Math.abs(oldx)<=face+.18||!!s.wall
  if(wallZone&&inner&&z>=2&&z<=22&&Math.abs(s.x)>face+.05){
   s.x=Math.sign(s.x)*(face+.05);s.vx=0
  }
  if(wallZone&&inner&&!s.wall&&!s.kick&&!s.grab&&!s.dash&&z>=2&&z<20.5&&(!reactive||dx*Math.sign(s.x)>0||s.vx*Math.sign(s.x)>1.25)&&Math.abs(s.x)>=face-(reactive?.31:s.endless?.84:.59)&&(s.h>.22||s.vy>1)&&s.vz>2){
   s.wall=Math.sign(s.x)
   if(s.endless&&s.corner===s.wall&&s.cornerUntil>s.tick&&s.cornerRoof!==r.i){
    s.flow=82;s.stats.transfers++;prize(s,'round'+r.i,210,'Corner link');s.corner=0
   }
   s.cornerRoof=r.i
   if(s.crossTime&&s.lastWall===-s.wall){
    s.flow=72;s.crossTime=0;s.stats.transfers++;prize(s,'transfer'+r.i,250,'Wall transfer');freeze(s)
   }
   if(r.train){s.stats.rides++;prize(s,'ride'+r.i,240,'Train surf');emit(s,'rail',s.x,.33,'metal')}
   s.hang=s.peel=0;s.stats.wallRuns++;emit(s,'wall');award(s,'wall'+r.i,20)
  }
  if(s.wall){
   if(reactive)rideWall(s,floor,s.wall,face,dx,r.train)
   else{
   s.x=s.wall*face;if(r.train)s.vz=Math.max(s.vz,12.5);s.vx=0;s.vy=0
   s.y=toward(s.y,base+Math.max(2.22,floor-base+.19),.19)
   if(dx*s.wall>=0)s.peel=0
   else if(!s.peel)s.peel=8
   if(++s.hang>124||z>=20.75||s.peel===1){
    if(s.endless){s.flow=45;s.corner=s.wall;s.cornerUntil=s.tick+112}
    s.vx=-s.wall*6;s.vy=2.5;s.kick=23;s.wall=0
   }
   }
  }else if(s.grab){s.vy=0}
  else if(s.vy!==0||wasAir||wasWall||s.dash){
   if(!s.dash){s.vy-=Motion.gravity/60;s.y+=s.vy/60}
   if(s.y<=floor&&s.vy<=0){
    if(wasAir&&supported(s,r,s.x,s.z)){
     landAction(s,r,emit)
    }else clearAir(s)
    const descending=Math.abs(s.vy);s.contactSpeed=descending;s.y=floor;s.vy=0;s.land=11;if(wasAir)emit(s,'land',s.x,Math.min(1,descending/12))}
  }else s.y=floor
 }
 s.h=Math.max(0,s.y-floor)
 if(s.kit===1&&s.doubleSpent&&!s.grab&&!s.h&&!s.wall&&supported(s,r,s.x,s.z)){
  s.doubleSpent=false;s.cd=0
 }
 if(r.exit==='pad'&&z>=26&&z<27.6&&Math.abs(s.x)<2.14&&s.h<.1&&!s.rope&&s.vy<=0){
  s.vy=11.67;s.h=.01;s.stats.jumps++;s.duck=0;emit(s,'spring')
 }
 if(!s.h&&!s.wall&&!s.rope){
  if(r.weak&&s.x*r.side>=3.35&&z>10&&z<18&&!s.broken.has(r.i)){s.broken.set(r.i,s.time);s.stats.collapses++;emit(s,'break')}
  if(!supported(s,r,s.x,s.z)){if(++s.fall>5)return crash(s,'Missed the roof')}else{
   s.fall=0
   if(z>29&&r.exit==='moving'&&!s.rewarded.has('moving'+r.i)){s.stats.moving++;award(s,'moving'+r.i,23)}
  }
 }else s.fall=0
 if(prev<r.base&&s.h>.03){s.stats.gaps++;award(s,'gap'+r.i,6);emit(s,'clear')}
 if(!s.cleared.has(r.i)){
  const d=Math.abs(s.x)
  if(Math.abs(z-14)<.46&&d<3.32&&!s.rope){
   if(r.main==='vault'&&s.h<.94&&!s.vault){
    if(Math.abs(s.vz)<4&&!reactive)return crash(s,'Sprint to vault')
    if(s.endless)s.flow=33
    if(reactive){
     const force=Math.min(1,Math.abs(s.vz)/10)
     s.vault=Math.round(29-10*force);s.vy=5.6+force;s.vz*=.72+.28*force
     s.y=Math.max(s.y,floor+.16);s.h=s.y-floor
    }else{s.vault=25;s.vy=6.5;s.y=floor+1.08;s.h=1.08}
    s.stats.vaults++;emit(s,'vault')
   }
   if(r.main==='hurdle'&&s.h<1.12)return crash(s,'Jump the red rail')
   if(r.main==='slide'&&!s.duck&&s.h<2.14)return crash(s,'Slide under violet')
  }
  if(prev<r.base+14&&z>=14){
   award(s,'rail'+r.i,11,(d>3.32&&d<4.24)||(r.main==='hurdle'&&s.h<1.64&&s.h>=1.12))
   emit(s,'clear')
  }
 }
 const sw=sweeper(s,r)
 if(!r.gate&&Math.abs(z-22)<.44&&Math.abs(s.x-sw)<1.09&&s.h<1.14&&zone(s)>=1&&!s.cleared.has(r.i))return crash(s,'Moving barrier')
 if(prev<r.base+22&&z>=22&&zone(s)>=1&&!r.gate&&Math.abs(s.x-sw)<1.8)award(s,'sweep'+r.i,14,true)
 playerHazard(s,danger(s,r,workspace(s).player),prev)
 if(!s.h&&!s.ride)s.airX=s.airZ=s.liftOff=0
 }
 if(s.circuit)sectionNotice(s)
 const travel=Math.hypot(s.x-oldx,s.z-prev)
 remember(s,travel)
 for(const p of trainStep(s,travel)){
  if(Math.abs(p.y-s.y)<((s.duck||p.duck) ? .74 : 1.33)&&Math.hypot(p.x-s.x,p.z-s.z)<.76)return crash(s,'Train collision')
 }
 for(const a of r.people){
  if(s.taken.has(a.key)||s.chain.length>=36)continue
  if((a.y===undefined||Math.abs(a.y-s.y)<1.8)&&Math.hypot(s.x-a.x,s.z-a.z)<1.36&&Math.abs(s.h-(a.high?1.25:.66))<1.87){
   s.taken.add(a.key);s.chain.push({...a});s.best=Math.max(s.best,s.chain.length);emit(s,'join',a.x)
  }
 }
 if(s.express&&!s.lift&&r.gate&&r.i>=s.extract&&Math.abs(z-25.3)<1.28&&Math.abs(s.x)<4.93){
  s.lift=true;prize(s,'lift',400,'Sky lift')
 }
 if(s.town){
  // This point is beyond the obstacle and inside the fixed shelter deck.
  if(r.station&&z>=26&&z<=32&&s.town.linear&&!s.restart&&s.y>=r.y+r.rise-.15&&!s.fall)markPad(s,r.i)
  if(s.chain.length&&r.station&&z>=23.7&&z<=27.1&&Math.abs(s.x)<5.3)depart(s,r,followers(s))
  if(r.i===19&&z>27&&s.chain.length)depart(s,r,followers(s))
  routeChoice(s,input,()=>fresh(s.kit,'city',s.day))
  return
 }
 if(s.chain.length&&Math.abs(z-25.3)<1.28&&Math.abs(s.x-bankX(r))<(r.gate?4.93:1.86)){
  const n=s.chain.length,bonus=zone(s)===4?2:1
  s.safe+=n;s.stats.deliveries++;s.score+=n*(100+(n-1)*10)*bonus;s.xp+=n*4
  if(r.bonus){s.stats.shortcuts++;prize(s,'express'+r.i,200,'Shortcut')}
  if(!s.dropped&&n>=3)prize(s,'line'+r.i,300,'Full train')
  s.dropped=false
  s.chain.length=0;emit(s,'bank');popup(s,'+'+n+' rescued  /  '+(s.ttl===52?s.notice:'×'+Math.max(s.combo,1)))
 }
}
export function advance(s,seconds,input,readInput){
 if(s.ended)return
 s.fraction+=seconds*60
 let n=Math.floor(s.fraction+1e-6);s.fraction-=n
 while(n-->0&&!s.ended){
  s.wallTime++
  const before=s.active
  if(s.mode==='pause'){
   if(!s.town&&--s.lease<=0){s.mode='play';popup(s,'Pause expired')}
  }else{
   if(readInput)readInput(s,input)
   s.active++;if(!s.endless&&s.active===14400){emit(s,'warning');popup(s,'Final minute  /  2× points',100)}
   if(s.ttl>0)s.ttl--
   if(s.cd>0&&(!s.doubleSpent||s.cd>1))s.cd--
   s.rate=s.slow>0?.4:s.focus>0?.54:1
   s.sub+=s.rate
   if(s.focus)s.focus--;if(s.focusDelay)s.focusDelay--
   if(s.slow)s.slow--
   if(s.sub>=.999999){
    snapshot(s);s.sub=Math.max(0,s.sub-1);s.time+=1/60
    step(s,input);input.jump=input.slide=input.act=false
   }
  }
  if(s.active!==before)lens(s)
  if(s.active===before||s.endless)continue
  tape(s)
  if(s.mode==='play'&&s.active>0&&s.active%(s.limit/5)===0){
   if(s.clean&&s.safe>s.lastSafe)prize(s,'clean'+s.active,1000,'Flawless district')
   s.lastSafe=s.safe;s.clean=true
  }
  if(s.active>=s.limit||s.wallTime>=WALL){
   s.ended=true;s.mode=s.safe>=s.target&&(!s.express||s.lift)?'win':'loss';emit(s,s.mode)
  }
 }
}
