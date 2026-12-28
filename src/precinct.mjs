import {hubs} from './city-state.mjs'
import profiles from './panels.json' with {type:'json'}

// District identity is permanent. Preserve earlier local sets on alternating blocks.
// Every role has a real placement site within the 60 × 20 address space.
export function precinct(node,i){
 const n=Math.floor(node/10),w=node%10,key=(family,v,count)=>family+'-'+(w+10*(v%count))
 const alt=(family,v)=>family+'-'+(w%5+5*(v%5))
 const stop=hubs.indexOf(i)
 return {
  patio:i%3!==2?key('patio',i+n+w,6):null,
  tower:i%3!==1?key('citadel',i+n+w,5):null,
  machine:i%3===2?null:key('utility',i+n+w,4),
  marker:i%4===0?key('obelisk',i/4+n+w,4):null,
  garden:i%3!==2?key('garden',i+n+w,3):null,
  car:i%4===1&&i!==13?key('carriage',Math.floor(i/4)+n+w,3):null,
  home:stop>=0&&(stop===0||(stop+n)%3===1)?alt('haven',n+stop):null,
  story:i%3===2?null:alt('keepsake',n+i)
 }
}
export function panelSet(node,i,side){
 if(i%5===3)return null
 const k=node%10,v=(Math.trunc(node/10)+i+(side===1?1:0))%4
 return profiles[k*4+v]
}
