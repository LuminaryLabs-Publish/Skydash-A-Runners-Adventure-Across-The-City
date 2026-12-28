import {has} from './city-state.mjs'
import {center,laneX,cubic,smooth,distanceMap,along} from './bezier.mjs'

// The central roof uses course coordinates. Each adjacent roof owns a shared
// surface record for rendering, contact, edge catches and crew recovery.
const families=['car','truck','bus','train','lift','heli','cargo']
export function transitKind(i,side){
 const district=Math.floor(i/20),n=i%20
 if(!district&&n===0)return side===1?'heli':'car'
 if(!district&&n===1)return side===1?'truck':'bus'
 const pool=[['car','truck','car','bus','heli'],['bus','truck','car','train'],['lift','truck','heli','bus'],['train','lift','truck','train'],['cargo','heli','lift','heli']][district]||families
 return pool[(i*3+(side>0?1:0)+Math.floor(i/4))%pool.length]
}
const dimensions={car:[2.45,4.1,.17],truck:[2.92,5.6,1.1],train:[3.12,6.5,1.42],bus:[2.8,5.8,1.12],heli:[3.3,4.7,.6],cargo:[3.62,5,.32],lift:[3.95,4.1,.05]}
export function layout(s,r){
 const surfaces=[],rides=[],b=r.base,i=r.i
 for(const side of [-1,1]){
  const j=i*2+(side>0?1:0)
  const lane=u=>laneX(s,side,b+u)
  // Each surface is a short chord with the same two anchors as its neighbours.
  function add(kind,lo,hi,shift,w,y,index){
   const z=b+(lo+hi)*.5,dx=shift*side
   const l=lane(lo)+dx,h=lane(hi)+dx
   const x=(l+h)*.5
   const p={key:kind+'-'+j+'-'+index,kind,side,j,index,x,z,y,w,d:hi-lo,slope:(h-l)/(hi-lo)}
   surfaces.push(p)
   return p
  }
  const h=r.y+r.rise
  add('roof',0,9,0,8.3,r.y,0)
  add('road',9,24,0,8.3,r.y-1.63,0)
  add('roof',24,34,0,8.3,h,1)
  // A staggered step makes even uphill street exits reachable at walking speed.
  add('fixture',26.1,28.21,2.68,1.93+.04*(j%5),h+.34,0)
  add('step',21.4,24,2.95,2.3,(r.y-1.63+h)/2,0)
  for(const [k,a,z,y]of [[0,0,5.25,r.y],[1,24.6,28.8,h]]){
   const mid=(a+z)*.5,dist=Math.abs(lane(mid))
   add('bridge',a,z,-(dist-2.6)*.5,dist-10.8+.04,y,k)
   const p=surfaces.at(-1)
   p.x=side*(6.91+(dist-4.08-6.91)*.5);p.w=dist-4.08-6.91+.18
  }
  const top=r.y+1.6+(j%5)*.56,top2=h+1.83+((j+1)%4)*.57
  add('tower',0,15.7,8.87,6.62,top,0)
  add('tower',17.6,34,8.87,6.62,top2,1)
  add('balcony',2,8,4.9,1.85,(r.y+top)*.5,0)
  add('balcony',25,32,4.9,1.85,(h+top2)*.5,1)
  add('sill',9.4,15.6,5.11,1.05,top-1.6,0)
  add('sill',17.7,23.7,5.11,1.05,top2-1.65,1)
  let kind=transitKind(i,side)
  if(s.town&&i!==0){
   if(['lift','heli','cargo','train'].includes(kind))kind='bus'
   if(has(s.town,1)&&i%3===1&&side===1)kind='lift'
   if(has(s.town,2)&&i%3===2&&side===-1)kind='train'
   if(has(s.town,3)&&i%3===0&&side===1)kind='heli'
  }
  const [w,d,height]=dimensions[kind]
  const ride={key:'ride-'+j,kind,side,j,w,d,b,height,base:r.y,
   lift:kind==='heli'?5.15:kind==='cargo'?4.1:kind==='lift'?3.7:.04,
   period:(kind==='heli'||kind==='lift'?8.8:kind==='cargo'?9.6:5.9)+(i%4)*.39,
   phase:i===0?(side===1?.73:.61):((i*71+(side===1?31:15))%97)/97}
  ride.map=distanceMap(t=>flight(s,ride,t))
  rides.push(ride)
  const z=b+6.15
  r.people.push({x:lane(6.15),y:r.y,z,key:i*6+(side<0?5.25:5.5),skin:1+(j+8)%19,high:false})
 }
 // A lower service lane runs between the main viaduct and the boarding bays.
 const v=i%25,k=Math.floor(v/5),depth=[3.6,5,5.6,6,2.3][k]+.2*(v%5)
 const q={key:'service-'+i,kind:'service',side:-r.side,j:i,w:1.74+.07*(v%5),
  d:depth*.79,b,base:r.y,height:-.67,lift:0,phase:(i*11%23)/23,period:7}
 q.map=distanceMap(t=>flight(s,q,t));rides.push(q)
 r.city={surfaces,rides}
 return r
}
function flight(s,a,t){
 const z=a.b+cubic(9.2+a.d/2,13.1,19.8,23.8-a.d/2,t)
 if(a.kind==='service')return {x:a.side*cubic(8.32,8.7,8.45,8.23,t),z,y:a.base+a.height}
 return {x:laneX(s,a.side,z)+a.side*cubic(-.86,-1.4,.93,.66,t),z,y:a.base+a.height+a.lift*smooth(t)}
}
export function platform(s,a,time=s.time){
 const u=(time/a.period+a.phase)%1
 const progress=smooth(1-Math.abs(2*u-1))
 return {...flight(s,a,along(a.map,progress)),side:a.side,kind:a.kind,w:a.w,d:a.d,key:a.key,ride:a}
}
export function axis(p,z){return p.x+(p.slope||0)*(z-p.z)}
export function inside(p,x,z,pad=0){
 return Math.abs(z-p.z)<=p.d/2+pad&&Math.abs(x-axis(p,z))<=p.w/2+pad
}
export function platformById(s,r,key,time=s.time){
 const a=r.city?.rides.find(a=>a.key===key)
 return a&&platform(s,a,time)
}
export function support(s,r,x,z,ceiling=Infinity,pad=0,time=s.time){
 if(!r.city)return
 let high
 for(const p of r.city.surfaces){
  if(p.y<=ceiling&&(!high||p.y>high.y)&&inside(p,x,z,pad))high=p
 }
 for(const a of r.city.rides)if(a.side*x>7.02&&Math.abs(z-r.base-16.5)<8.1+pad){
  const p=platform(s,a,time)
  if(p.y<=ceiling&&(!high||p.y>high.y)&&inside(p,x,z,pad))high=p
 }
 return high
}
export function rotor(s,r,p){
 if(!r.city||Math.abs(p.x)<12)return false
 for(const a of r.city.rides)if((a.kind==='heli'||a.kind==='cargo')&&a.side*p.x>0){
  const v=platform(s,a)
  if(Math.hypot(p.x-v.x-a.side*3.38,p.z-v.z)<1.84&&p.y+1.5>v.y+2.26&&p.y<v.y+2.64)return true
 }
 return false
}
export function chord(s,p){
 const lo=p.z-p.d/2,hi=p.z+p.d/2
 const left=center(s,lo)+axis(p,lo),right=center(s,hi)+axis(p,hi)
 return {x:(left+right)*.5,slope:(right-left)/p.d}
}
