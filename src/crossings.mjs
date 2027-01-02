// Keep the pinned, receipt-backed ground provider intact. Merge only the
// additional spans and moving decks with its highest eligible surface.
import {inside,axis,support as fixed,platform as original,platformById as find,rotor as outerRotor} from './lanes.mjs'
import {ferry,fallDepth} from './circuit.mjs'
export {inside,axis}
export function support(s,r,x,z,ceiling=Infinity,pad=0,time=s.time){
 let hit=fixed(s,r,x,z,ceiling,pad,time)
 const c=r.circuit
 if(!c||z<r.base+7-pad||z>r.base+24+pad||Math.abs(x)>5.5+pad)return hit
 for(const q of c.spans){
  if(!inside(q,x,z,pad))continue
  const y=q.y+q.pitch*(z-q.z)-fallDepth(s,r,q,time)
  if(y<=ceiling&&y> -11.5&&(!hit||y>hit.y))hit={...q,y}
 }
 for(const a of c.rides){
  const q=ferry(a,time)
  if(q.y<=ceiling&&(!hit||q.y>hit.y)&&inside(q,x,z,pad))hit=q
 }
 return hit
}
export const platform=(s,a,time=s.time)=>a.crossing?ferry(a,time):original(s,a,time)
export function platformById(s,r,key,time=s.time){
 const a=r.circuit?.rides.find(v=>v.key===key)
 return a?ferry(a,time):find(s,r,key,time)
}
export function rotor(s,r,p){
 if(r.circuit?.beat==='heli'){
  const h=ferry(r.circuit.rides[0],s.time)
  if(Math.hypot(p.x-h.x-h.side*3.38,p.z-h.z)<1.84&&p.y+1.5>h.y+2.26&&p.y<h.y+2.64)return true
 }
 return outerRotor(s,r,p)
}
