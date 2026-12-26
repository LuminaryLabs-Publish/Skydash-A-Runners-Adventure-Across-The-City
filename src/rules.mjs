// Skydash • metres, +z forward. Simulation time and the run clock are separate.
export const FPS=60,LIMIT=18000,LEASE=7200,WALL=25200,TARGET=60,SPAN=34
export const skills=[
 ['Air dash',0,3.5,'Burst ahead or steer sideways in midair.','#43f6f4'],
 ['Double jump',500,2.1,'Fire a second jump in midair.','#b3ff58'],
 ['Slow motion',1500,8,'Slow the city for 3 seconds. The shift clock keeps ticking.','#bd94ff'],
 ['Grapple',3000,5.5,'Swing ahead from an automatic overhead hook.','#ffd24a'],
 ['Shockwave',5000,5,'Knock nearby rails and barriers out of your way.','#ff7648']]
export const districts=['Breakwater','Jade Heights','Ochre Works','Violet Exchange','Night Market']
export const engineskin=['blaze','comet','sunny','mint','kiwi','dune','indigo','pop','orbit','fern','chili','salsa','jet','poppy','flash','swift','coral','moss','sam','opal']
export const freshSave=()=>({xp:0,best:0,kit:0,sound:true,shadows:false,reduced:false,runs:0,wins:0,evacuated:0,record:0,volume:75,spatial:true,menuFx:true,distance:100,contrast:false,scale:100,detail:0,hud:100,swap:false,buttons:0,particles:true,arrival:true,bindings:{}})
export function recover(raw){
 const q=freshSave()
 try{const o=JSON.parse(raw)
 for(const k of Object.keys(q))if(typeof o[k]===typeof q[k]&&(typeof q[k]==='boolean'||Number.isSafeInteger(o[k])&&o[k]>=0))q[k]=o[k]
 for(const [k,lo,hi] of [['volume',0,100],['distance',85,125],['hud',85,125],['scale',60,100],['detail',0,3],['buttons',0,2]])q[k]=Math.min(hi,Math.max(lo,q[k]))
 const used=new Set()
 for(const k of ['up','left','down','right','jump','slide','act']){
  const b=o?.bindings?.[k]
  if(typeof b==='string'&&/^(Key[A-OQ-Z]|Digit[0-9]|Space|ShiftLeft)$/.test(b)&&!used.has(b)){q.bindings[k]=b;used.add(b)}
 }
 if(!skills[q.kit]||skills[q.kit][1]>q.xp)q.kit=0
 }catch{}
 return q
}
export function settle(s,save){
 if(s.settled||!s.ended)return false
 s.settled=true;save.wins+=Number(s.mode==='win');save.evacuated+=s.safe;save.record=Math.max(save.record,s.best);save.xp+=s.xp;save.runs++;save.best=Math.max(save.best,s.score);return true
}
export const neutral=()=>({up:0,down:0,left:0,right:0,jump:false,slide:false,act:false})
export const zone=s=>Math.min(4,Math.floor(s.active/3600))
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
 plans.set(i,r);return r
}
export function deck(r,z){return r.y+r.rise*Math.max(0,Math.min(1,(z-r.base-18)/7))}
export const ground=z=>deck(roof(Math.floor(z/SPAN)),z)
export const bankX=r=>r.gate?0:r.bonus?r.side*4.91:Infinity
export function shuttle(s,r){return 3.86*Math.sin(s.time*1.66+r.i*1.4)}
export function sweeper(s,r){return r.side*(3.68+1.28*Math.sin(s.time*(1.8+zone(s)*.19)+r.i))}
export function sink(s,i){const x=s.broken.get(i);return x===undefined?0:Math.min(9,Math.max(0,s.time-x-.38)**2*13)}
export function fresh(kit=0){return {kit,active:0,wallTime:0,lease:LEASE,mode:'play',ended:false,settled:false,fraction:0,time:0,sub:0,
 x:0,z:1.55,y:0,h:0,vy:0,vx:0,vz:0,angle:Math.PI,dist:0,step:0,wall:0,hang:0,kick:0,vault:0,duck:0,fall:0,land:0,coyote:0,dash:0,rope:null,slow:0,cd:0,pulse:0,charge:0,
 safe:0,score:0,xp:0,combo:0,peak:0,since:0,crashes:0,best:0,restart:0,fail:'',chain:[],history:[],taken:new Set(),rewarded:new Set(),broken:new Map(),cleared:new Map(),events:[],notice:'',ttl:0,
 stats:{jumps:0,wallRuns:0,kicks:0,slides:0,vaults:0,gaps:0,near:0,uses:0,deliveries:0,shortcuts:0,moving:0,collapses:0,blasts:0}}}
export function pause(s){
 if(s.mode==='pause')s.mode='play'
 else if(s.mode==='play'&&s.lease>0)s.mode='pause'
}
const emit=(s,k,x=s.x,impact=0)=>s.events.push({k,x,impact,z:s.z,y:s.y,at:s.active/60,stage:zone(s),pan:Math.max(-1,Math.min(1,x/7)),combo:s.combo})
function popup(s,msg,ttl=47){s.notice=msg;s.ttl=ttl}
function award(s,key,xp,near=false){
 if(s.rewarded.has(key))return
 s.rewarded.add(key)
 s.combo=s.since<216?s.combo+1:1;s.peak=Math.max(s.peak,s.combo);s.since=0
 if(near){s.stats.near++;emit(s,'near');popup(s,'Close call  ×'+s.combo)}
 s.xp+=Math.max(1,Math.round((xp+Math.min(8,s.combo-1))/8));s.score+=xp*10+Math.min(15,s.combo)*5
}
function crash(s,c){
 s.crashes++;s.fail=c;s.restart=59;s.combo=0
 for(const a of s.chain)s.taken.delete(a.key)
 s.chain=[];s.history=[];s.rope=null;s.dash=s.duck=s.vault=s.wall=s.hang=s.vx=s.vz=s.vy=s.kick=0
 emit(s,'crash');popup(s,c,60)
}
export function supported(s,r,x,z){
 const a=z-r.base
 if(Math.abs(x)>7.06)return false
 if(a>29.05){
  if(r.exit==='bridge')return Math.abs(x)<2.36
  if(r.exit==='moving')return Math.abs(x-shuttle(s,r))<1.93
  return false
 }
 if(r.weak&&x*r.side>=3.35&&a>10&&a<18&&sink(s,r.i)>.36)return false
 return true
}
function remember(s,d){
 if(d<.0001)return
 s.dist+=d;s.step+=d*2.28
 const {x,z,y,h,dist,angle,step,wall,duck,kick,vault,land,dash,rope,pulse}=s
 s.history.unshift({x,y,z,h,dist,angle,step,wall,duck,kick,vault,land,dash,rope:rope?{...rope}:null,pulse})
 if(s.history.length>850)s.history.pop()
}
export function followers(s){
 const tail=[];let j=0
 for(let k=0;k<s.chain.length;k++){
  const t=s.dist-(k+1)*1.52
  while(s.history[j]&&s.history[j].dist>t)j++
  if(!s.history[j])break
  tail.push({...s.history[j],skin:s.chain[k].skin})
 }
 return tail
}
const toward=(a,b,d)=>a+Math.sign(b-a)*Math.min(d,Math.abs(b-a))
function use(s,input){
 if(s.cd||s.rope||s.restart)return
 const k=s.kit
 if((k===0||k===1)&&s.h<.08&&!s.wall)return
 if(k===0){
  const dx=input.right-input.left
  s.dash=12;s.wall=0;s.vx=dx*13;s.vz=dx?12:21;s.vy=Math.max(0,s.vy*.34);s.kick=14
 }else if(k===1){
  s.vy=10.8;s.wall=0;s.kick=14;s.duck=0
 }else if(k===2)s.slow=180
 else if(k===3){
  s.wall=s.duck=s.kick=s.dash=0
  s.rope={x:s.x,z:s.z+6,y:s.y+7.8,age:0,start:s.y}
 }else{
  s.pulse=33
  const i=Math.floor(s.z/SPAN)
  for(const r of [roof(i),roof(i+1)]){
   if(Math.hypot(r.base+14-s.z,s.x)<12&&!s.cleared.has(r.i)){
    s.cleared.set(r.i,s.time);s.stats.blasts++;award(s,'blast'+r.i,15)
   }
  }
 }
 s.cd=Math.round(skills[k][2]*60);s.stats.uses++;s.charge=27;emit(s,'ability'+k)
}
function step(s,input){
 if(s.restart){if(!--s.restart){
   const r=roof(Math.max(0,Math.floor(s.z/SPAN)))
   s.x=s.h=s.fall=s.step=s.dist=s.land=0;s.z=r.base+1.55;s.y=r.y;s.angle=Math.PI
  }return}
 if(s.since++>215)s.combo=0
 for(const k of ['kick','land','duck','vault','dash','pulse','charge','coyote'])if(s[k]>0)s[k]--
 const dx=input.right-input.left,dz=input.up-input.down,m=Math.max(1,Math.hypot(dx,dz))
 const prev=s.z,oldx=s.x,wasAir=s.h>.001,wasWall=s.wall
 const r0=roof(Math.floor(s.z/SPAN)),on=(!wasAir&&!s.fall&&!s.rope&&!s.wall)
 const speed=8.65+zone(s)*.43+Math.min(.9,s.combo*.064)
 if(!s.dash&&!s.rope){
  s.vz=toward(s.vz,speed*dz/m,(on?.78:.42))
  if(!s.kick)s.vx=toward(s.vx,dx*8.76/m,on?.97:.64)
 }
 if(input.jump&&!s.rope){
  if(s.wall){
   s.vx=-s.wall*9.35;s.vz=Math.max(s.vz,8.5);s.vy=8.6;s.wall=0;s.kick=24;s.stats.kicks++;emit(s,'kick');award(s,'kick'+r0.i,12)
  }else if((on||s.fall>0&&s.fall<=5)&&!s.vault){
   s.vy=10.45;s.h=.001;s.duck=0;s.stats.jumps++;emit(s,'jump')
  }
 }
 if(input.slide&&on&&!s.duck&&!input.jump){s.duck=44;s.stats.slides++;emit(s,'slide')}
 if(input.act)use(s,input)
 if(s.rope){
  const a=s.rope,t=++a.age/72
  // Hook follows a 12 m swing. The first third reels the cable in, then releases.
  const w=.5-.5*Math.cos(Math.PI*t)
  s.z=a.z-6+12*w;s.y=a.start+3.8*Math.sin(Math.PI*t)+(ground(a.z+6)-a.start)*t
  s.x=a.x;s.vz=8.7;s.vx=0;s.vy=0;s.angle=Math.PI
  if(t>=1){s.rope=null;s.land=9;emit(s,'land',s.x,.65)}
 }else{
  if(s.wall){s.vz=Math.max(s.vz,10.8+zone(s)*.32);s.vx=0}
  s.z=Math.max(.52,s.z+s.vz/60);s.x+=s.vx/60
  if(Math.hypot(s.vx,s.vz)>.42)s.angle=Math.atan2(s.vx,-s.vz)
 }
 const r=roof(Math.floor(s.z/SPAN)),z=s.z-r.base,floor=deck(r,s.z)
 if(!s.rope){
  if(z>=2&&z<=22&&Math.abs(s.x)>5.93){
   s.x=Math.sign(s.x)*5.93;s.vx=0
  }
  if(!s.wall&&!s.kick&&!s.dash&&z>=2&&z<20.5&&Math.abs(s.x)>=5.29&&(s.h>.22||s.vy>1)&&s.vz>2){
   s.wall=Math.sign(s.x);s.hang=0;s.stats.wallRuns++;emit(s,'wall');award(s,'wall'+r.i,20)
  }
  if(s.wall){
   s.x=s.wall*5.88;s.vx=0;s.vy=0
   s.y=toward(s.y,floor+2.22,.19)
   if(++s.hang>124||z>=20.75||dx*s.wall<0){
    s.vx=-s.wall*6;s.vy=2.5;s.kick=23;s.wall=0
   }
  }else if(s.vy!==0||wasAir||wasWall||s.dash){
   if(!s.dash){s.vy-=18.6/60;s.y+=s.vy/60}
   if(s.y<=floor&&s.vy<=0){const descending=Math.abs(s.vy);s.y=floor;s.vy=0;s.land=11;if(wasAir)emit(s,'land',s.x,Math.min(1,descending/12))}
  }else s.y=floor
 }
 s.h=Math.max(0,s.y-floor)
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
    if(Math.abs(s.vz)<4)return crash(s,'Sprint to vault')
    s.vault=25;s.vy=6.5;s.y=floor+1.08;s.h=1.08;s.stats.vaults++;emit(s,'vault')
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
 remember(s,Math.hypot(s.x-oldx,s.z-prev))
 for(const p of followers(s)){
  if(Math.abs(p.y-s.y)<((s.duck||p.duck) ? .74 : 1.33)&&Math.hypot(p.x-s.x,p.z-s.z)<.76)return crash(s,'Train collision')
 }
 for(const a of r.people){
  if(s.taken.has(a.key)||s.chain.length>=36)continue
  if(Math.hypot(s.x-a.x,s.z-a.z)<1.36&&Math.abs(s.h-(a.high?1.25:.66))<1.87){
   s.taken.add(a.key);s.chain.push(a);s.best=Math.max(s.best,s.chain.length);emit(s,'join',a.x)
  }
 }
 if(s.chain.length&&Math.abs(z-25.3)<1.28&&Math.abs(s.x-bankX(r))<(r.gate?4.93:1.86)){
  const n=s.chain.length,bonus=zone(s)===4?2:1
  s.safe+=n;s.stats.deliveries++;s.score+=n*(100+(n-1)*10)*bonus;s.xp+=n*4
  if(r.bonus){s.stats.shortcuts++;award(s,'express'+r.i,35)}
  s.chain=[];emit(s,'bank');popup(s,'+'+n+' rescued  /  ×'+Math.max(s.combo,1))
 }
}
export function advance(s,seconds,input){
 if(s.ended)return
 s.fraction+=seconds*60
 let n=Math.floor(s.fraction+1e-6);s.fraction-=n
 while(n-->0&&!s.ended){
  s.wallTime++
  if(s.mode==='pause'){
   if(--s.lease<=0){s.mode='play';popup(s,'Pause expired')}
  }else{
   s.active++;if(s.active===14400){emit(s,'warning');popup(s,'Final minute  /  2× points',100)}
   if(s.ttl>0)s.ttl--
   if(s.cd>0)s.cd--
   s.sub+=s.slow>0?.4:1
   if(s.slow)s.slow--
   if(s.sub>=.999999){
    s.sub-=1;s.time+=1/60
    step(s,input);input.jump=input.slide=input.act=false
   }
  }
  if(s.active>=LIMIT||s.wallTime>=WALL){
   s.ended=true;s.mode=s.safe>=TARGET?'win':'loss';emit(s,s.mode)
  }
 }
}
