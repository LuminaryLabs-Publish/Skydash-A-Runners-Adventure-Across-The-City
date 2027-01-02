import {planBlock,buildCrossing} from './circuit.mjs'
import {activeWard,skyRow} from './ward-map.mjs'
import flight from './flightline.json' with {type:'json'}
import {has} from './city-state.mjs'
import map from './skyline.json' with {type:'json'}
import {axis} from './lanes.mjs'
import {laneX} from './bezier.mjs'
export const aerial=s=>!!s?.circuit||!!activeWard(s)||s?.town?.node===0&&s.town.layoutVersion===5&&(s.town.skyline===51||s.town.skyline===52)
export const street=map.street
export function buildSkyline(s,r){
 let spec=skyRow(s,r.i)??(s.town?.skyline===52?flight:map).rows[r.i]
 if(!aerial(s)||!spec)return r
 if(s.circuit)spec=planBlock(s,r,spec)
 r.sky=spec;r.weak=false;r.sling=false;r.splitTower=null;r.train=false
 r.flowBlock={...r.flowBlock,title:spec.name}
 const {base:b,i}=r
 const {surfaces,rides}=r.city
 // Reuse the factory's outer towers, roofs, cars and helicopter. The previous
 // road, broad bridges and continuous middle deck have no collision here.
 r.city.surfaces=surfaces.filter(p=>['tower','balcony','sill','roof','fixture'].includes(p.kind))
 r.city.rides=rides
 const make=(kind,x,lo,hi,w,y,side,slope=0)=>{
  const p={kind,x,z:b+(lo+hi)*.5,y,d:hi-lo,w,side,slope,sky:true,key:'sky-'+i+'-'+r.city.surfaces.length}
  r.city.surfaces.push(p)
  return p
 }
 for(const q of spec.plates){
  const {kind,start,end,side}=q
  const at=kind==='haven'||start>=24?1:end<=8?0:Math.max(0,Math.min(1,((start+end)*.5-10)/12))
  const lift=spec.flight?r.rise*q.grade+(kind==='catwalk'?.056:0):kind==='run'?0:r.rise*at+(kind==='catwalk'?.056:0)
  let x=q.x,width=q.w
  if(kind==='catwalk'){
   const extent=Math.max(...[start,end].map(z=>Math.abs(laneX(s,side,b+z))))-4.08
   width=Math.max(.12,extent-7.6)
   x=side*(7.6+width*.5)
  }
  if(!spec.flight&&kind==='run'&&r.rise!==0){
   make('run',x,start,18.9,width,r.y,side)
   for(let k=0;k<5;k++)make('run',x,18.9+.9*k,18.9+.9*(k+1),width,r.y+r.rise*(k+1)/5,side)
   continue
  }
  const plate=make(kind,x,start,end,width,r.y+q.y+lift,side,q.slope)
  if(spec.flight){
   plate.tag=q.tag
   if(kind==='shaft'){(r.faces??=[]).push(plate);r.core??=plate;continue}
  }
  if(kind==='shaft'||kind==='crown'||kind==='island')r.core=plate
 }
 for(const side of [-1,1]){
  const lane=z=>laneX(s,side,b+z)
  const low=lane(9),high=lane(24)
  if(!spec.flight&&r.core?.kind==='shaft'){
   // High balconies are one-way catches. A runner can jump from below
   // or wall-run above them and release onto the next landing.
   const half=r.core.w*.5
   make('perch',side*(half+1.35),14.6,20.55,2.66,r.y+3.16,side)
  }
  // Missing a vehicle can be recovered on the outward fire escape.
  const x=(low+high)/2+side*3.19
  make('escape',x,9,24,1.86,r.y-2.18,side,(high-low)/15)
  make('balcony',lane(22)+side*2.95,20.25,24,2.36,r.y+r.rise-1.08,side)
 }
 r.main=['hurdle','vault','slide'].includes(spec.center)?spec.center:'none'
 if(s.town&&has(s.town,0)&&(i===7||i===13||i===18)){
  // Workshop residents provide an additional low crossing beneath the jumps.
  make('repair',0,7.62,23.38,2.7,r.y-1.84,0)
  make('repair',0,20.7,23.4,2.5,r.y+r.rise-.91,0)
 }
 if(r.circuit){
  buildCrossing(r)
  r.exit='bridge'
  r.circuit.allRides=r.city.rides.concat(r.circuit.rides)
 }
 const people=r.people.filter(p=>p.key>i*6+5)
 const mark=(slot,x,z,y)=>people.push({key:i*6+slot,x,z:b+z,y,high:false,skin:1+(i*6+slot)%19})
 if(r.circuit){
  const {side,beat}=r.circuit
  const rescue=beat==='rescue'
  // Preserve the six resident slots and both outer boarding slots. Gold
  // detours put the pair on actual catch pads instead of over a moving gap.
  mark(0,0,4.9,r.y)
  mark(5,-side*5.25,5.2,r.y)
  mark(1,rescue?side*2.48:0,rescue?6.45:7,r.y)
  mark(2,rescue?side*2.48:0,23.68,r.y+r.rise)
  for(const k of [-1,1]){
   const p=r.city.surfaces.find(v=>v.sky&&v.side===k&&v.kind!=='catwalk'&&
     Math.abs(v.z-b-10.86)<v.d/2+.001)
   if(p)mark(k<0?3:4,axis(p,b+10.86),10.86,p.y)
   else mark(k<0?3:4,k*5.65,24.17,r.y+r.rise)
  }
  r.people=people
  return r
 }
 if(spec.flight){
  // Every resident stands on a generated plate. Stable identity slots allow
  // settlers from a saved city to keep their jobs after a layout upgrade.
  const locate=(slot,d,z)=>{
   const p=r.city.surfaces.find(q=>q.sky&&q.side===d&&q.kind!=='perch'&&Math.abs(b+z-q.z)<q.d/2+.0001)
   mark(slot,axis(p,b+z),z,p.y)
  }
  if(spec.entry){mark(0,0,4.9,r.y);mark(5,i%2?5.25:-5.25,5.2,r.y)}
  else{locate(0,-1,4.8);locate(5,1,5.4)}
  if(r.main!=='none'){mark(1,0,8.8,r.y);locate(2,0,17.8)}
  else{locate(1,-1,19.21);locate(2,1,19.64)}
  for(const side of [-1,1])locate(side<0?3:4,side,10.86)
  r.people=people
  return r
 }
 mark(0,0,4.9,r.y)
 if(r.main!=='none'){mark(1,0,8.8,r.y);mark(2,0,19.5,r.y)}
 else{mark(1,1.5,6,r.y);mark(2,0,24.25,r.y+r.rise)}
 for(const side of [-1,1]){
  const p=r.city.surfaces.find(q=>q.sky&&q.side===side&&q.z-q.d/2<=b+11&&q.z+q.d/2>b+11)
  mark(side<0?3:4,axis(p,b+11),11,p.y)
 }
 mark(5,i%2?5.25:-5.25,5.2,r.y)
 r.people=people
 return r
}
