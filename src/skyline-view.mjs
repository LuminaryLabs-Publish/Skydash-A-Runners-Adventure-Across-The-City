import {bays} from './elevations.mjs'
import {frontageStyle} from './art-direction.mjs'
import {cutDepth} from './sight.mjs'
import {DistrictArt} from './profiles.mjs'
import {detail52} from './flightline-view.mjs'
import {chord} from './lanes.mjs'
import {center} from './bezier.mjs'
import {street} from './skyline.mjs'
const [ink,mint,gold,cream]=DistrictArt.paint
export function streetsAbove(s,r,box,place){
 const b=r.base,i=r.i,flight=r.sky.flight,style=frontageStyle(s.town?.node??0)
 const local=(x,u)=>x+center(s,b+u)-r.origin-(b+u)*r.bend
 const arrow=(x,u,y,yaw=0,size=.63)=>place('arrow',local(x,u),u,y+.068,size,yaw)
 const barrier=r.main!=='none'
 const rail=barrier?place(r.main+'-'+i%5,local(0,14),14,r.y):null
 if(rail)rail.scale.x=.74
 const mass=[],glazing=[],slices=[],details={shaft:1,span:1,landing:1,escape:1}
 // Individual chord transforms follow the same longitudinal segments as
 // the simulation. Offset paint layers vertically rather than stacking faces.
 for(const p of r.city.surfaces){
  if(!p.sky)continue
  const a=chord(s,p),x=a.x-r.origin-p.z*r.bend,y=p.y,z=p.z,w=p.w,d=p.d
  const type=p.kind,screen=type==='shaft',metal=['escape','balcony','catwalk','perch','repair'].includes(type)
  const mask={x:a.x,slope:a.slope,z,d,w}
  if(screen||type==='perch')slices.push(mask)
  const build=(dx,dy,dz,W,H,D,c)=>{
   const m=box(c)
   m.matrixAutoUpdate=false
   m.matrix.set(W,0,(r.bend-a.slope)*D,x+dx+(a.slope-r.bend)*dz,0,H,0,y+dy,0,0,D,-z-dz,0,0,0,1)
   if(screen&&flight&&dz<-.45*d&&D<.1&&H===1.26){
    // Keep the exposed cross section glazed. A window follows the cut
    // within its own floor slab and can never leave its solid.
    glazing.push([m,z-d/2+.026,z+d/2-.123,mask])
   }else if(screen||type==='perch')mass.push([m,c===ink?.041:c===wall?-.034:.008,type==='perch'?p.y:null,mask])
  }
  const wall=flight?(screen?r.sky.profile[1]:style.base):[0x214f78,0x175772,0x395079,0x304469][(i+(p.side||0)+4)%4]
  const ribbon=flight?r.sky.profile[2]:[0x35ecdf,0xff7050,0x59bff8,0xffbf48,0x9e80fb][i%5]
  const edge=metal?gold:screen?0xff922f:mint
  const flat=type==='hub'||type==='haven'
  const level=metal?0x374768:screen?0x21587b:flat?[0xa2c1ce,0xb6c9db,0x9ac3ca,0xa7c1d5][i%4]:0xbde2df
  build(0,-.124,0,w,.248,d-.022,level)
  if(flight){detail52(build,p,r.sky.profile,i,wall);bays(build,p,style,i,details)}
  if(p.tag==='step'){
   // The gold coping on each tread follows its actual change in height.
   for(const f of [-1,1])build(f*(w/2-.088),-.137,0,.153,.204,d-.014,ink)
   continue
  }
  if(flat){
   // Rooftop expansion joints and broad painted corner brackets. All
   // markings are shallow raised solids with distinct heights.
   for(const f of [-1,1]){
    const sign=f*(w*.5-.46)
    build(sign,.016,0,.21,.032,d-.18,ink)
    for(const k of [-1,1]){
     build(f*(w*.5-1.28),.023,k*(d*.5-.39),1.18,.034,.16,cream)
     build(f*(w*.5-.78),.021,k*(d*.5-1.06),.16,.03,1.12,cream)
    }
    for(const z of [-2.28,0,2.28])build(f*2.91,.018,z,.071,.025,1.13,0x608599)
    build(f*5.64,.012,0,.058,.022,d-.24,0x7f9cae)
   }
   for(const t of [-.24,.24])build(0,.004,d*t,w-.97,.007,.045,0x7294a2)
  }
  if(screen){
   // Tower identity, crown, wall-run guidance and a split arrow pair.
   const h=r.y+2.67-y
   if(p.tag!=='return'){
   build(0,h,-d/2-.045,w-.23,1.95,.24,ink)
   build(0,h+.865,-d/2-.19,w-.38,.114,.105,ribbon)
   build(0,h-.86,-d/2-.19,w-.38,.106,.116,ribbon)
   for(const side of [-1,1]){
    for(let j=0;j<5;j++)build(side*(w*.273-.28*Math.abs(j-2)),h+(j-2)*.263,-d/2-.211,.55,.274,.115,0xffde45)
   }
   }
   for(const side of [-1,1]){
    for(let j=0;j<5;j++){
     const dz=(flight?j*d*.176-d*.362:j*2.27-d*.38)
     build(side*(w*.5+.032),h+.51,dz,.105,.26,1.26,ribbon)
     build(side*(w*.5+.036),h+.26,dz+.67,.11,.33,.3,cream)
    }
   }
   build(0,-.34,0,w+.11,.115,flight?d-.04:d+.13,ink)
   build(0,-.24,0,w+.09,.055,flight?d-.03:d+.11,ribbon)
  }
  if(['stepRoof','slim','island','crown'].includes(type)){
   for(const f of [-1,1]){
    build(f*(w/2-.24),.02,0,.072,.035,d-.23,ink)
    build(f*(w/2-.69),.012,d/2-.43,.59,.021,.16,cream)
   }
   if(d>=4.15&&(!flight||p.kind!=='slim'||d>7.65))arrow(p.x,z-b,p.y,flight?-Math.atan(p.slope):0,.49)
  }
  if(!metal){
   const h=y-street-.26
   build(0,-h*.5-.253,0,w-.094,h,d-.115,wall)
   for(let j=0;j<(screen?Math.floor(h/2.28):2);j++){
    const level=-1.28-j*2.28
    build(0,level-.84,0,w-.052,.18,d-.062,ink)
    for(const v of [-1,0,1])build(v*w*.294,level,-d/2+.026,w*.246,1.26,.088,(i+j+v)%6===2?style.lit:style.glass)
   }
  }else{
   for(const f of [-1,1])build(f*(w*.5-.14),-.31,0,.18,.15,d-.075,ink)
   for(let k=0;k<d-.35;k+=.53)build(0,.016,k-d/2+.24,w-.36,.029,.092,0x99bbc0)
   if(type==='perch'){
    for(const front of [-1,1])build(0,-.42,front*(d/2-.15),w*.89,.16,.22,gold)
   }
   if(type==='escape'){
    if(d>4.7){
     const off=-p.side*(w*.5-.52)
     for(const f of [-1,1])build(off+f*.43,-1.55,-d*.36,.085,3.06,.1,gold)
     for(let j=0;j<6;j++)build(off,-.5-.45*j,-d*.36,.82,.082,.115,cream)
     for(const f of [-1,1])build(0,-.46,d*.33*f,w*.98,.22,.19,ink)
    }
    const off=p.side*(w/2-.06)
    for(const z of [-1,1])build(off,.423,z*(d/2-.18),.086,.88,.1,ink)
    build(off,.89,0,.105,.12,d-.23,gold)
    build(off,.45,0,.055,.05,d-.25,cream)
   }
  }
  for(const f of [-1,1]){
   build(f*(w*.5-.095),.027,0,.115,.049,d-.09,edge)
   if(screen){
    build(f*(w*.5-.034),-(y-street)/2,-d/2+.125,.16,y-street-.29,.26,gold)
    for(const h of [-.4,.6,2.45,4.25]){
     build(f*(w*.5-.006),r.y-y+h,0,.115,.114,d-.45,h===.6?gold:ink)
    }
   }
  }
  build(0,-.105,-d/2+.014,w-.08,.143,.066,edge)
  if(type==='hub'&&['cut','crown','split'].includes(r.sky.center)){
   for(let k=-4;k<=4;k++)build(k*.51,.031,d/2-.32,.31,.05,.24,r.sky.center==='split'?0xff6d4f:gold)
  }
 }
 const road=box(DistrictArt.street)
 road.position.set(0,street-.08,-b-17);road.scale.set(62,.16,33.998)
 for(const k of [0]){
  for(const sign of [-1,1]){
   const grate=box(DistrictArt.grate)
   grate.position.set(k*9.2+sign*.64,street+.026,-b-17);grate.scale.set(.86,.044,33.94)
  }
 }
 for(let v=-2;v<=2;v++){
  const stripe=box(DistrictArt.stripe)
  stripe.position.set(v*9.2,street+.032,-b-17);stripe.scale.set(.36,.062,33.85)
 }
 if(!flight||r.sky.entry)for(const d of [-1,1])arrow(d*3.93,4.15,r.y,-d*.82,.8)
 if(!r.station&&!flight&&!r.closure)arrow(0,26.2,r.y+r.rise)
 if((!flight||r.sky.entry)&&(barrier||r.sky.center==='crown'))arrow(0,6,r.y)
 // Trim only the pieces between the camera and the runner. The far
 // half of the wall and every simulation plane stay in their original place.
 const trim=(position,runnerY=Infinity,eye,runnerX)=>{
  for(const p of slices)p.cut=cutDepth(p,position,eye,runnerX)
  for(const [m,lo,hi,p] of glazing){
   const e=m.matrixWorld.elements
   const shift=Math.max(0,p.cut-.545-lo)
   m.visible=lo+shift<hi
   e[12]-=e[8]*shift/e[10]
   e[14]-=shift
  }
  for(const [o,recess,shelf,p] of mass){
   const e=o.matrixWorld.elements
   const depth=e[10],edge=-e[14]+depth/2
   // Retract the ledge face locally when the wall runner passes underneath.
   const clearance=shelf!==null&&s.town?.skyline===53?Math.max(0,Math.min(.68,(shelf-runnerY-.16)*.92)):0
   const near=Math.max(0,edge-(p.cut-.53-recess+clearance))
   if(near>=depth){o.visible=true;continue}
   o.visible=near>.015
   if(!o.visible)continue
   const keep=near/depth
   e[12]-=e[8]*(1-keep)*.5
   e[14]-=(depth-near)*.5
   e[8]*=keep;e[10]=near
  }
 }
 return {rail,trim}
}
