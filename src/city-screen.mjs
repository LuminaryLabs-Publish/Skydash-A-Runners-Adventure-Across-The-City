import {Rescue} from './profiles.mjs'
import {hubs,nameOf,boroughs,stops,projects,has,exits,homeID,jobAt} from './city-state.mjs'
export const tasks=Rescue.tasks
export const transitPos=[[205,159],[111,159],[62,110],[114,60],[255,60],[368,60],[424,112],[367,204],[256,236],[111,236]]
const brand=['#ccfa39','#ff976e','#6ffaff','#baafff','#65efff','#ffca4a','#6fffc5','#f4a3f0','#c4afff','#ffbb5f']
const pre=[0,1,2,3,4]
export const defaultJobs=Rescue.defaultJobs
export const clock=a=>Math.floor(a/216000)+':'+String(Math.floor(a/3600)%60).padStart(2,'0')+':'+String(Math.floor(a/60)%60).padStart(2,'0')
const readable=(m,j)=>pre.includes(j)||m.seen.some(n=>n%10===j)
export function cartography(m,n){
 return '<div class="stops" role="group" aria-label="Start district">'+boroughs.map((name,i)=>{
  const live=readable(m,i)
  return '<button style="--zone:'+brand[i]+'" aria-pressed="'+(n%10===i)+'" data-action="place'+i+'" '+(live?'':'disabled')+'><small>'+(live?String(i+1).padStart(2,'0'):'–')+'</small> '+name+'</button>'
 }).join('')+'</div>'
}
export function planner(saved,params){
 const {node:n,plan,goal,overwrite}=params
 const m=saved.memory,j=n%10,old=saved.run
 const route={memory:m,node:n,plan}
 const group=Math.floor(n/10),job=jobAt(route,0),fix=projects[job],g=has(route,job)
 const choose=(id,label,value)=>'<button class="pick" data-action="'+id+'"><small>'+label+'</small><strong>'+value+'</strong><u>›</u></button>'
 const visited=m.seen.filter(k=>k%10===j).length
 const residents=Object.entries(m.homes).reduce((sum,[id,h])=>sum+(Math.floor(+id/6)===n?h.n:0),0)
 const online=projects.filter((_,i)=>has(route,i)).map(p=>p[2]).join(' · ')
 const progress=n===0&&!online?'Three routes · 680 m. Cross at the painted arrows.':online?residents+' home here · '+online+' · Best '+m.best.toLocaleString()+' m':'Choose a district. Reach new stops to unlock them.'
 const status=saved.offline?(saved.conflict?'A newer save exists in another tab. Reload to reconnect.':'Storage unavailable. Progress lasts this session.'):saved.recovered?'Recovered the last working save.':progress
 return '<div class="worldTop"><div><b>SKYDASH &nbsp; / &nbsp; 6.0</b><h2>City <span>run</span></h2></div><div class="worldStat"><strong>'+m.total.toLocaleString()+'</strong> RESIDENTS<br><em>'+m.seen.length+' / 60</em> WARDS</div></div>'+
 '<div class="worldGrid"><div class="leftAtlas">'+cartography(m,n)+'<div class="tiny">'+status+'</div></div>'+
 '<div class="rightAtlas"><div class="circuit" style="--zone:'+brand[j]+'"><b>'+boroughs[j]+'</b> <em>'+visited+'/6</em></div>'+
 choose('nextWard','First ward · 680 m',stops[group])+choose('project',m.homes[n*6]?'New shelter priority':g?'Service running · switch':'First shelter · '+fix[2],projects[plan][0])+
 '<div class="how">'+projects[plan][1]+'. '+(!m.homes[n*6]?'Gold stairs are safe. Avoid the street.':m.homes[n*6]?'Occupied sites keep their service.':'Lead runners through a green arch.')+'</div>'+
 choose('task','Objective',tasks[goal])+'</div></div>'+
 '<div class="worldActions"><button data-action="title">Back</button>'+
 (old?'<button data-action="continueCity" class="returnTrip">Continue · '+clock(old.active)+'</button>':'')+
 '<button data-action="launchCity" class="fly">'+(overwrite?'Replace run?':old?'New run':'Start run')+' »</button></div>'
}
export function transit(s){
 const t=s.town
 if(hubsNear(s)<0||s.chain.length||t.walk.length||!t.memory.homes[t.node*6+hubsNear(s)]||Math.abs(s.z%34-25.3)>4.5||s.restart||Math.abs(s.x)>6||s.h>.15)return ''
 const keys=exits(t),link=has(t,2)?(t.node+20)%60:null,air=has(t,3)?(t.node+35)%60:null
 const line=(n,l)=>'<button data-action="travel'+n+'">'+l+' · '+nameOf(n)+'</button>'
 return '<div class="connections"><small>ROOFTOP TRANSFER</small>'+keys.map((n,i)=>line(n,['West','North','East'][i])).join('')+(link!=null?line(link,'Rail'):'')+(air!=null?line(air,'Fly'):'')+'</div>'
}
const hubsNear=s=>hubs.indexOf(Math.floor(s.z/34))
function turns(t){
 return '<div class="itinerary"><small>NEXT WARD</small>'+[...t.exits,null].map((n,i)=>'<button data-action="turn'+i+'" aria-pressed="'+((t.preferred??3)===i)+'">'+(n==null?'Steer':(['‹ ','↑ ','› '][i]+nameOf(n)))+'</button>').join('')+'</div>'
}
export function cityPause(s,saved){
 const t=s.town,m=t.memory,systems=projects.filter((_,i)=>has(t,i)).map(p=>p[2])
 return '<h2>'+boroughs[t.node%10]+' <span>'+stops[Math.floor(t.node/10)]+'</span></h2><p>'+clock(s.active)+' &nbsp; / &nbsp; '+s.meters.toLocaleString()+' m &nbsp; / &nbsp; '+m.total+' residents</p><p><em>'+(t.goalMet?'Complete · ':'')+tasks[t.goal]+'</em> &nbsp; · &nbsp; '+s.safe+' safe</p><div class="tiny">'+(systems.join(' &nbsp; / &nbsp; ')||'Reach the first green shelter to restore a service.')+'</div>'+
 (t.water&&!t.walk.length?'<div class="itinerary">'+(s.cd&&!s.doubleSpent&&!s.rope&&!s.charge&&!s.dash&&!s.slow&&!s.pulse?'<button data-action="drink">Drink water · recharge power</button>':'<small>WATER SAVED · USE DURING COOLDOWN</small>')+'</div>':'')+
 turns(t)+(transit(s)||'<div class="tiny">Pause at a populated arch after your crew enters to change routes. Run straight through 680 m. Pick a turn above or steer. Walk back through the entrance to return.</div>')+
 '<div class="tiny">'+(saved.offline?'Session only · storage unavailable':'Progress saved · stay as long as you like')+'</div>'
}
