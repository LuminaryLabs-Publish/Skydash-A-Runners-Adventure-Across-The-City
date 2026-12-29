import {activeWard} from './ward-map.mjs'
import ward from './downtown.json' with {type:'json'}
export const downtown=s=>!!activeWard(s)||s?.town?.node===0&&s.town.layoutVersion===5
export const downtownBlock=(s,i)=>downtown(s)?(activeWard(s)??ward.rows)[i]:undefined
function sampleWard(s,z,side){
 const u=Math.min(20,Math.max(0,z/ward.span)),i=Math.min(19,Math.floor(u))
 const q=(activeWard(s)??ward.rows)[i].curves[side<0?1:side>0?2:0]
 return cubic(q[0],q[1],q[2],q[3],u-i)
}
// Cubic Hermite joins expressed as Bézier control points in course metres.
// The forward coordinate is linear. Adjacent pieces share position and tangent.
export function cubic(a,b,c,d,t){
 const u=1-t
 return u*u*(u*a+3*t*b)+t*t*(3*u*c+t*d)
}
export function smooth(t){return cubic(0,0,1,1,Math.min(1,Math.max(0,t)))}
function knot(seed,i,lane){
 if(i<=0)return lane*13
 const n=(Math.imul(seed^(i*5761)^(lane*131),0x9e3779b1)>>>24)/255
 if(lane)return lane*(12.3+n*2.7)
 return (i%4===1?1:i%4===3?-1:0)*(10+n*5)
}
function curve(seed,z,lane){
 if(z<=0)return lane*13
 const i=Math.floor(z/68),t=z/68-i,a=knot(seed,i,lane),d=knot(seed,i+1,lane)
 const b=a+(i?(d-knot(seed,i-1,lane))/6:0),c=d-(knot(seed,i+2,lane)-a)/6
 return cubic(a,b,c,d,t)
}
export const center=(s,z)=>downtown(s)?sampleWard(s,z,0):s?.endless?curve(s.seed,z,0):0
export function laneX(s,side,z){return side?(downtown(s)?sampleWard(s,z,side):curve(s.seed,z,side)):0}
export const laneWorld=(s,side,z)=>center(s,z)+laneX(s,side,z)
export function tangent(s,z,side=0){
 return (laneWorld(s,side,z+.25)-laneWorld(s,side,z-.25))*2
}
// Arc-length samples give vehicle segments a speed independent of curvature.
export function distanceMap(sample,n=32){
 const list=[0]
 let a=sample(0)
 for(let i=1;i<=n;i++){
  const b=sample(i/n)
  list.push(list[i-1]+Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z));a=b
 }
 return list
}
export function along(list,u){
  const n=list.length-1
  const d=Math.min(1,Math.max(0,u))*list[n]
  let l=0,r=n
  while(r-l>1){const j=(l+r)>>1;if(list[j]<d)l=j;else r=j}
  return (l+(d-list[l])/(list[r]-list[l]||1))/n
}
