import {chord} from './lanes.mjs'
// Reuse the street renderer's pooled boxes and palette. Keep the longitudinal
// opening clear of the camera boom. Framing is outboard of the running deck.
export function dressPassages(s,r,box){
 const ink=0x102849,glass=0x277196,ice=0x81f8ea,gold=0xffac42
 for(const p of r.city.surfaces){
  if(p.kind!=='passage')continue
  const a=chord(s,p),x=a.x-r.origin-p.z*r.bend,y=p.y,z=p.z
  const beam=(u,h,w,t,d,c)=>box(x+u,y+h,z,w,t,d,c)
  const tint=p.branch==='hall'?ice:p.branch==='climb'||p.branch==='high'?gold:0x75cdf8
  for(const k of [-1,1]){
   const u=k*(p.w*.5-.12)
   beam(u,.083,.14,.08,p.d-.12,tint)
   if(p.branch==='hall'){
    beam(u+k*.5,3.9,.43,7.8,p.d-.05,ink)
    beam(u+k*.23,3.45,.14,5.95,p.d-.27,glass)
    beam(u+k*.135,1.18,.09,.11,p.d-.36,ice)
    beam(u+k*.15,4.43,.075,.09,p.d-.36,ice)
    beam(u,6.7,.58,.36,p.d-.035,gold)
   }else if(p.branch==='span'){
    beam(u,-.78,.3,1.1,p.d-.08,ink)
    if(p.index%2===0)beam(u+k*.25,1.08,.18,2.45,.23,gold)
   }else if(p.branch==='climb'||p.branch==='high'){
    beam(u,-2.52,.33,4.49,.44,ink)
   }
  }
  if(p.branch==='hall'){
   beam(0,8.52,p.w+1.56,1.44,p.d-.032,ink)
   beam(0,7.76,p.w-.4,.065,.34,ice)
  }
 }
}
