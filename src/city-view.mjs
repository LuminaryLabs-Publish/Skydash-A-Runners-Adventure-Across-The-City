import {platform,chord} from './lanes.mjs'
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
export function surfaceModel(p){
 const j=p.j,i=p.index
 switch(p.kind){
 case 'tower':case 'roof':return ['blocks-'+((4*j+2*i+(p.kind==='tower'?1:0))%70),7.8,8]
 case 'road':return ['roadbeds-'+(j%40),8.3,15]
 case 'bridge':return ['links-'+((2*j+i)%20),3,5]
 case 'fixture':return ['fixtures-'+(j%25),p.w,2.11]
 default:return ['landings-'+((5*j+(p.kind==='balcony'?i:p.kind==='sill'?i+2:4))%35),3,5]
 }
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
  const [id,w,d]=surfaceModel(p)
  fixed(put(g,id),p,p.w/w,p.d/d)
  if(p.kind==='roof'&&!p.index)fixed(put(g,'beacons-'+(p.j%20)),p,1,1,.055)
 }
 for(const q of r.city.rides){
  const body=put(g,vehicleId(q)),rotor=body.children.find(m=>m.name.startsWith('Rotor'))
  const side=rotor?q.side:1,service=q.kind==='service'
  body.matrixAutoUpdate=false
  if(!rotor)g.userData.facades.push(body)
  moving.push((t,reduce)=>{
   const p=platform(s,q,t),x=p.x+center(s,p.z)-r.origin-r.bend*p.z
   body.matrix.set(side,0,r.bend,x,0,1,0,p.y-(service?1.58:0),0,0,1,-p.z,0,0,0,1)
   body.matrixWorldNeedsUpdate=true
   if(rotor)rotor.rotation.y=reduce?0:t*14
  })
 }
 return (t,reduce)=>{for(const move of moving)move(t,reduce)}
}
