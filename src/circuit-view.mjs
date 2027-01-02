import {closureView} from './closure-view.mjs'
// The existing instanced solid stream draws track markings, deck ribs and
// machinery. Each pose is reconstructed from the simulation's own descriptor.
import {center} from './bezier.mjs'
import {ferry,fallDepth,wave,phaseAt,sectionAt,metres} from './circuit.mjs'
import {axis} from './lanes.mjs'
const navy=0x102744,steel=0x2c4965,ice=0xdcfffa,gold=0xffc63a,red=0xff4f37,green=0x9fff47
export function circuitSky(s,sky,fog,sun,hemi,temp,accent,normal){
 const a=sectionAt(metres(s))
 const shade=(p,k)=>p.id==='blackout'?k:0
 const dark=shade(a.from,1)*(1-a.fraction)+shade(a.to,1)*a.fraction
 const color=temp.set(a.from.sky).lerp(accent.set(a.to.sky),a.fraction)
 sky.lerp(color,.54+dark*.42);fog.lerp(color,.51+dark*.45)
 sun.intensity=normal*(1-.71*dark)
 hemi.intensity*=1-.57*dark
}
export function circuitView(s,r,box,place){
 const c=r.circuit,{p,beat:b,side}=c
 const tint=p.trim,base=p.floor,updates=[]
 const relative=(x,z)=>x+center(s,z)-r.origin-r.bend*z
 // Shear to the actual lateral and vertical course chords. Short chords
 // also keep edge paint on the correct side of a tightly curving beam.
 function solid(x,u,y,w,h,d,color,dx=0,dy=0){
  const z=r.base+u,o=box(color),x0=relative(x-dx*d/2,z-d/2),x1=relative(x+dx*d/2,z+d/2)
  o.matrixAutoUpdate=false
  o.matrix.set(w,0,x0-x1,(x0+x1)*.5,0,h,-dy*d,y,0,0,d,-z,0,0,0,1)
  return o
 }
 const flag=p.id==='blackout'
 const markers=[]
 const marker=(...a)=>{const o=solid(...a);markers.push(o);return o}
 const near=(x,u,y,w,h,d,color)=>solid(x,u,y,w,h,d,color)
 const sign=(x,u,y,id,size=1,yaw=0)=>place(id,relative(x,r.base+u),u,y,size,yaw)
 for(const q of c.spans){
  const crack=q.fragile!==undefined,split=q.style==='gold',edge=split?gold:crack?red:tint
  const ink=flag?0x213650:split?0x865534:crack&&b==='glass'?0x64dbe2:base
  const track=[],count=Math.ceil(q.d/5.4)
  const ribbon=(offset,u,high,w,h,d,color,bright=false)=>{
   const z=r.base+u
   const o=solid(axis(q,z)+offset,u,q.y+(z-q.z)*q.pitch+high,w,h,d,color,q.slope,q.pitch)
   if(bright)markers.push(o)
   if(crack)track.push([o,o.matrix.elements[13]])
   return o
  }
  for(let i=0;i<count;i++){
   const len=q.d/count,u=q.lo+len*(i+.5)
   ribbon(0,u,-.13,q.w,.26,len-.007,ink)
   ribbon(0,u,-.365,q.w-.13,.22,len-.012,navy)
   for(const k of [-1,1]){
    const x=k*(q.w/2-.095)
    ribbon(x,u,.022,.147,.044,len-.023,edge,true)
    ribbon(x,u,-.25,.175,.12,len-.04,steel)
   }
   if(b==='awning'){
    for(let j=-2;j<=2;j++)ribbon(q.w*j*.2,u,.016,.32,.032,len-.04,ice)
   }else if(crack){
    for(let j=0;j<5;j++)ribbon((j-2)*q.w*.163,u+.22*(j%2)-.11,.024,q.w*.162,.048,.085,navy)
    ribbon(0,u-len*.43,.016,q.w-.1,.034,.085,ice)
   }else if(p.id==='solar-heights'){
    for(const k of [-1,0,1])ribbon(k*q.w*.258,u,.02,.036,.04,len-.01,ice)
    for(let j=0;j<4;j++)ribbon(0,u+(j-1.5)*len*.25,.013,q.w-.25,.026,.05,ice)
   }else if(b==='beam'||b==='steps'||b==='climb'||b==='offset'){
    ribbon(0,u,-.7,.31,.72,len-.03,steel)
    ribbon(0,u,-1.06,q.w*.66,.135,len-.03,navy)
    ribbon(0,u-len*.4,.025,q.w-.21,.048,.091,edge,true)
   }else if(len>.9){
    ribbon(0,u,.019,.12,.038,len*.39,ice,true)
    ribbon(0,u-len*.46,.015,q.w-.41,.03,.055,navy)
   }
  }
  if(crack)updates.push((v,t)=>{
   const drop=fallDepth(v,r,q,t)
   for(const [o,y] of track){o.matrix.elements[13]=y-drop;o.visible=drop<y+11.6}
  })
  if(q.lo===7.6&&q.hi>9.1&&q.style!=='slide'){
   const x=axis(q,r.base+7.6)
   if(Math.abs(x)>1||b==='beam'||b==='steps'||b==='wall')sign(x,6.54,r.y+.056,'arrow',.47,-Math.atan(q.slope))
  }
 }
 if(c.lip){
  const q=c.spans[0]
  for(let i=-2;i<=2;i++)near(i*q.w*.171,c.lip-.26,q.y+q.pitch*(q.d/2-.26)+.051,q.w*.128,.071,.24,gold)
  for(const f of [-1,1])near(f*(q.w*.5-.11),c.target+.125,c.spans[1].y-c.spans[1].pitch*c.spans[1].d/2+.085,.19,.17,.28,green)
 }
 // A legible launch edge and receiving edge remain visible throughout
 // the crossing. These are paint strips, never invisible colliders.
 for(const u of [7.46,23.54]){
  const y=u<10?r.y:r.y+r.rise
  for(const k of [-1,1])near(k*3.07,u,y+.055,1.74,.06,.16,tint)
 }
 if(b==='grid'||b==='press'){
  const crusher=b==='press',w=Math.min(4.88,c.width)
  const colors=[green,gold,red],lamps=[]
  for(const k of [-1,1]){
   near(k*(w*.5+.12),14,r.y+1.14,.24,2.34,.48,navy)
   near(k*(w*.5+.12),14,r.y+2.34,.32,.16,.54,gold)
  }
  for(let j=0;j<3;j++){
   const list=[]
   for(const k of [-1,1]){
    list.push(near(k*(w*.5+.12),13.72,r.y+.41+j*.7,.21,.33,.11,colors[j]))
    if(!crusher)list.push(near(0,14+k*.23,r.y+.055+j*.07,w,.082,.14,colors[j]))
   }
   if(crusher)list.push(near(0,14,r.y+(j===2?1.61:3.18-j*.46),w,1,.92,j===2?0xbd55fb:colors[j]))
   lamps.push(list)
  }
  updates.push((v,t)=>{
   const state=wave(c,t)
   for(let i=0;i<3;i++)for(const o of lamps[i])o.visible=state===i
  })
 }
 if(b==='gust'||b==='glide'){
  for(const k of [-1,1])for(const z of [9,19]){
   const x=k*3.11
   near(x,z,r.y+1.2,.115,2.4,.16,navy)
   const tip=near(x+side*.49,z,r.y+2.32,.99,.26,.21,ice)
   near(x+side*.19,z,r.y+2.32,.19,.29,.23,red)
   updates.push((v,t,reduce)=>{if(!reduce)tip.matrix.elements[13]=r.y+2.32+.117*Math.sin(6*t+z)})
  }
  for(let j=0;j<7;j++){
   const u=9+j*1.8,o=near(0,u,r.y+1.1,b==='gust'?.87:.09,b==='gust'?.064:.62,.074,ice)
   updates.push((v,t,reduce)=>{
    const u0=reduce?.51:(t*1.05+j*.31)%1
    o.matrix.elements[b==='gust'?12:13]=b==='gust'?relative((u0-.5)*5.84*side,r.base+u):r.y+u0*3.4
   })
  }
 }
 if(b==='rescue'||b==='reach'){
  for(const k of [-1,1]){
   const x=side*2.48+k*1.25
   near(x,6.78,r.y+.54,.1,1.08,.14,navy)
   near(x,6.78,r.y+1.14,.17,.26,.21,gold)
  }
 }
 if(p.id==='night-market'){
  for(const k of [-1,1])for(let i=0;i<4;i++){
   const x=8.6*k,z=8+i*4.6,y=r.y+3.42+Math.sin(i)
   near(x,z,y,.67,.82,.74,i%2?gold:tint)
   near(x,z,y+.48,.53,.14,.56,navy)
   near(x,z,y-.48,.53,.14,.56,navy)
  }
 }
 if(p.id==='harbor'||p.id==='spillway'){
  // Canal stays under the playable lane. Quays leave the fire escapes free.
  near(0,17,-8.05,19,.24,34,0x247da3)
  for(let j=0;j<7;j++)near((j*3.7%16)-8,1.5+j*4.7,-7.91,2.34,.055,.18,0x7eedec)
 }
 if(b==='lift'||b==='hoist')for(const k of [-1,1]){
  near(k*3.21,15.5,r.y-2,.31,16,.26,steel)
  for(let j=0;j<5;j++)near(k*3.21,15.5,r.y+1.16*j,.33,.24,.32,gold)
 }
 if(b==='train'||b==='switch'){
  for(const k of [-1,1])near(k*1.23,15,-2.74,.19,.28,19,steel)
  for(let i=0;i<10;i++)near(0,6.5+i*1.91,-2.97,5.3,.2,.21,navy)
 }
 if(b==='swing'||b==='twin'){
  near(0,15.5,r.y+8.69,17,.63,2.22,gold)
  for(const k of [-1,1])near(k*7.83,15.5,r.y+1.39,.64,14.6,.67,navy)
 }
 for(const a of c.rides){
  if(!['swing','barge'].includes(a.kind))continue
  const parts=[]
  const item=(x,y,z,w,h,d,color,cable=false)=>parts.push({o:near(0,0,0,w,h,d,color),x,y,z,cable})
  item(0,-.62,0,a.w,1.24,a.d,b==='barge'?0x3d6580:0xbb4b31)
  item(0,-.084,0,a.w+.04,.165,a.d+.04,navy)
  item(0,-.012,0,a.w-.23,.04,a.d-.25,base)
  for(const k of [-1,1]){
   item(0,.018,k*(a.d/2-.17),a.w-.16,.04,.2,gold)
   item(k*(a.w/2-.12),.016,0,.16,.04,a.d-.22,tint)
   for(let j=0;j<6;j++)item(k*(a.w/2),-.65,(j-2.5)*a.d/6,.088,.89,.17,steel)
   if(a.kind==='swing')for(const l of [-1,1])item(k*(a.w/2-.04),0,l*(a.d/2-.14),.061,1,.061,gold,true)
  }
  updates.push((v,t)=>{
   const m=ferry(a,t)
   for(const part of parts){
    const {o,x,y,z,cable}=part,e=o.matrix.elements
    e[12]=relative(m.x+x,m.z+z);e[14]=-m.z-z;e[13]=m.y+y
    if(cable){e[5]=r.y+8.61-m.y;e[13]+=e[5]/2;e[4]=-m.x*.4}
   }
  })
 }
 if(r.closure)updates.push(closureView(r,solid))
 if(flag)updates.push((v,t,reduce)=>{
  const bright=reduce||phaseAt(c,t)<p.lit
  for(const o of markers)o.visible=bright
 })
 return (v,t,reduce)=>{for(const update of updates)update(v,t,reduce)}
}
