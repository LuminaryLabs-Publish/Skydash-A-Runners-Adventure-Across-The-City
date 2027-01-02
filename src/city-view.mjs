import * as T from 'three'
// A short transparent exposure arc around each rotor. Both samples reuse
// its geometry and hub. Collision and motion of the landing deck stay exact.
const swept=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.56,depthWrite:false})
const trail=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.19,depthWrite:false})
export const rotorRate=9.4
import {avenue} from './avenues.mjs'
import {platform} from './crossings.mjs'
import {chord} from './lanes.mjs'
import {center} from './bezier.mjs'

// Local mesh units and contact volumes are kept separate. All placement
// comes from the same layout records that the runner and crew intersect.
const fleets={car:['motors',0,15],truck:['motors',15,10],bus:['motors',25,10],
 heli:['aircraft',0,10],cargo:['aircraft',10,5],train:['railcars',0,20],
 lift:['elevators',0,20],service:['fleet',0,25]}
export function vehicleId(q){
 const [family,start,count]=fleets[q.kind]
 return family+'-'+(start+(q.kind==='service'?q.j:Math.imul((q.j+107)^((q.j+107)>>>3),0x9e3779b1)>>>0)%count)
}
export function surfaceModel(p,node=null){
 const j=p.j,i=p.index
 switch(p.kind){
 case 'tower':case 'roof':return ['blocks-'+((4*j+2*i+(p.kind==='tower'?1:0))%70),7.8,8]
 case 'road':return ['roadbeds-'+(j%40),8.3,15]
 case 'bridge':return [node!=null&&p.index===0&&Math.floor(j/2)%4!==3?avenue(node,Math.floor(j/2),p.side).crossing[0]:'links-'+((2*j+i)%20),3,5]
 case 'passage':return ['links-'+((p.j*3+i)%20),3,5]
 case 'fixture':return ['fixtures-'+(j%25),p.w,2.11]
 default:return ['landings-'+((5*j+(p.kind==='balcony'?i:p.kind==='sill'?i+2:4))%35),3,5]
 }
}
// Recess both ends of each rendered crossing by 12 mm inside the
// side roofs. The walkable chord and every collision bound stay nominal.
// Different offsets prevent bridge, roof and road lips sharing one plane.
export function visualLength(p){
 const trim={passage:.021,bridge:.024,roof:.008,tower:.008,road:.012}[p.kind]??0
 return p.d-trim
}
export function cityBlock(s,r,g,put){
 const moving=[]
 function fixed(o,p,sx,sz,dy=0){
  const a=chord(s,p)
  o.matrixAutoUpdate=false
  o.matrix.set(sx,0,(r.bend-a.slope)*sz,a.x-r.origin-p.z*r.bend,0,1,0,p.y+dy,0,0,sz,-p.z,0,0,0,1)
  o.matrixWorldNeedsUpdate=true
  o.children[0].castShadow=false
  g.userData.facades.push(o)
 }
 for(const p of r.city.surfaces){
  if(p.sky)continue
  const [id,w,d]=surfaceModel(p,s.town?.node)
  fixed(put(g,id),p,p.w/w,visualLength(p)/d,p.kind==='bridge'?.044:0)
  if(p.kind==='passage'&&(p.index===0||p.index===3)){
   fixed(put(g,'arrow'),p,.64,.66,.095)
  }
  if(p.kind==='roof'&&!p.index)fixed(put(g,'beacons-'+(p.j%20)),p,1,1,.055)
 }
 for(const q of r.circuit?.allRides??r.city.rides){
  if(q.crossing&&['barge','swing'].includes(q.kind))continue
  const body=put(g,vehicleId(q)),rotor=body.children.find(m=>m.name.startsWith('Rotor'))
  let tail
  if(rotor){
   // Stored on the original armature so recycled bodies never accumulate samples.
   tail=rotor.children.find(o=>o.name==='Shutter')
   if(!tail){
    tail=new T.Mesh(rotor.geometry,trail);tail.name='Shutter';tail.rotation.y=-.19;rotor.add(tail)
    rotor.userData.restMaterial=rotor.material
   }
  }
  const side=rotor?q.side:1,service=q.kind==='service'
  body.matrixAutoUpdate=false
  if(!rotor)g.userData.facades.push(body)
  moving.push((t,reduce)=>{
   const p=platform(s,q,t),x=p.x+center(s,p.z)-r.origin-r.bend*p.z
   body.matrix.set(side,0,r.bend,x,0,1,0,p.y-(service?1.58:0),0,0,1,-p.z,0,0,0,1)
   body.matrixWorldNeedsUpdate=true
   if(rotor){
    rotor.rotation.y=reduce?0:t*rotorRate
    rotor.material=reduce?rotor.userData.restMaterial:swept
    rotor.children[0].visible=reduce;rotor.castShadow=reduce;tail.visible=!reduce
    rotor.userData.fullDetail=true;tail.userData.fullDetail=true
   }
  })
 }
 return (t,reduce)=>{for(const move of moving)move(t,reduce)}
}
