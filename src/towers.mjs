import * as T from 'three'
import pack from './towers.json' with {type:'json'}
const {towers:profiles,boulevard}=pack

export function towerProfile(ward,index,side){
 const v=(Math.floor(ward/10)+index+(side>0?1:0))%4
 return profiles[40*((Math.floor(index/4)+ward+(side>0?2:0))%3)+(ward%10)*4+v]
}
// An address consumes no gameplay RNG. Leave the starting transfer open.
export function frontage(ward,i,city,train){
 const row=boulevard.fronts
 if(!i||(!city&&train))return 0
 return row[(i+ward*3)%row.length]
}
export function attachTower(group,r,side,profile,city,add,ward){
 const setbacks=city?boulevard.citySetbacks:boulevard.streetSetbacks
 const start=r.flowBlock&&r.i===7?7.72:setbacks[(r.i+ward)%setbacks.length]
 const first=group.userData.supports.length
 const split=r.flowBlock&&r.i===7,span=split?13:city?15.6:19.84,center=split?14.8:12
 const bounds=new T.Box3()
 for(const [x,h,u,w,height,length,color] of profile.boxes){
  const px=(x-6.72+start)*side,y=r.y+h,z=-r.base-center-u*span,d=length*span
  add(px,y,z,w,height,d,color)
  bounds.expandByPoint(new T.Vector3(px-w/2,y-height/2,z-d/2))
  bounds.expandByPoint(new T.Vector3(px+w/2,y+height/2,z+d/2))
 }
 return {first,end:group.userData.supports.length,bounds}
}
