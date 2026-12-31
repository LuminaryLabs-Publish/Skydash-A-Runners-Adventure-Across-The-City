import {Rescue} from './profiles.mjs'
export function rescueCue(s){
 if(s.restart||s.ttl||!s.stranded.size)return ''
 let best=Rescue.guideRange,point
 for(const p of s.stranded.values()){
  const d=Math.hypot(p.z-s.z,p.x-s.x)
  if(d<=best){best=d;point=p}
 }
 if(!point)return ''
 if(s.chain.length>=36)return 'Full line · deposit first'
 const side=point.x-s.x,along=point.z-s.z
 const dir=Math.abs(along)>Math.abs(side)?(along<0?'BACK':'AHEAD'):(side<0?'LEFT':'RIGHT')
 if(best<Rescue.catchRadius)return Math.abs(s.y-point.y)>=Rescue.catchHeight?(point.y>s.y?'RESCUE ABOVE':'RESCUE BELOW'):'REGROUP'
 return 'RESCUE  '+dir+'  '+Math.ceil(best)+' m'
}
