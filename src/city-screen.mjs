import {routeLabel,sectionAt,metres} from './circuit.mjs'
import {cityProgress,wardScore,localScore,goalLine,sideProgress,services,nextRescue,citySummary,residentCount} from './city-progress.mjs'
import {Rescue} from './profiles.mjs'
import {hubs,nameOf,boroughs,stops,projects,has,exits} from './city-state.mjs'
export const tasks=Rescue.tasks
const brand=['#ccfa39','#ff976e','#6ffaff','#baafff','#65efff','#ffca4a','#6fffc5','#f4a3f0','#c4afff','#ffbb5f']
const pre=[0,1,2,3,4]
export const defaultJobs=Rescue.defaultJobs
export const clock=a=>Math.floor(a/216000)+':'+String(Math.floor(a/3600)%60).padStart(2,'0')+':'+String(Math.floor(a/60)%60).padStart(2,'0')
const readable=(m,j)=>pre.includes(j)||m.seen.some(n=>n%10===j)
// Each of the six windows is a real stop, in start-selector order.
export function cartography(m,n){
 const city=cityProgress(m)
 return '<div class="stops" role="group" aria-label="Starting borough">'+boroughs.map((name,i)=>{
  const live=readable(m,i),count=city.districts[i]
  const windows=stops.map((_,j)=>'<i'+(city.wards[j*boroughs.length+i]?' class="on"':'')+'></i>').join('')
  const text=name+', '+count+' of '+stops.length+' wards sheltered'+(live?'':', visit to unlock')
  return '<button style="--zone:'+brand[i]+'" aria-label="'+text+'" aria-pressed="'+(n%10===i)+'" data-action="place'+i+'" '+(live?'':'disabled')+'><span>'+name+'</span><span class="windows" aria-hidden="true">'+windows+'</span></button>'
 }).join('')+'</div>'
}
// Use the same unlock list for the label and the cycling control.
export function startingWards(memory,node){
 const district=node%boroughs.length
 return [...new Set([district,...memory.seen.filter(id=>id%boroughs.length===district)])]
  .filter(id=>pre.includes(id)||memory.seen.includes(id))
}
const tip=(m,n,c)=>{
 if(c.complete)return 'Keep running to bring more people home. Your rescued residents stay safe.'
 if(!c.wards[n])return m.total?'Bring one runner through a green arch to open a shelter here.':'Collect runners marked + and cross a green arch together.'
 const next=nextRescue(c,n)
 return 'Shelter open. At the fork go '+['left','straight','right'][next.turn]+' toward '+nameOf(next.node)+'.'
}
export function planner(saved,params){
 const {node:n,plan,goal,overwrite}=params
 const m=saved.memory,j=n%10,old=saved.run,city=cityProgress(m)
 const group=Math.floor(n/10),local=city.wards[n],home=m.homes[n*hubs.length]
 const choose=(id,label,value)=>'<button class="pick" data-action="'+id+'"><small>'+label+'</small><strong>'+value+'</strong><u>›</u></button>'
 const start=startingWards(m,n).length>1
 const warning=saved.offline?(saved.conflict?'Newer save in another tab. Reload to reconnect.':'Storage unavailable. This session only.'):saved.recovered?'Last working save recovered.':''
 const status=overwrite?'Replace your suspended run? Residents and services stay.':warning||tip(m,n,city)
 const progress=local?local+' home':'No shelter'
 const heading=city.complete?'City <span>restored</span>':'Living <span>City</span>'
 const oldName=old?nameOf(old.town.node):''
 return '<div class="worldTop"><div><b>SKYDASH &nbsp; / &nbsp; 6.1</b><h2>'+heading+'</h2></div><div class="worldStat"><strong>'+wardScore(city)+'</strong> wards sheltered<br><em>'+residentCount(city)+'</em></div></div>'+
 '<div class="goalBar"><b>'+(city.complete?city.shelters+' shelters open':goalLine)+'</b><span>'+status+'</span></div>'+
 '<div class="worldGrid"><div class="leftAtlas">'+cartography(m,n)+'<div class="tiny">Each light marks a sheltered ward.'+(city.complete?'':' Visit a ward to unlock its start.')+'</div></div>'+
 '<div class="rightAtlas"><div class="circuit" style="--zone:'+brand[j]+'"><b>'+boroughs[j]+'</b> <em>'+localScore(city,n)+' sheltered</em></div>'+
 (start?choose('nextWard','Start · '+progress,stops[group]):'<div class="pick fixed"><small>Start · '+progress+'</small><strong>'+stops[group]+'</strong></div>')+choose('project',home?'Service priority':'Shelter service',projects[plan][0])+
 '<div class="how">'+projects[plan][1]+'.'+(home?' First shelter stays a '+projects[home.job][0].toLowerCase()+'.':'')+'</div>'+
 choose('task','Run bonus',tasks[goal])+'</div></div>'+
 '<div class="worldActions"><button data-action="title">Back</button>'+
 (old?'<button data-action="continueCity" class="returnTrip fly">Continue · '+clock(old.active)+'<small>'+oldName+'</small></button>':'')+
 '<button data-action="launchCity" class="'+(old?'newTrip':'fly')+'">'+(overwrite?'Replace run?':old?'New run':'Start run »')+'</button></div>'
}
export function transit(s){
 const t=s.town
 if(hubsNear(s)<0||s.chain.length||t.walk.length||!t.memory.homes[t.node*6+hubsNear(s)]||Math.abs(s.z%34-25.3)>4.5||s.restart||Math.abs(s.x)>6||s.h>.15)return ''
 const keys=exits(t),link=has(t,2)?(t.node+20)%60:null,air=has(t,3)?(t.node+35)%60:null
 const line=(n,l)=>'<button data-action="travel'+n+'">'+l+' · '+nameOf(n)+'</button>'
 return '<div class="connections"><small>ROOFTOP TRANSFER</small>'+keys.map((n,i)=>line(n,['West','North','East'][i])).join('')+(link!=null?line(link,'Rail'):'')+(air!=null?line(air,'Fly'):'')+'</div>'
}
const hubsNear=s=>hubs.indexOf(Math.floor(s.z/34))
function turns(t,city){
 const route=nextRescue(city,t.node)
 const buttons=[...t.exits,null].map((n,i)=>{
  const text=n==null?'Steer':(['‹ ','↑ ','› '][i]+nameOf(n))
  const hint=n!=null&&!city.wards[n]?' · Needs shelter':''
  return '<button data-action="turn'+i+'" aria-pressed="'+((t.preferred??3)===i)+'">'+text+hint+'</button>'
 }).join('')
 const path=route&&city.wards[t.node]?'Go '+['left','straight','right'][route.turn]+' toward '+nameOf(route.node)+' to open the next shelter.':''
 return '<div class="itinerary"><small>NEXT WARD</small>'+buttons+'</div>'+(path?'<div class="tiny">'+path+'</div>':'')
}
export function cityPause(s,saved){
 const t=s.town,city=cityProgress(t.memory),local=city.wards[t.node],active=services(t)
 const title=city.complete?'City <span>restored</span>':boroughs[t.node%10]+' <span>'+stops[Math.floor(t.node/10)]+'</span>'
 const place=city.complete?nameOf(t.node)+' · ':''
 const next=local?local+(local===1?' resident here':' residents here')+(active.length?' · '+active.join(' / '):''):'Take a runner through the green arch to open this ward.'
 const lap=s.circuit?'<div class="tiny">Lap '+(sectionAt(metres(s)).lap+1)+' · '+routeLabel(s)+' · '+sectionAt(metres(s)).profile.hint+'</div>':''
 const water=t.water&&!t.walk.length?'<div class="itinerary">'+(s.cd&&!s.doubleSpent&&!s.rope&&!s.charge&&!s.dash&&!s.slow&&!s.pulse?'<button data-action="drink">Drink water · recharge power</button>':'<small>WATER READY FOR YOUR NEXT COOLDOWN</small>')+'</div>':''
 return '<h2>'+title+'</h2><div class="cityLine"><em>'+wardScore(city)+' wards sheltered</em> · '+residentCount(city)+'</div>'+
 '<div class="tiny">'+place+next+'</div>'+lap+
 '<div class="tiny">'+clock(s.active)+' · '+s.safe+' safe this run · Bonus · '+tasks[t.goal]+' <em>'+sideProgress(s)+'</em></div>'+
 water+turns(t,city)+(transit(s)||'<div class="tiny">Choose a turn or steer at the fork. Pause at an occupied shelter to transfer.</div>')+
 '<div class="tiny">'+(saved.offline?(saved.conflict?'Newer save in another tab. Reload to reconnect.':'Session only · storage unavailable'):'Progress saved')+'</div>'
}
export function cityResult(s){
 const t=s.town,c=cityProgress(t.memory)
 const onward=c.complete?'All '+c.shelters+' occupied shelters stay open. Keep running for more rescues.':tip(t.memory,t.first,c)
 const head=c.complete?'City <span>restored</span>':'Run <span>over</span>'
 return '<h2>'+head+'</h2><div class="cityLine"><em>'+citySummary(c)+'</em></div><p>'+s.fail+' · '+clock(s.active)+'</p>'+
 '<div class="stats">'+[[s.meters,'METERS'],[s.safe,'SAFE THIS RUN'],[c.shelters,'SHELTERS']].map(([n,label])=>'<div><strong>'+n.toLocaleString()+'</strong>'+label+'</div>').join('')+'</div>'+
 '<div class="tiny">Bonus · '+tasks[t.goal]+' · '+sideProgress(s)+'</div><p>Residents and repairs stay. '+onward+'</p>'
}
