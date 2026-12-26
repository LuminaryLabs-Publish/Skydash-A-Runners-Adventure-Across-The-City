import {danger} from '../src/hazards.mjs'
import {makeRun} from '../src/sim.mjs'
import {courseRoof,fresh,neutral,advance,roof,skills,zone} from '../src/rules.mjs'
import fs from 'node:fs'
const route=[]
const mode=process.argv[2]||'shift'
const short=mode!=='shift'
if(short){fs.mkdirSync('proof/v21',{recursive:true});fs.mkdirSync('media/v21',{recursive:true})}
const dt=5
const calendar=short&&process.argv[3]==='--calendar'
for(let runIndex=0;runIndex<(calendar?366:5);runIndex++){
 const k=calendar?0:runIndex
 const day=calendar?new Date(Date.UTC(2026,0,1+runIndex)).toISOString().slice(0,10):process.argv[3]
 const {s,frame,input}=makeRun(k,mode,day)
 let last='',fail=0,once=false
 const moves=[],events=[],checks=[],seen=new Set(),outings={}
 for(let t=0;t<s.limit;t+=dt){
  const r=courseRoof(s,Math.floor(s.z/34)),a=s.z-r.base,i=r.i
  const side=r.side,wall=short?[4,6].includes(i):i===1||i%7===0||i%9===5||i===2,edge=!short&&i%8===6&&!wall&&danger(s,r).kind!=='slick',edgeDir=r.weak?-side:side
  let h=0,w=1,j=0,c=0,e=0
  const risk=danger(s,r)
  // Stay out of vent plumes and fan jets on the approach to a rail.
  if(wall){
   if(a<17&&!s.kick){
    h=side
    if(Math.abs(s.x)>3.35&&a<10&&s.h<.2&&!s.wall)j=1
   }
   if(s.wall&&a>14.1&&!r.bonus)j=1
   if(s.kick||a>17)h=s.kick?0:Math.abs(s.x)>.48?-Math.sign(s.x):0
   if(r.bonus&&a>15&&a<24.6)h=0
  }else{
   if(edge&&a<15.8){h=Math.abs(s.x-3.8*edgeDir)<.48?0:Math.sign(3.8*edgeDir-s.x)}
   else if(Math.abs(s.x)>.55)h=-Math.sign(s.x)
   if(a<risk.z-r.base+1.2&&risk.z-r.base<10&&Math.abs(risk.x)<1.9&&['steam','fan','slick'].includes(risk.kind)){
    h=Math.abs(s.x+Math.sign(risk.x)*2.22)<.42?0:-Math.sign(risk.x)
   }
   if(a>=9.65&&a<12&&!seen.has('r'+i)){
    if(r.main==='hurdle')j=1
    if(r.main==='slide')c=1
    seen.add('r'+i)
   }
  }
  if(!wall&&a>=15.2&&a<20.75&&risk.z-r.base>18&&Math.abs(risk.x)<1.95&&['slick','fan','steam','rotor','barrel','debris','electric'].includes(risk.kind)){
   const target=-Math.sign(risk.x)*1.05
   h=Math.abs(s.x-target)<.3?0:Math.sign(target-s.x)
  }
  if(!wall&&a>25&&a<25.9&&r.exit==='moving'&&Math.abs(3.86*Math.sin((s.time+(31.5-a)/s.vz)*1.66+i*1.4))<.34)seen.add('g'+i)
  if(s.h<.05&&a>=26.05&&a<29.2&&r.exit!=='bridge'&&(r.exit!=='pad'||wall)&&!seen.has('g'+i)){
    j=1;seen.add('g'+i)
  }
  if(!s.cd&&!wall){
    if((k===0||k===1)&&s.h>.48&&a>27&&a<30&&!seen.has('u'+i))e=1
    if(k===2&&a>4&&a<6)e=1
    if(k===3&&a>6.55&&a<8.55&&!seen.has('u'+i)){e=1;seen.add('r'+i)}
    if(k===4&&a>4.7&&a<6&&!seen.has('u'+i))e=1
    if(e)seen.add('u'+i)
  }
  if(short&&i===0&&s.h>.91&&s.vy>3&&!seen.has('spin')){c=1;seen.add('spin')}
  if(short&&i===0&&s.h<1.37&&s.vy<0&&!seen.has('brace')){c=1;seen.add('brace')}
  if(!short&&i===3&&a>7.7&&!once)once=true
  if(once&&s.crashes===0)w=-1
  if(s.restart){w=h=j=c=e=0}
  const keys=(w===1?'w':w===-1?'s':'')+(h===1?'d':h===-1?'a':'')
  const taps=(j?'j':'')+(c?'c':'')+(e?'e':'')
  if(keys!==last||taps)moves.push([t,keys,taps]);last=keys
  input.up=+(w===1);input.down=+(w===-1);input.left=+(h===-1);input.right=+(h===1)
  if(j)input.jump=true;if(c)input.slide=true;if(e)input.act=true
  frame(dt/60)
  for(const ev of s.events.splice(0))events.push(ev)
  if(s.crashes>fail){
   fail=s.crashes;outings[s.fail]=(outings[s.fail]||0)+1
   if(fail<6)console.log('crash',k,t,i,a.toFixed(2),s.x.toFixed(2),s.h.toFixed(2),s.fail)
   seen.delete('g'+i);seen.delete('r'+i)
  }
  if(s.active%300===0)checks.push([s.active,s.safe,s.chain.length,s.score])
 }
 const outcome={lift:s.lift,kit:skills[k][0],ticks:s.active,safe:s.safe,crashes:s.crashes,score:s.score,xp:s.xp,best:s.best,combo:s.peak,mode:s.mode,...s.stats}
 if(calendar){
  route.push([s.day,s.route.id,s.safe,s.stats.rides,s.crashes,s.mode])
  continue
 }
 console.log(JSON.stringify(outcome),JSON.stringify(outings))
 route.push({k,moves,checks,outcome,events})
}
if(calendar){
 const wins=route.filter(r=>r[5]==='win').length
 const build=JSON.parse(fs.readFileSync('proof/candidate.json')).game
 fs.writeFileSync('proof/v21/calendar.json',JSON.stringify({build,wins,columns:['day','course','delivered','trainRides','crashes','result'],route},null,1))
 console.log('Daily wins with starting kit',wins,'/',route.length)
 if(route.length!==new Set(route.map(r=>r[1])).size||wins!==route.length)process.exitCode=1
}else if(process.argv[4]==='--today'){
 fs.writeFileSync('media/v21/today.json',JSON.stringify(route))
}else{
fs.writeFileSync(short?'media/v21/'+mode+'.json':'proof/routes.json',JSON.stringify(route))
fs.writeFileSync(short?'proof/v21/'+mode+'-runs.json':'proof/runs.json',JSON.stringify(route.map(r=>r.outcome),null,2))

}
