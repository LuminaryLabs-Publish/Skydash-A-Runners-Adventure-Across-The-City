// Diversions live on the broad, level apron between two authored crossings.
// One decision per window. Neither rebuild order nor the frame clock rolls it.
import {Circuit} from './profiles.mjs'
const spec=Circuit.closures
export function planClosures(s,rows,index,mix){
 const t=s.town,seed=t?t.laneSeed:s.circuit.laneSeed
 if(seed==null||t&&!t.linear)return
 const section=mix(seed+Math.imul((t?.crossings??index)+1,0x9e3779b1))
 let last=0
 for(const [slot,[a,b]] of spec.windows.entries()){
  const roll=mix(section+slot)
  if(slot===1&&roll/4294967296>=spec.middleChance)continue
  const options=rows.slice(a,b+1).filter(r=>r.circuit&&!r.gate&&!r.bonus)
  if(!options.length)continue
  const r=options[mix(roll+31)%options.length]
  // Open on a side first. Subsequent openings never repeat the same lane.
  const lane=(mix(roll+73)&1)?(last===1?0:1):(last===-1?0:-1)
  const {spacing,line,opening,depth,shoulder}=spec
  const y=r.y+r.rise,z=r.base+line,x=lane*spacing
  r.closure={lane,x,z,y,front:z-depth/2-shoulder,back:z+depth/2+shoulder,clear:opening/2-shoulder}
  last=lane
  // Link both outer roofs to the same landing on BOTH faces. A runner
  // reaching a closed side by lift or tower can always walk back across.
  for(const side of [-1,1]){
   const tower=r.city.surfaces.find(p=>p.kind==='tower'&&p.side===side&&p.z>r.base+17)
   const w=Math.abs(tower.x)+Math.abs(tower.slope)*tower.d/2-tower.w/2-7.6+.12
   r.city.surfaces.push({kind:'catwalk',sky:true,key:'merge-'+r.i+'-'+side,side,
    x:side*(7.6+w/2),w,z:r.base+31.2,d:5.6,y:y+.115,slope:0})
  }
 }
}
export function laneNotice(s,r){
 const g=r?.closure
 if(!g||s.z<g.z-spec.warning||s.z>g.back||s.restart)return ''
 const lane=g.lane<0?'LEFT':g.lane>0?'RIGHT':'CENTER'
 // Signal the upcoming merge while the current crossing still needs its own line.
 return s.z<r.base+23.4?'NEXT  /  '+lane+' LANE   '+Math.ceil(g.z-s.z)+' m':lane+' LANE OPEN'
}
// Sweep the leading shoulder in either direction. Contact consumes only
// the component pushing into a shutter. Sideways input remains available.
export function shutterContact(s,g,x,z){
 if(Math.max(s.z,z)<g.front||Math.min(s.z,z)>g.back)return
 const edge=z<=g.front?g.front:z>=g.back?g.back:null
 if(edge!==null){
  if(s.z===z)return
  const at=x+(s.x-x)*(edge-z)/(s.z-z)
  if(Math.abs(at-g.x)>g.clear){
   s.z=edge;s.vz=s.airZ=s.dash=s.kick=0
   if(s.rope){s.rope=null;s.vy=Math.min(0,s.vy)}
   return
  }
 }
 if(s.z>g.front&&s.z<g.back&&Math.abs(s.x-g.x)>g.clear){
  s.x=g.x+Math.sign(s.x-g.x)*g.clear
  s.vx=s.airX=0
 }
}
