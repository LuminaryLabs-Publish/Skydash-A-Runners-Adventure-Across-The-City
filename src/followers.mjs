import {effectEvent} from './hazards.mjs'
export function respond(s,a,p,r,q){
 if(a.move&&s.tick>=a.move.until){a.move=null;a.alert=s.tick+38}
 if(a.move||s.tick<a.alert||p.wall||p.rope||p.vz<2||p.h>.35||!s.endless)return
 const u=p.z-r.base,front=14-u,gap=29-u
 let kind='',sign=1
 if(front>1.25&&front<2.95&&Math.abs(p.x)<3.3&&!s.cleared.has(r.i))
  kind=r.main==='slide'?'duck':r.main==='hurdle'?'jump':''
 else if(q.age<0&&(q.hot||q.warn)&&q.z-p.z>q.depth+1&&q.z-p.z<q.depth+3&&Math.abs(p.x-q.x)<q.width){
  sign=p.x<q.x?-1:1
  kind=q.height<1.85||Math.abs(p.x+sign*2.2)>5.9?'jump':'dodge'
 }else if(gap>1&&gap<2.1&&r.exit!=='bridge'&&r.exit!=='pad')kind='jump'
 if(!kind)return
 const ticks=kind==='jump'?59:43
 a.move={kind,sign,start:s.tick,until:s.tick+ticks}
 s.stats.evades++
 effectEvent(s,'evade',p,.08,'rush')
}
export function action(s,a,p){
 const m=a.move
 p.evade=''
 if(!m||s.tick>=m.until)return
 p.evade=m.kind
 const k=Math.sin(Math.PI*(s.tick-m.start)/(m.until-m.start))
 if(m.kind==='step'){
  const lift=Math.max(0,1.26*k-p.h)
  p.h+=lift;p.y+=lift
 }else if(m.kind==='jump'||m.kind==='grab'){
  const h=(m.kind==='jump'?2.35:1.48)*k
  if(p.h<h){p.y+=h-p.h;p.h=h}
 }else if(m.kind==='dodge')p.x+=m.sign*2.2*k
 else p.duck=2
}
