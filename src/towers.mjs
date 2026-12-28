import * as T from 'three'
import profiles from './towers.json' with {type:'json'}

// The same visual attachment works on authored panels and original GLB walls.
// Contact, ledge and lane records never enter the factory output.
export function towerProfile(ward,index,side){
 const v=(Math.floor(ward/10)+index+(side>0?1:0))%4
 return profiles[40*((Math.floor(index/4)+ward+(side>0?2:0))%3)+(ward%10)*4+v]
}
export function attachTower(group,roof,side,profile,city,add,cap){
 const span=city?14.66:19.84,center=city?13.1:12
 const support=group.userData.supports,first=support.length
 for(const [x,h,u,w,height,length,color] of profile.boxes){
  // Side roads and aircraft must pass beneath the upper storeys.
  // Keep a narrow structural pier beside the original running surface.
  if(city&&x+w/2>8.22&&h-height/2<9.1){
   const inner=x-w/2,upper=h+height/2
   if(inner<8.22)add((inner+8.22)*.5*side,roof.y+h,-roof.base-center-u*span,8.22-inner,height,length*span,color)
   if(upper>9.1){
    const edge=Math.max(inner,8.22),outer=x+w/2
    add((edge+outer)*.5*side,roof.y+(upper+9.1)*.5,-roof.base-center-u*span,outer-edge,upper-9.1,length*span,color)
   }
   continue
  }
  add(x*side,roof.y+h,-roof.base-center-u*span,w,height,length*span,color)
 }
 if(city)for(const [x,h,u,w,height,length,color] of profile.arcade)add(x*side,roof.y+h,-roof.base-center+u*span,w,height,length*span,color)
 if(cap)cap.position.y=roof.y+profile.top+.19
 const outer=7.45+profile.depth,lo=side>0?6.48:-outer,hi=side>0?outer:-6.48
 const mid=-roof.base-center
 const bounds=new T.Box3(new T.Vector3(lo,roof.y-17,mid-span/2-.32),new T.Vector3(hi,roof.y+profile.top+3.7,mid+span/2+.32))
 return {first,end:support.length,cap,bounds,hidden:false}
}
// Transform the viewing segment into the local sheared street frame once per roof.
// The original playable surface remains in place even on an overhead transfer.
export function towerSightline(){
 const inv=new T.Matrix4(),ray=new T.Ray(),target=new T.Vector3(),hit=new T.Vector3()
 return function update(group,eye,leader){
  const {towers,supports}=group.userData
  if(!towers.length)return
  inv.copy(group.matrixWorld).invert()
  ray.origin.copy(eye).applyMatrix4(inv)
  target.copy(leader).applyMatrix4(inv)
  ray.direction.subVectors(target,ray.origin)
  const distance=ray.direction.lengthSq()
  ray.direction.normalize()
  for(const t of towers){
   const hide=t.bounds.containsPoint(ray.origin)||t.bounds.containsPoint(target)||
    (ray.intersectBox(t.bounds,hit)!==null&&hit.distanceToSquared(ray.origin)<=distance)
   if(hide===t.hidden)continue
   t.hidden=hide
   for(let k=t.first;k<t.end;k++)supports[k].visible=!hide
   if(t.cap){t.cap.userData.cutaway=hide;t.cap.visible=!hide}
  }
 }
}
