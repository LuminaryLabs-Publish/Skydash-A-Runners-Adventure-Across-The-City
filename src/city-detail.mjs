import {levelOf,levels,onward} from './campaign.mjs'
import {avenue} from './avenues.mjs'
import {precinct} from './precinct.mjs'
import {wayfinding as signs} from './art-direction.mjs'
import * as T from 'three'
import {hubs,homeID,jobAt,projects} from './city-state.mjs'

// Building IDs depend on local grid location only. Traffic and visitor poses
// are presentation only, so returning always restores the same roof layout.
export function designs(node,i){
 const k=(node*23+i*59)%12000
 return [
  ['ward',(k*3)%100],['vista',(k*7)%150],['horizon',(k*17)%60],
  ['works',(k*13)%80],['market',(k*11)%100],['crown',(k*7)%40],
  ['metro',(k*19)%60],['locals',(k*3)%50]
 ]
}
export function houseIndex(node,i,job){
 return job+5*(node%2)+10*hubs.indexOf(i)
}
// Visual-only variation keyed by permanent borough and block IDs. Never consumes the route RNG.
export function streetscape(node,i){
 const district=node%10,stop=Math.trunc(node/10)
 const id=(name,k)=>name+'-'+(10*k+district)
 const home=hubs.indexOf(i)
 return {
  roof:id('roofscape',(i+stop)%6),
  spire:id('pinnacle',(i*3+stop+1)%5),
  workshop:id('gantry',(i+stop)%4),
  machine:id('motor',(i+stop*3)%4),
  train:id('tram',(i+stop)%3),
  detail:id('fixture',(i*2+stop)%5),
  shelter:home>=0 && (home+stop)%2===0?id('refuge',(stop+Math.trunc(home/2))%3):null
 }
}

// Each ten-item set shares one silhouette across ten district palettes.
// The selection depends only on permanent city coordinates.
export function outposts(node,i){
 const v=Math.floor(node/10),k=node%10
 const key=(group,n)=>group+'-'+(10*n+k)
 return {
  roof:key('roofyard',(i+v)%6),tower:i%2?key('highrise',(i+v)%5):null,
  face:key('frontage',(i+v)%4),plant:key('foundry',(i+v)%3),
  landmark:i%2?null:key('monument',(i+v)%3),
  stop:i%4===1?key('wayside',(Math.floor(i/4)+v)%2):null,
  story:key('vignette',(i+v)%2)
 }
}
const badge=new T.PlaneGeometry(1,1)
function sign(g,x,y,z,width,height){
 const c=document.createElement('canvas');c.width=512;c.height=96
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=2
 const ctx=c.getContext('2d'),mat=new T.MeshBasicMaterial({map:tx,toneMapped:false,transparent:true,depthWrite:false})
 const o=new T.Mesh(badge,mat);o.position.set(x,y,-z);o.scale.set(width,height,1);g.add(o)
 let last=''
 return {setVisibility(a){o.visible=a>.015;mat.opacity=a;o.scale.y=height*(.45+.55*a)},write(text,color='#bcff34'){
   if(last===text+color)return
   last=text+color;ctx.fillStyle=signs.ink;ctx.fillRect(0,0,512,96)
   ctx.fillStyle=color;ctx.fillRect(0,0,512,6);ctx.fillRect(0,90,512,6)
   for(let i=0;i<3;i++)ctx.fillRect(10+i*12,29,7,38)
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='italic 900 57px sans-serif';ctx.fillText(text.toUpperCase(),267,51,418)
   tx.needsUpdate=true
  },dispose(){mat.dispose();tx.dispose()}}
}
export function cityDetail(s,r,g,place,box){
 const t=s.town
 if(!t||r.i>19)return
 const i=r.i,node=t.node,b=r.base,Y=r.y+r.rise,side=r.side,ward=node%10
 const arch=streetscape(node,i),site=outposts(node,i)
 const spec=designs(node,i),district=precinct(node,i)
 const ornament=(id,x,z,y,k=1,rot=0)=>{
  const o=place(id,x,z,y,k,rot)
  o.children[0].castShadow=false;g.userData.facades.push(o)
  return o
 }
 // The imported roof has several profiles. Place trim on its measured bounds.
 const crown=(o)=>{const m=o.children[0],geo=m.geometry
  if(!geo.boundingBox)geo.computeBoundingBox()
  return o.position.y+o.scale.y*(geo.boundingBox.max.y+m.position.y)
 }
 const add=(k,x,z,h,a=1,ang=0,id=spec[k][1])=>{
  const o=place(spec[k][0]+'-'+id,x,z,h,a,ang)
  o.children[0].castShadow=false;g.userData.facades.push(o);return o
 }
 // A stepped middle and outer skyline behind the playable side lanes.
 for(const d of [-1,1]){
  const j=d>0?0:1
  const kit=avenue(node,i,d)
  if(g.userData.frontage===d)continue
  const mid=add(0,d*30,6+j*6,Y-14,1,0,(spec[0][1]+j*31)%100)
  if(i%4===1 && j===0)ornament(kit.beacon,d*30,6,crown(mid)-.035,.96)
  else if(j===(i&1))ornament(i%3===0?kit.pavilion:district.patio||arch.roof,d*30,6+j*6,crown(mid)-.027,.82)
  else ornament(i%3===1?kit.plant:district.machine||arch.machine,d*30,6+j*6,crown(mid)-.021,.88)
  const high=add(1,d*34,24-j*2,Y-23,.94,0,(spec[1][1]+j*11)%150)
  ornament(j===0?district.garden||site.roof:site.plant,d*34,24-j*2,crown(high)-.045,.78)
  // Anchor the facing away from the train, on the street side of the wall.
  if(d!==side){
   const wall=mid.children[0],geo=wall.geometry
   if(!geo.boundingBox)geo.computeBoundingBox()
   const x=mid.position.x+wall.position.x+(d>0?geo.boundingBox.min.x:geo.boundingBox.max.x)
   ornament(site.face,x+d*.22,6+j*6,Y-10,.74,-d*Math.PI/2)
  }
  // Keep the outer mass behind the climbable roofs. It replaces one distant block.
  if(d===side)ornament(district.tower||arch.spire,d*(40+2*(i%3)),10+j*3,Y-21,.9)
  else if(site.tower)ornament(site.tower,d*46,12+j*3,Y-37,.89)
  else {
   const outer=add(2,d*48,12+j*3,Y-39,.98,0,(spec[2][1]+j*7)%60)
   ornament(district.marker||site.landmark,d*48,12+j*3,crown(outer)-.05,.83)
  }
 }
 // A recognizable profile repeats at the approach and midpoint of each ward.
 if(i===0||i===10){
  const row=Math.floor(node/10),side=(node+row)%2?1:-1
  const key=(ward*7+row*11)%40
  const post=add(2,side*26.8,21,Y-42,.83,0,(node+31)%60)
  // Place the crown at the measured top of this exact exported building.
  const roof=post.children[0].geometry
  if(!roof.boundingBox)roof.computeBoundingBox()
  const top=post.position.y+roof.boundingBox.max.y*post.scale.y
  if(i===10)ornament(avenue(node,i).beacon,side*26.8,21,top-.023,1.28)
  else add(5,side*26.8,21,top-.14,1.45,0,key)
 }
 const express=(i%4===1)
 const fleet=express?ornament(district.car||arch.train,side*24.66,15,Y-3.54,.88,side<0?0:Math.PI):add(6,26.8*side,14,Y-5,.91,side>0?0:Math.PI)
 if(express){
  const track=side*24.66
  box(side*27.19,20.36,Y-3.82,2.76,.53,3.55,0x234360)
  box(side*27.19,20.36,Y-12.2,1.72,16.31,1.88,0x183652)
  ornament(site.stop,side*27.19,20.36,Y-3.562,.63,side*Math.PI/2)
  box(track,17,Y-3.73,2.54,.36,33.96,0x17385c)
  for(const z of [3,17,31])box(track,z,Y-11.89,.78,16.01,1.16,0x21527c)
 }
 const deck=(side,index)=>r.city.surfaces.find(p=>p.kind==='tower'&&p.side===side&&p.index===index)
 const loc=p=>p.x
 const a=deck(side,1),c=deck(-side,0),d=deck(-side,1)
 // Place new details on the far edge, outside the main landing line.
 ornament(district.story||site.story,loc(d)-side*2.15,26.75,d.y+.012,.56,-side*Math.PI/2)
 // Vary the opening landmark on the raised tower's outer strip.
 if(i%4===0&&district.marker)ornament(district.marker,loc(c)-side*1.85,12.58,c.y+.004,.445,-side*Math.PI/2)
 else ornament(i%3===1?avenue(node,i).lamp:arch.detail,loc(c)-side*2.67,6.55,c.y+.009,.59)
 if(i%3===1)ornament(arch.workshop,loc(a)+side*1.35,25.5,a.y+.009,.68)
 else if(i%3===0)add(5,loc(a),25.5,a.y+.028,.79)
 else add(3,loc(a),25.6,a.y+.031,.84)
 add(4,loc(c),9.1,c.y+.028,1.12)
 if(t.memory.open[ward])add(3,loc(d),29,d.y+.03,.9,0,(spec[3][1]+5)%80)
 const panels=[]
 const shelter=[],posts=[]
 let resident,door,label,key,job,color,total=-1,lintel,baseBand,face
 if(r.station){
  key=homeID(t,i);job=jobAt(t,i);color=projects[job][3]
  const house=place(district.home||arch.shelter||'house-'+houseIndex(node,i,job),5.31*side,26.97,Y+.021)
  const base=5.31*side
  door=box(base,district.home?25.42:25.65,Y+1.2,1.81,2.36,.09,0x245074)
  shelter.push(house,door,box(base,district.home?25.36:25.57,Y+2.53,1.92,.13,.09,signs.gate))
  label=sign(g,base,Y+3.12,b+25.14,3.42,.66);panels.push(label)
  const name=face=sign(g,0,Y+3.39,b+24.79,6.27,.724);panels.push(name)
  // The outer corners of the bay use its district identity.
  name.write(i===19?(levelOf(node)===levels?'FINISH':'LEVEL  '+levelOf(onward(node))+'  ↑'):projects[job][0]+'  +')
  for(const f of [-1,1]){
   posts.push(box(f*3.54,25.15,Y+1.76,.26,3.54,.43,0x132c4c))
   posts.push(box(f*3.54,24.88,Y+1.67,.13,3.19,.135,signs.beacon))
   posts.push(box(f*3.54,25.12,Y+.23,.51,.44,.66,0x245574))
  }
  lintel=box(0,25.15,Y+3.39,7.48,.68,.53,signs.gate)
  baseBand=box(0,25.15,Y+3.06,7.52,.125,.55,0x173454)
  if(i===19)for(const f of [-1,1]){
   box(f*4.66,31.5,Y-.22,4.61,.43,4.97,0x31879a)
   box(f*6.7,31.5,Y+.10,.17,.24,4.82,0xcafa50)
   place('arrow',f*4.5,31.37,Y+.051,.88)
  }
  if(t.memory.homes[key]){
   resident=add(7,-side*4.52,26.47,Y+.024,.87,-side*.28)
   const n=t.memory.homes[key].n
   for(let j=0;j<Math.min(n,3);j++)add(7,loc(d)+(j-1)*1.42,22.8,d.y+.026,.83,0,(spec[7][1]+j+6)%50)
   if(n>=2)add(4,-side*5.61,28.23,Y+.03,.75,Math.PI,(spec[4][1]+3)%100)
  }
 }
 const portal=shelter.concat(posts)
 return {
  update(time,reduce){
   fleet.position.z=-b-16-(reduce?0:Math.sin(time*(express?.46:.74)+i)*11.6)
   if(!door)return
   // Collapse the canopy as the eye crosses it without changing the side doors.
   const uGate=Math.max(0,Math.min(1,(s.z-b-20.3)/3.45)),visibility=1-uGate*uGate*(3-2*uGate)
   face.setVisibility(visibility);label.setVisibility(Math.min(1,visibility*1.65))
   lintel.visible=baseBand.visible=visibility>.015
   lintel.scale.y=.68*visibility;baseBand.scale.y=.125*visibility;baseBand.position.y=Y+3.39-.35*visibility
   const n=t.memory.homes[key]?.n||0
   if(n!==total){total=n;label.write(n?n+' HERE':'SHELTER',n?signs.resident:signs.shelter)}
   const u=Math.min(1,Math.max(0,(s.z-b-13)/7,(s.z-b>12&&n)?1:0))
   const lift=u*u*(3-2*u)
   door.scale.y=2.36*(1-.955*lift);door.position.y=Y+2.39-door.scale.y*.5
   if(r.sky?.flight){
    // Portal columns and shelter roofs can block the chase view even
    // after the canopy is retracted. Keep their ground footprints.
    for(const o of portal){
     const size=o.userData.fullY??=o.scale.y
     const y=o.userData.baseY??=o.position.y
     const group=posts.includes(o)
     const u=Math.min(1,Math.max(0,(s.z-b-(group?21.6:22.4))/3.15))
     const scale=1-.934*u*u*(3-2*u)
     o.scale.y=(o===door?2.36*(1-.955*lift):size)*scale
     o.position.y=Y+((o===door?2.39-1.18*(1-.955*lift):y-Y))*scale
    }
   }
   if(resident&&!reduce)resident.rotation.y=-side*.34+Math.sin(time*1.2+i)*.12
  },
  dispose(){for(const o of panels)o.dispose()}
 }
}
export function walkingPose(w,tick,time){
 const u=Math.max(0,Math.min(1,(tick-w.start-w.delay)/38)),f=Math.min(1,u*1.38)
 const t=f*f*(3-2*f),z=Math.min(w.to-1.74,w.z)
 const x=w.x+(5.31*w.side-w.x)*t
 const forward=w.z+(z-w.z)*t+Math.max(0,(u-.7)/.3)*(w.to-z+.56)
 return {x,y:w.y+(w.base-w.y)*t,z:forward,h:0,angle:-w.side*Math.PI*.5*(1-Math.min(1,Math.max(0,(u-.52)*4))),step:time*18+w.delay}
}
