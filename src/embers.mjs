import * as T from 'three'
import {DistrictArt} from './profiles.mjs'
import {offset} from './routes.mjs'
import {street} from './skyline.mjs'
// One pooled stream at five fixed channels. Each has a stable world address.
export function vents(scene){
 const max=480,xyz=new Float32Array(max*3),rgb=new Float32Array(max*3)
 const geometry=new T.BufferGeometry(),attr=new T.BufferAttribute(xyz,3)
 geometry.setAttribute('position',attr.setUsage(T.DynamicDrawUsage))
 const palette=DistrictArt.embers.map(c=>new T.Color(c))
 for(let i=0;i<max;i++)palette[(i*31%7)%3].toArray(rgb,3*i)
 geometry.setAttribute('color',new T.BufferAttribute(rgb,3))
 const mat=new T.PointsMaterial({size:.146,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const dust=new T.Points(geometry,mat)
 dust.frustumCulled=false;scene.add(dust)
 return (s,tier,enabled)=>{
  dust.visible=!!s.town&&enabled&&s.town.skyline>=51
  if(!dust.visible)return
  const count=[3,7,12][tier]
  let k=0
  for(let tile=Math.floor(s.z/8)-2;tile<=Math.floor(s.z/8)+5;tile++){
   const z=tile*8+4
   if(z<=0||z>=680)continue
   const mid=offset(s,z)
   for(let row=-2;row<=2;row++)for(let j=0;j<count;j++){
    const seed=(tile+3)*17+row*7+j*13,life=(seed*.137+s.time*(.76+seed%5*.07))%1
    const h=(10+seed%5)*life*(1-life)
    xyz[k++]=mid+row*9.2+Math.sin(seed*5.5)*(.13+life*1.33)
    xyz[k++]=street+.075+h
    xyz[k++]=-z+Math.sin(seed*4)*3.5-life*.64
   }
  }
  geometry.setDrawRange(0,k/3);attr.clearUpdateRanges();attr.addUpdateRange(0,k);attr.needsUpdate=true
 }
}
