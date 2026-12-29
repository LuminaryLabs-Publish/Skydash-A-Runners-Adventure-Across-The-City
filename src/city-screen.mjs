import {nameOf,boroughs,stops,projects,has,exits,homeID,jobAt} from './city-state.mjs'
export const tasks=['Rescue 12 people','Restore 2 services','Discover 2 wards','Travel 3,400 m']
export const transitPos=[[205,159],[111,159],[62,110],[114,60],[255,60],[368,60],[424,112],[367,204],[256,236],[111,236]]
const links=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,0]]
const brand=['#ccfa39','#ff976e','#6ffaff','#baafff','#65efff','#ffca4a','#6fffc5','#f4a3f0','#c4afff','#ffbb5f']
const pre=[0,1,2,3,4]
export const defaultJobs=[0,1,3,4,2,2,1,0,4,3]
export const clock=a=>Math.floor(a/216000)+':'+String(Math.floor(a/3600)%60).padStart(2,'0')+':'+String(Math.floor(a/60)%60).padStart(2,'0')
const readable=(m,j)=>pre.includes(j)||m.seen.some(n=>n%10===j)
export function cartography(m,n){
 const id=n%10
 const paths=links.map(([j,k])=>'<path d="M'+transitPos[j].join(' ')+'L'+transitPos[k].join(' ')+'" stroke="'+(j===id||k===id?'#bcff39':'#426aa0')+'"/>').join('')
 const labels=boroughs.map((b,i)=>{
  const [x,y]=transitPos[i],seen=readable(m,i)
  const color=brand[i]
  return '<button aria-label="'+b+'" aria-pressed="'+(id===i)+'" class="place" style="left:'+x/490*100+'%;top:'+y/276*100+'%;--line:'+color+'" data-action="place'+i+'" '+(seen?'':'disabled')+'><b></b>'+b+'</button>'
 }).join('')
 let stars=''
 for(let k=0;k<25;k++)stars+='<rect x="'+(k*59%454)+'" y="'+(k*67%249)+'" width="'+(16+k%5*7)+'" height="'+(8+k%6*4)+'" fill="#1e3f64"/>'
 return '<div class="railmap"><svg viewBox="0 0 490 276" aria-hidden="true"><g opacity=".51" transform="rotate(-12 245 138)">'+stars+'</g><path d="M-16 213 L96 182 142 122 231 114 328 16 495 -4" stroke="#115989" stroke-width="20" fill="none"/><g fill="none" stroke-width="5">'+paths+'</g></svg>'+labels+'</div>'
}
export function planner(saved,params,skills){
 const {node:n,plan,goal,ability,overwrite}=params
 const m=saved.memory,j=n%10,old=saved.run
 const route={memory:m,node:n,plan}
 const group=Math.floor(n/10),job=jobAt(route,0),fix=projects[job],g=has(route,job)
 const choose=(id,label,value)=>'<button class="pick" data-action="'+id+'"><small>'+label+'</small><strong>'+value+'</strong><u>›</u></button>'
 const visited=m.seen.filter(k=>k%10===j).length
 const residents=Object.entries(m.homes).reduce((sum,[id,h])=>sum+(Math.floor(+id/6)===n?h.n:0),0)
 const online=projects.filter((_,i)=>has(route,i)).map(p=>p[2]).join(' · ')
 const progress=n===0&&!online?'Three routes · 680 m. Cross at the painted arrows.':online?residents+' home here · '+online+' · Best '+m.best.toLocaleString()+' m':'Choose a district. Reach dim stations to unlock new starts.'
 const status=saved.offline?(saved.conflict?'A newer save exists in another tab. Reload to reconnect.':'Storage unavailable. Progress lasts this session.'):saved.recovered?'Recovered the last working save.':progress
 return '<div class="worldTop"><div><b>SKYDASH &nbsp; / &nbsp; 5.3</b><h2>Living <span>city</span></h2></div><div class="worldStat"><strong>'+m.total.toLocaleString()+'</strong> RESIDENTS<br><em>'+m.seen.length+' / 60</em> WARDS</div></div>'+
 '<div class="worldGrid"><div class="leftAtlas">'+cartography(m,n)+'<div class="tiny">'+status+'</div></div>'+
 '<div class="rightAtlas"><div class="circuit" style="--zone:'+brand[j]+'"><b>'+boroughs[j]+'</b> <em>'+visited+'/6</em></div>'+
 choose('nextWard','Start · 680 m',stops[group])+choose('project',m.homes[n*6]?'New shelter priority':g?'Service running · switch':'First shelter · '+fix[2],projects[plan][0])+
 '<div class="how">'+projects[plan][1]+'. '+(!m.homes[n*6]?'Gold stairs are safe. Avoid the street.':m.homes[n*6]?'Occupied sites keep their service.':'Lead runners through a green arch.')+'</div>'+
 choose('task','Objective',tasks[goal])+choose('outfit','Power',skills[ability][0])+'</div></div>'+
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
const hubsNear=s=>[0,4,8,12,16,19].indexOf(Math.floor(s.z/34))
export function cityPause(s,saved){
 const t=s.town,m=t.memory,systems=projects.filter((_,i)=>has(t,i)).map(p=>p[2])
 return '<h2>'+boroughs[t.node%10]+' <span>'+stops[Math.floor(t.node/10)]+'</span></h2><p>'+clock(s.active)+' &nbsp; / &nbsp; '+s.meters.toLocaleString()+' m &nbsp; / &nbsp; '+m.total+' residents</p><p><em>'+(t.goalMet?'Complete · ':'')+tasks[t.goal]+'</em> &nbsp; · &nbsp; '+s.safe+' safe</p><div class="tiny">'+(systems.join(' &nbsp; / &nbsp; ')||'Reach the first green shelter to restore a service.')+'</div>'+
 (transit(s)||'<div class="tiny">Pause at a populated arch after your crew enters to change routes. At 680 m, steer left, straight or right. Walk back through the entrance to return.</div>')+
 '<div class="tiny">'+(saved.offline?'Session only · storage unavailable':'City saved locally · pause has no time limit')+'</div>'
}
