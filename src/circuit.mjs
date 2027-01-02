// The distance axis belongs to the trip. Ward addresses, gate keys and the
// player's high water mark have different lifetimes. Never use them as a seed.
import {Circuit} from './profiles.mjs'
import {effectEvent,prize,playerHazard} from './hazards.mjs'
import {smooth} from './bezier.mjs'
const {span,legs,blend}=Circuit
export const lapLength=span*legs.length
export const metres=(s,z=s.z)=>(s.town?.length||0)+z
export const beginCircuit=(distance=0)=>({version:61,completed:Math.floor(distance/span)})
export function sectionAt(distance){
 const d=Math.max(0,distance),number=Math.floor(d/span),index=number%legs.length
 const lap=Math.floor(number/legs.length),local=d-number*span
 const incoming=local<blend
 const from=incoming?number-1:number
 const fraction=number===0&&incoming?1:smooth((local+(incoming?blend:-span+blend))/(2*blend))
 return {number,index,lap,local,remaining:span-local,profile:legs[index],
  from:legs[(from+legs.length)%legs.length],to:legs[(from+1)%legs.length],fraction}
}
export const mixField=(at,key,base=0)=>(at.from[key]??base)*(1-at.fraction)+(at.to[key]??base)*at.fraction
export function routeLabel(s){
 const a=sectionAt(metres(s)),next=legs[(a.index+1)%legs.length]
 return a.remaining<=blend?'› '+next.name+'  '+Math.ceil(a.remaining)+'m':
  String(a.index+1).padStart(2,'0')+'  '+a.profile.name+'  '+Math.ceil(a.remaining)+'m'
}
export function sectionNotice(s){
 if(!s.circuit)return
 const at=sectionAt(metres(s))
 if(at.number<=s.circuit.completed)return
 s.circuit.completed=at.number
 if(s.town)s.town.save=true
 const loop=at.index===0
 s.score+=loop?Circuit.lapBonus:Circuit.clearBonus
 s.stats.sections=at.number
 if(loop)s.stats.laps=at.lap
 s.notice=(loop?'Lap '+(at.lap+1):at.profile.name)+'  /  '+at.profile.hint
 s.ttl=135
 effectEvent(s,'sector',s,.36,'rush')
}
// A roof is immutable after streaming. Sample its challenge at the centre,
// its approach and weather continuously. Crossing a seam cannot swap a floor.
export function planBlock(s,r,source){
 const d=metres(s,r.base+15.5),at=sectionAt(d),p=at.profile
 const index=Math.floor(at.local*p.beats.length/span),beat=p.beats[index]
 const side=(Math.floor(d/34)%2?1:-1),level=Math.min(Circuit.loopLimit,at.lap)
 const width=Math.max(1.54,p.width-(p.taper||0)*at.local/span-.115*level)
 const data=r.circuit={beat,side,index,p,level,width,d,spans:[],rides:[]}
 // Factory side lanes, stairs and landings remain attached. Replace only
 // the central challenge. Every variation joins the same two level pads.
 const plates=source.plates.filter(q=>q.side!==0&&
  (q.kind==='catwalk'||q.start>=7.59&&q.end<=23.41&&q.kind!=='perch'))
 const flat=(kind,start,end,grade)=>plates.push({kind,start,end,grade,x:0,w:15.2,y:0,side:0,slope:0})
 flat('hub',0,7.6,0);flat('haven',23.4,34,1)
 if(beat==='wall'){
  // Two continuous wall chords with room to run along the inner face.
  for(const [start,end,tag] of [[7.6,15,'front'],[15,23.4,'return']]){
   plates.push({kind:'shaft',side:0,x:side*2.92,w:2.18,start,end,tag,grade:0,y:7.4,slope:0})
  }
 }
 const rail=['hurdle','slide','vault'].includes(beat)?beat:'none'
 const profile=[source.profile[0],source.profile[1],p.trim]
 return {...source,name:p.name,profile,entry:true,exit:true,center:rail,plates}
}
export function buildCrossing(r){
 const c=r.circuit,{p,side:f,beat:b,width:w,spans,rides,level}=c
 const a=7.6,e=23.4,Y=r.y,H=Y+r.rise
 const shift=(p.shift??1.55)*f,gap=(p.gap??4.85)+level*.18
 const halfway=Y+r.rise*.5
 const add=(lo,hi,x0,x1,y0,y1,width,style=b)=>{
  const d=hi-lo,z=r.base+(lo+hi)*.5
  const q={key:'span-'+r.i+'-'+spans.length,kind:'run',sky:true,style,side:Math.sign(x0+x1),
   w:width,d,z,x:(x0+x1)*.5,y:(y0+y1)*.5,slope:(x1-x0)/d,pitch:(y1-y0)/d,lo,hi}
  spans.push(q)
  return q
 }
 const strip=(width=w,x=0)=>add(a,e,x,x,Y,H,width)
 const ride=(kind,x,z,width,depth,motion,phase=0)=>{
  const id=rides.length
  rides.push({kind,side:f,key:'cross-'+r.i+'-'+id,j:2*r.i+id,
   crossing:true,w:width,d:depth,x,z:r.base+z,base:halfway,lift:motion.lift||0,
   period:(p.period??4.8)/(1+level*.06),phase:(.17*r.i+phase)%1,...motion})
 }
 const hole=(size,extra=0)=>{
  const l=15-size*.5,t=15+size*.5
  add(a,l,0,0,Y,halfway+extra,w)
  add(t,e,0,0,halfway-.18,H,w)
  c.lip=l;c.target=t
 }
 switch(b){
 case 'wall':
  add(a,15,0,0,Y,Y,3.52)
  add(15,19.6,0,0,Y+(p.wall??1.2),Y+1.72,3.52,'climb')
  add(19.6,e,0,0,Y+1.72,H,3.52,'steps')
  break
 case 'climb':case 'steps':{
  const h=b==='climb'?(p.height??2.1):1.1
  for(let i=0;i<4;i++){
   const top=Y+h*(i+1)/4
   add(a+i*2.3,a+(i+1)*2.3,0,0,top,top,w)
  }
  add(16.8,e,0,0,Y+h,H,w)
  break
 }
 case 'offset':case 'weave':case 'beacon':{
  const x=b==='offset'?shift:shift*.81
  const z=[a,12.8,18.2,e],line=[0,x,b==='offset'?x:-x,0]
  for(let i=0;i<3;i++)add(z[i],z[i+1],line[i],line[i+1],Y+r.rise*i/3,Y+r.rise*(i+1)/3,Math.min(w,b==='offset'?2.36:2.65))
  break
 }
 case 'fork':case 'rescue':case 'split':case 'reach':{
  const reach=b==='reach',alt=b==='rescue'||reach
  const narrow=Math.max(1.55,Math.min(2.75,w*.72))
  for(const k of [-1,1]){
   const bonus=alt&&k===f,x=k*(bonus?2.48:2.02)
   const style=bonus?'gold':'split'
   const apex=halfway+(bonus?.96:0)
   if(b==='split'||(!bonus&&b==='rescue'))add(a,e,x,x,Y,H,narrow,style)
   else if(bonus&&reach){
    const size=p.reach??12.2
    add(a,15.5-size/2,x,x,Y,Y+.26,narrow,style)
    add(15.5+size/2,e,x,x,H,H,narrow,style)
   }else{
    add(a,14,x,x,Y,apex,narrow,style)
    add(17,e,x,x,apex,H,narrow,style)
   }
  }
  break
 }
 case 'gap':case 'long':case 'glide':case 'launch':
  hole(b==='launch'?5.6:b==='glide'?Math.max(6.4,gap):gap,b==='launch'?1.1:b==='long'?.48:.04)
  break
 case 'chute':{
  const h=p.drop??1.35
  add(a,11,0,0,Y,Y+.96,w)
  add(11,17.2,0,0,Y+.96,halfway-h,w)
  add(17.2,e,0,0,halfway-h,H,w)
  break
 }
 case 'swing':
  ride('swing',0,15.5,3.8,6.7,{sway:p.sway??2.15,lift:.46})
  break
 case 'twin':
  for(const k of [-1,1])ride(p.bob?'barge':'swing',k*.69,15.5+k*4,3.22,4.75,{sway:1.04,lift:.55},k<0?.5:0)
  break
 case 'train':case 'switch':
  if(b==='switch'){
   for(const k of [-1,1])ride('train',k*f*1.77,15.5+k*3.85,3.12,6.5,{travel:1.16},k<0?.5:0)
  }else ride('train',0,15.5,3.12,6.5,{travel:p.travel??2.35})
  break
 case 'barge':
  ride('barge',0,15.5,4.1,6.35,{sway:p.sway??1.36,lift:p.bob??.73,travel:.66})
  break
 case 'lift':case 'hoist':
  for(const k of b==='hoist'?[-1,1]:[0])ride('lift',k*.77,15.5+k*4,3.95,4.1,{lift:k?1.65:p.lift??2.35},k<0?.5:0)
  break
 case 'heli':
  ride('heli',0,15.5,3.3,4.7,{sway:p.sway??1.55,lift:p.lift??1.9,travel:1.09})
  break
 case 'glass':case 'crumble':
  for(let i=0;i<5;i++){
   const q=add(a+i*3.16,a+(i+1)*3.16,0,0,Y+r.rise*i/5,Y+r.rise*(i+1)/5,w)
   q.fragile=i
  }
  break
 case 'awning':
  add(a,13.6,0,0,Y,Y,w);add(19,e,0,0,H,H,w);c.lip=13.6;c.target=19
  break
 case 'slide':case 'hurdle':case 'vault':case 'press':case 'grid':
  add(a,17,0,0,Y,Y,Math.min(w,4.88))
  add(17,e,0,0,Y,H,Math.min(w,4.88))
  break
 default:strip()
 }
}
// Physical objects sample simulation time for contact, interpolation time
// for drawing. No frame callback advances a lift, a pulse or a broken plank.
export function ferry(a,t){
 const angle=2*Math.PI*(t/a.period+a.phase),u=Math.sin(angle)
 return {ride:a,kind:a.kind,key:a.key,side:a.side,w:a.w,d:a.d,
  x:a.x+(a.sway||0)*u,z:a.z+(a.travel||0)*u,
  y:a.base+(a.lift||0)*(a.kind==='barge'?.72*Math.cos(angle):a.kind==='swing'?u*u:.39-.61*Math.cos(angle))}
}
export function fallDepth(s,r,q,time=s.time){
 if(q.fragile===undefined)return 0
 const stamp=s.broken.get(r.i)
 if(stamp===undefined)return 0
 const {p,level}=r.circuit
 const delay=(p.delay??.56)/(1+level*.05)
 const elapsed=time-stamp-delay-q.fragile*(q.style==='glass'?.36:.296)
 return Math.min(24,Math.max(0,elapsed)**2*14)
}
export function phaseAt(c,t){return (t/(c.p.period||3.4)*(1+c.level*.06)+c.d*.017)%1}
export function wave(c,t){
 const u=phaseAt(c,t)
 return u<(c.p.live??.45)?2:u>.72?1:0
}
export function circuitPace(s,r,on,dz){
 const a=sectionAt(metres(s)),c=r.circuit
 let extra=Math.min(a.lap,Circuit.loopLimit)*Circuit.loopBoost
 if(!c)return extra
 const u=s.z-r.base
 if(dz>0&&['long','chute','launch'].includes(c.beat))extra+=mixField(a,'boost',1.1)

 if(c.beat==='glide'&&!on&&s.vy>0&&!s.rope&&u>8&&u<17)s.vy+=(c.p.updraft??5.4)/60
 return extra
}
export function crosswind(r,z){
 const c=r.circuit,u=z-r.base
 return c?.beat==='gust'&&u>6&&u<22?c.side*(c.p.wind??2.5)*Math.sin((u-6)*Math.PI/16):0
}
export function crossingEvents(s,r,prev,emit){
 const c=r.circuit
 if(!c||s.restart)return
 const {beat:b,p}=c,x=Math.abs(s.x),u=s.z-r.base
 const grounded=s.h<.01&&!s.wall&&!s.rope
 const inLane=x<=c.width*.5+.12
 if((b==='glass'||b==='crumble')&&!s.broken.has(r.i)&&
    (b==='glass'?grounded&&inLane&&u>7.6&&u<23.4:u>=7.6-(p.lead??1.3)&&u<23.4)){
  s.broken.set(r.i,s.time);s.stats.collapses++;emit(s,'break',s.x,.27,'glass')
 }
 if(b==='awning'&&grounded&&inLane&&u>11.25&&u<13.6&&s.vz>1){
  s.vy=p.bounce??10.9;s.h=.01;s.duck=0;s.stats.jumps++;emit(s,'spring')
 }
 if((b==='grid'||b==='press')&&!s.cleared.has(r.i)){
  const phase=wave(c,s.time)
  const q={key:r.i,kind:b==='grid'?'electric':'crane',width:Math.min(c.width/2,2.44),depth:.68,
   x:0,z:r.base+14,height:b==='press'?2.16:.53,hot:phase===2,warn:phase===1,age:-1}
  playerHazard(s,q,prev)
 }
 if(p.perfect&&s.technique?.at===s.tick&&s.technique.grade==='Perfect'){
  prize(s,'solar'+r.i,p.perfect,'Solar landing');s.flow=Math.max(s.flow,135)
 }
 if(u>7.6&&u<22&&b==='reach'&&(s.dash||s.doubleSpent||s.rope||s.slow||s.pulse))s.powerBridge=r.i
 if(prev<r.base+23.4&&u>=23.4){
  if(b==='reach'&&s.powerBridge===r.i&&s.x*c.side>.7)prize(s,'skybridge'+r.i,p.power,'Power crossing')
  if(b==='wall'&&s.kick)prize(s,'ascent'+r.i,135,'Wall launch')
  if(b==='rescue'&&s.x*c.side>.7&&s.chain.length)prize(s,'escort'+r.i,(p.bounty??45)*s.chain.length,'Rescue route')
  if((b==='crumble'||b==='glass')&&inLane)prize(s,'escape'+r.i,90,'Clear of the drop')
 }
}
