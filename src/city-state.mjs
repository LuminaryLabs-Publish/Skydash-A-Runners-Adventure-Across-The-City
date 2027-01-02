import {onward,levelOf,levels,markPad,startRoute,checkpoint} from './campaign.mjs'
import {beginCircuit} from './circuit.mjs'
import {Rescue} from './profiles.mjs'
import {newLayout} from './ward-map.mjs'
import {effectEvent} from './hazards.mjs'
// Stable city identity. Simulation is local to a single 680 m ward.
// Identifiers travel across seams, Meshes, Maps and engine instances do not.
export const boroughs=Rescue.boroughs
export const stops=Rescue.stops
export const places=Array.from({length:60},(_,i)=>({id:'ward-'+i,x:i%10*680,y:Math.floor(i/10)*680,kind:'shelter'}))
export const nameOf=id=>boroughs[id%10]+' · '+stops[Math.floor(id/10)]
export const projects=Rescue.projects
export const hubs=Rescue.hubs
export const newCity=(seed=1234)=>({v:4,seed:seed>>>0,started:0,best:0,seen:[],homes:{},settlers:{},open:Array(10).fill(0),milestones:0,longest:0,total:0})
export function validCity(p){
 if(!p||p.v!==4||!Number.isInteger(p.seed)||p.seed<0||p.seed>4294967295||!Array.isArray(p.seen)||!Array.isArray(p.open)||p.open.length!==10||p.open.some(x=>!Number.isInteger(x)||x<0||x>31))return false
 if(!p.seen.every(x=>Number.isInteger(x)&&x>=0&&x<60)||new Set(p.seen).size!==p.seen.length)return false
 if(['total','started','milestones','longest','best'].some(k=>!Number.isSafeInteger(p[k])||p[k]<0))return false
 if(p.total>9600||!p.homes||!p.settlers||typeof p.homes!=='object'||typeof p.settlers!=='object')return false
 const counts={}
 for(const [id,key] of Object.entries(p.settlers)){
  if(!/^\d{1,5}$/.test(id)||+id>=60*512||!Number.isInteger(key)||key<0||key>=360)return false
  if(Math.floor(+id/512)!==Math.floor(key/6))return false
  counts[key]=(counts[key]||0)+1
 }
 if(Object.keys(p.homes).length!==Object.keys(counts).length||Object.keys(p.settlers).length!==p.total)return false
 return Object.entries(p.homes).every(([id,h])=>h&&h.n===counts[id]&&Number.isInteger(h.job)&&h.job>=0&&h.job<=4&&Array.isArray(h.skins)&&h.skins.length<=4&&h.skins.every(x=>Number.isInteger(x)&&x>=0&&x<20))
}
export const has=(town,i)=>!!(town.memory.open[town.node%10]&(1<<i))
export const homeID=(town,i)=>town.node*6+hubs.indexOf(i)
export const jobAt=(town,i)=>town.memory.homes[homeID(town,i)]?.job??((town.plan+(town.crossings||0))%5)
export function exits(town){
 if(town.linear)return Array(3).fill(onward(town.node))
 const n=town.node,r=Math.floor(n/10),j=n%10
 return [r*10+(j+9)%10,n<50?n+10:(j+1)%10,r*10+(j+1)%10]
}
export const identity=(town,key)=>town.node*512+Math.round(key*4)
export function connectTown(s,engine,options){
 const {memory=newCity(),node=0,plan=0,goal=0,resume}=options
 const p=engine.n.proceduralGeneration.getGeneratedSnapshot()
 const seeds=p.points.map((q,i)=>((q.cell.x*1013+q.cell.y*811+i*53611)^memory.seed)>>>0)
 const env={seeds,landmarks:engine.n.landmarkGuidance,persist:engine.n.persistence}
 const town=s.town={node,plan,goal,memory,first:node,walk:[],trail:[],length:0,crossings:0,revision:0,seq:0,aid:0,marks:0,projectCount:0,goalMet:false,entered:0,peak:0}
 Object.defineProperty(town,'api',{value:env})
 env.persist.setDescriptor('slots','living-city',{version:4,adapter:'local',seed:memory.seed,signature:p.signature})
 if(resume){
  const {town:rest,...body}=resume
  Object.assign(s,body);Object.assign(town,rest);s.town=town
  if(options.linear||town.linear){
   startRoute(town,{...options,resume})
   if(!checkpoint(memory)){
    const prior=hubs.filter(i=>i*34+26<=s.z).at(-1)
    markPad(s,prior??-1)
   }else markPad(s,-1)
  }
  s.mode='play';s.ended=false;s.settled=false;s.prior=null;s.regions.clear()
 }else{
  if(options.linear)startRoute(town,options)
  memory.started++
  arrive(s)
 }
 town.save=true
}
export function arrive(s){
 const t=s.town,m=t.memory,id=t.node
 // Old suspended runs keep their original layout until the next ward entry.
 t.layoutVersion=5;t.skyline=newLayout(id)
 s.seed=t.api.seeds[id];s.section=t.crossings
 // An earlier suspension has no lane seed. Finish that ward exactly as saved.
 if(t.linear)t.laneSeed??=s.seed
 t.level=Math.min(4,Math.floor(t.crossings/2)+Math.floor(id/20)+(id%10>4?1:0))
 s.intensity=Math.min(1,.13*t.level+.4*t.crossings/(5+t.crossings))
 t.population=Object.entries(m.homes).reduce((n,[k,h])=>n+(Math.floor(+k/6)===id?h.n:0),0);t.exit=1;t.peak=0;t.entered=s.active;t.aid=0;t.seq++;t.revision++
 t.walk=[];t.padAt=null;t.exits=exits(t);t.preferred=null;t.offer=null;t.breakUntil=0
 if(!m.seen.includes(id)){
  t.api.landmarks.reach({operationId:'reach-'+id,landmarkId:'ward-'+id})
  m.seen.push(id);t.marks++
 }
 markPad(s,-1)
 s.notice=t.linear?'Level '+levelOf(id)+'  /  '+nameOf(id):nameOf(id)
 s.ttl=95;t.save=true;t.cueUntil=s.tick+16
}
export function configureStreet(s,r){
 const t=s.town,i=r.i
 if(!t)return r
 r.level=t.level
 r.station=hubs.includes(i)
 r.gate=r.station;r.bonus=false
 if(r.station){r.exit='bridge';r.weak=false;r.sling=false}
 if(i===1||i===5||i===9||i===13||i===17)r.exit=has(t,0)?'bridge':'gap'
 if(!r.circuit&&i===1)r.main='hurdle'
 if(!r.circuit&&i===19)r.main='vault'
 const m=t.memory
 r.people=r.people.filter(q=>m.settlers[identity(t,q.key)]===undefined)
 if(i===19)r.people=r.people.filter(q=>q.z-r.base<21)
 r.people.forEach((q,k)=>{q.skin=1+(q.skin+t.node*7)%19})
 return r
}
export function depart(s,r,poses){
 const t=s.town,home=homeID(t,r.i),job=jobAt(t,r.i),side=r.side
 const n=s.chain.length
 if(!n||!r.station)return
 const award=n*(Rescue.residentPoints+(n-1)*Rescue.groupBonus)
 for(let i=0;i<n;i++){
  const a=s.chain[i],p=poses.find(p=>p.key===a.key)||a
  const key=identity(t,a.key)
  if(t.memory.settlers[key]!==undefined||t.walk.some(q=>q.key===key))continue
  t.walk.push({key,home,skin:a.skin,x:p.x??s.x,z:p.z??s.z,y:p.y??s.y,to:r.base+26.45,base:r.y+r.rise,side,job,start:s.tick,delay:i*3,cost:award/n})
 }
 s.chain.length=0;s.dropped=false;s.stats.deliveries++
 s.notice=projects[job][0]+'  /  '+n+' arriving';s.ttl=55
}
export function taskValue(s){
 const t=s.town
 return t.goal===0?s.safe:t.goal===1?t.projectCount:t.goal===2?t.marks:Math.max(0,s.meters-(t.startMetres||0))
}
export function welcome(s,finish=false){
 const t=s.town,m=t.memory
 if(t.walk.length){
  let live=0,count=0,opened='',last
  for(const w of t.walk){
   if(!finish&&s.tick-w.start<Rescue.admissionTicks+w.delay){t.walk[live++]=w;continue}
   if(m.settlers[w.key]!==undefined)continue
   const h=m.homes[w.home]??={job:w.job,n:0,skins:[]}
   m.settlers[w.key]=w.home;h.n++;if(h.skins.length<4)h.skins.push(w.skin)
   last=w;m.total++;t.population++;count++;s.safe++;s.score+=w.cost;s.xp+=4
   if(h.n===1){
    t.revision++
    const already=Object.keys(m.homes).some(j=>+j!==w.home&&Math.floor(+j/6)===t.node)
    const a=t.node%10
    if(!already){
     t.api.landmarks.complete({operationId:'admit-'+t.node,landmarkId:'ward-'+t.node})
     t.openedWard=t.node;t.openedAt=s.tick;t.save=true
    }
    if(!(m.open[a]&(1<<w.job))){
     m.open[a]|=1<<w.job;t.projectCount++;opened=projects[w.job][2]+' ONLINE'
     s.regions.clear()
    }
   }
  }
  t.walk.length=live
  if(count){
   if(opened||!live){t.save=true;t.breakUntil=s.tick+390;t.water=true}
   if(opened||!live){
    const kit=Rescue.recommends[last.job]
    t.offer=kit===s.kit?null:{kit,until:s.tick+Rescue.offerTicks}
   }
   if(opened){t.announcement=opened;t.until=s.tick+120}
   // Only announce the completed group. Each admission still commits individually.
   if(t.until>s.tick||!live){
    s.notice=t.until>s.tick?t.announcement:projects[jobAt(t,hubs[last.home%6])][0]+'  ·  '+m.homes[last.home].n+' here'
    s.ttl=t.until>s.tick?74:60
   }
   if(!live)effectEvent(s,'bank',{x:last.side*5.31,y:last.base+1.73,z:last.to-.9},.32)
  }
 }
 if(!t.goalMet&&taskValue(s)>=Rescue.taskTargets[t.goal]){
  t.goalMet=true;m.milestones++;t.save=true;t.finishedAt=s.tick;s.notice='Bonus complete  /  '+Rescue.tasks[t.goal];s.ttl=130
 }
}
export function cityTick(s){
 const t=s.town
 if(!t)return
 t.peak=Math.max(t.peak,Math.min(680,Math.floor(s.z)))
 s.meters=Math.floor(t.length+t.peak)
 if(!s.restart&&has(t,4)&&s.stranded.size&&s.tick>=t.aid&&s.chain.length<36){
  const [key,p]=s.stranded.entries().next().value
  s.stranded.delete(key);s.chain.push({key,skin:p.skin,cool:s.tick+75,rejoin:{x:s.x,y:s.y,z:s.z,tick:s.tick}})
  s.best=Math.max(s.best,s.chain.length)
  effectEvent(s,'recover',s,.24,'rush')
  t.aid=s.tick+Rescue.recoveryTicks;s.stats.returns++;s.notice='Clinic  /  Runner recovered';s.ttl=72
 }
 welcome(s)
}
export function navigate(s,next,create,back=false){
 const t=s.town
 if(!t||!Number.isInteger(next)||next<0||next>=60||next===t.node||s.ended||s.restart||t.walk.length||s.chain.length)return false
 if(t.linear){
  if(back||next!==onward(t.node)||s.z<(s.circuit?680:678.9))return false
  if(levelOf(t.node)===levels)t.loops++
 }else if(back)t.trail.pop()
 else{t.trail.push(t.node);if(t.trail.length>64)t.trail.shift()}
 // Retain the damped lens across a local coordinate reset. It never enters a save.
 const keep={circuit:s.circuit,link:s.link,linkUntil:s.linkUntil,technique:s.technique,town:t,lens:s.lens,time:s.time,active:s.active,tick:s.tick,wallTime:s.wallTime,sub:s.sub,fraction:s.fraction,rate:s.rate,safe:s.safe,score:s.score,stats:s.stats,xp:s.xp,kit:s.kit,cd:s.cd,look:s.look,best:s.best,combo:s.combo,peak:s.peak,events:s.events,presentation:s.presentation,meters:s.meters}
 t.length+=s.z>677?680:t.peak
 if(s.nextCircuit)keep.circuit=beginCircuit(t.length)
 t.node=next;t.crossings++
 const vz=Math.max(0,s.vz)
 for(const key of Object.keys(s))if(!(key in keep))delete s[key]
 Object.assign(s,create(),keep);s.vz=vz;s.meters=t.length
 arrive(s)
 if(t.linear&&t.loops&&levelOf(next)===1){
  s.notice=levels+' levels cleared  /  City run '+(t.loops+1);s.ttl=186
 }
 return true
}
export function drink(s){
 const t=s.town
 if(s.mode!=='pause'||!t?.water||t.walk.length||s.restart||s.ended||s.doubleSpent||s.rope||s.charge||s.dash||s.slow||s.pulse||!s.cd)return false
 s.cd=0;t.water=false;t.save=true
 s.stats.breaks=(s.stats.breaks||0)+1
 s.notice='Ready to go';s.ttl=48
 return true
}
export function selectExit(s,index){
 const t=s.town
 if(!t||t.linear||s.mode!=='pause'||!Number.isInteger(index)||index<0||index>3)return false
 t.preferred=index===3?null:index
 t.exit=t.preferred??(s.x< -1.8?0:s.x>1.8?2:1)
 t.save=true
 return true
}
export function routeChoice(s,input,create){
 const t=s.town
 if(!t||s.restart)return
 if(s.circuit?s.z>=680:s.z>678.9){
  // On a through run, admit the remaining group to its original shelter
  // before retiring the ward. The departure animation must never brake the runner.
  const flowing=t.layoutVersion===5&&(t.node===0||t.skyline===53)
  if((flowing||t.linear)&&t.walk.length&&!s.chain.length)welcome(s,true)
  if(t.walk.length||s.chain.length){s.z=678.9;s.vz=0;return}
  const motion=flowing?{x:s.x,vx:s.vx,angle:s.angle,step:s.step,flow:s.flow,
   y:Math.max(0,s.y),h:Math.max(0,s.y),vy:s.vy,duck:s.duck,doubleSpent:s.doubleSpent}:null
  if(s.circuit&&motion){
   // Translate the local coordinate only. A trick, slow-time, power or
   // swing started on the departure pad completes in the receiving ward.
   for(const key of ['brace','braceTick','trick','style','flip','dash','charge','pulse','slow','focus','focusDelay',
     'recoverStep','queuedJump','pendingDash','kick','land','since','coyote','airX','airZ','liftOff','skid','stun'])motion[key]=s[key]
   motion.z=s.overrun||0
   motion.rope=s.rope?{...s.rope,z:s.rope.z-680}:null
  }
  if(navigate(s,t.linear?onward(t.node):t.exits[t.exit??1],create)&&motion)Object.assign(s,motion)
 }else if(t.linear)return
 else if(s.z<=.6&&input.down&&t.trail.length&&!s.chain.length)navigate(s,t.trail.at(-1),create,true)
 else if(s.z>646&&s.z<674.9)t.exit=t.preferred??(s.x< -1.8?0:s.x>1.8?2:1)
}
