import {routeLabel,sectionAt,metres} from './circuit.mjs'
import {cityProgress,wardScore,sideProgress,services,citySummary,residentCount} from './city-progress.mjs'
import {Rescue} from './profiles.mjs'
import {nameOf,boroughs,stops} from './city-state.mjs'
import {checkpoint,levelLabel,archZ,levelOf,onward,levels} from './campaign.mjs'

export const clock=a=>Math.floor(a/216000)+':'+String(Math.floor(a/3600)%60).padStart(2,'0')+':'+String(Math.floor(a/60)%60).padStart(2,'0')
function padLabel(t){
 const pad=checkpoint(t.memory)
 return !pad||pad.roof<0?'Level start':'Checkpoint · '+archZ(pad.roof)+' m'
}
export function cityPause(s,saved){
 const t=s.town,city=cityProgress(t.memory),local=city.wards[t.node],active=services(t)
 const title=boroughs[t.node%10]+' <span>'+stops[Math.floor(t.node/10)]+'</span>'
 const next=local?local+(local===1?' resident here':' residents here')+(active.length?' · '+active.join(' / '):''):'Lead a runner through a green arch to open a shelter.'
 const lap=s.circuit?'<div class="tiny">Lap '+(sectionAt(metres(s)).lap+1)+' · '+routeLabel(s)+' · '+sectionAt(metres(s)).profile.hint+'</div>':''
 const water=t.water&&!t.walk.length?'<div class="itinerary">'+(s.cd&&!s.doubleSpent&&!s.rope&&!s.charge&&!s.dash&&!s.slow&&!s.pulse?'<button data-action="drink">Drink water · recharge power</button>':'<small>WATER READY FOR YOUR NEXT COOLDOWN</small>')+'</div>':''
 const destination=levelOf(t.node)===levels?'Finish line':'Next · '+nameOf(onward(t.node))
 const message=saved.offline?(saved.conflict?'Newer save in another tab. Reload to reconnect.':'Session only · storage unavailable'):padLabel(t)+' · Progress saved'
 return '<h2>'+title+'</h2><div class="cityLine"><em>'+levelLabel(t.node)+'</em> · '+Math.ceil(680-s.z)+' m left · '+destination+'</div>'+
 '<div class="tiny">'+(city.complete?'City restored':wardScore(city)+' wards sheltered')+' · '+residentCount(city)+'<br>'+next+'</div>'+lap+
 '<div class="tiny">'+clock(s.active)+' · '+s.safe+' safe this run · Bonus · '+Rescue.tasks[t.goal]+' <em>'+sideProgress(s)+'</em></div>'+
 water+'<div class="tiny">'+message+'</div>'
}
export function cityResult(s){
 const t=s.town,c=cityProgress(t.memory)
 const head=c.complete?'City <span>restored</span>':'Run <span>over</span>'
 return '<h2>'+head+'</h2><div class="cityLine"><em>'+citySummary(c)+'</em></div><p>'+s.fail+' · '+clock(s.active)+'</p>'+
 '<div class="stats">'+[[s.meters,'METERS'],[s.safe,'SAFE THIS RUN'],[c.shelters,'SHELTERS']].map(([n,label])=>'<div><strong>'+n.toLocaleString()+'</strong>'+label+'</div>').join('')+'</div>'+
 '<p>'+levelLabel(t.node)+' · '+padLabel(t)+'</p><div class="tiny">Your residents and repairs stay in place.</div>'
}
