import pack from './express.json' with {type:'json'}
export const looks=pack.looks
export const dateKey=(now=new Date())=>now.toISOString().slice(0,10)
export const daily=date=>pack.days[((Math.floor(Date.parse(date+'T00:00:00Z')/86400000)%pack.days.length)+pack.days.length)%pack.days.length]
export const railFace=(s,r)=>r.train?5.54+.28*Math.sin(s.time*1.8+r.i):5.88
export function routeState(course='shift',day=dateKey()){
 const express=course==='escape'||course==='daily'
 return {course,express,day,route:course==='daily'?daily(day):null,limit:express?pack.seconds*60:18000,target:express?pack.quota:60,
  wave:-18,lift:false,rides:0,streak:0,flow:0,flip:0,trick:false,brace:0,peel:0,lastWall:0,crossTime:0,focus:0,focusDelay:0,
  rush:0,extract:pack.lift,track:[],ghost:null,look:0,grade:'',contract:false}
}
const modes=['shift','escape','daily']
export function loadProfile(q,p){
 q.look=Number.isInteger(p?.look)&&looks[p.look]?p.look:0
 q.echo=p?.echo!==false;q.records={}
 for(const k of modes){
  const r=p?.records?.[k]
  if(!r||!Number.isSafeInteger(r.score)||r.score<0||typeof r.day!=='string'||!/^\d{4}-\d\d-\d\d$/.test(r.day))continue
  const track=r.track
  if(!Array.isArray(track)||track.length>(k==='shift'?3001:601)||!track.every(p=>Array.isArray(p)&&p.length===5&&p.every(n=>Number.isSafeInteger(n)&&Math.abs(n)<150000)))continue
  q.records[k]={day:r.day,score:r.score,medal:['Gold','Silver','Bronze'].includes(r.medal)?r.medal:'',track,contract:!!r.contract}
 }
 return q
}
export function personal(s,profile){
 s.look=profile.look
 const old=profile.records[s.course]
 if(profile.echo&&old&&(s.course!=='daily'||old.day===s.day))s.ghost=old.track
}
export function tape(s){
 if(s.active%6===1)s.track.push([Math.round(s.x*20),Math.round(s.y*20),Math.round(s.z*20),Math.round(s.angle*100),s.restart?9:s.duck?3:s.wall||0])
}
export function replay(s){
 const t=Math.max(0,(s.active-1)/6),i=Math.floor(t),a=s.ghost?.[i],b=s.ghost?.[i+1]??a
 if(!a||a[4]===9||b[4]===9)return null
 const at=k=>(a[k]+(b[k]-a[k])*(t-i))/20
 return {x:at(0),y:at(1),z:at(2),angle:a[3]/100,duck:a[4]===3,wall:Math.abs(a[4])===1?a[4]:0}
}
export function record(s,p){
 if(s.mode!=='win')return
 const job=mission(s)
 s.contract=s.stats[job[0]]>=job[2]
 const old=p.records[s.course],same=old&&(s.course!=='daily'||s.day===old.day)
 if(s.contract&&!(same&&old.contract)){s.score+=1000;s.xp+=100;s.firstContract=true}
 s.grade=!s.crashes&&s.safe>=s.target*2&&s.contract?'Gold':s.safe>=s.target*1.5?'Silver':'Bronze'
 const best=same&&old.score>=s.score
 const medals=['','Bronze','Silver','Gold']
 p.records[s.course]={day:s.day,score:best?old.score:s.score,track:best?old.track:s.track,
  medal:medals[Math.max(medals.indexOf(s.grade),same?medals.indexOf(old.medal):0)],contract:!!(s.contract||same&&old.contract)}
 s.personalBest=!best
}
export const mission=s=>s.route?.mission??(s.express?['rides','Ride a train wall',1]:['precision','Land with precision',2])
export const segment=(s,i)=>s.express?pack.track[i]??pack.track[12+(i-12)%6]:undefined
export function skyStage(s){return s.town?s.town.level:s.endless?Math.min(4,s.section):s.express?Math.min(4,Math.floor(s.active/720)):Math.min(4,Math.floor(s.active/3600))}
export function schemeAt(node,active){return ([0,2,1,3,0,2,1,4,3,0][node%10]+Math.floor(active/10800))%5}
export function scheme(s){return s.town?schemeAt(s.town.node,s.active):s.endless?s.section%5:(skyStage(s)+(s.route?.sky||0))%5}
export const weather=i=>pack.city[i]
