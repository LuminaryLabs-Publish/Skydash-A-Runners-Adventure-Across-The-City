import {buildSkyline} from './skyline.mjs'
import {layout} from './lanes.mjs'
import {center,downtownBlock} from './bezier.mjs'
import routes from './terrain.json' with {type:'json'}
export const designs=routes
export const offset=center
export function attach(s,r,roll){
 const n=s.town?Math.min(4,1+Math.floor(s.town.node/10)):Math.floor(r.i/20)
 const pool=routes.filter(t=>t.level<=n||!n&&t.id===routes[0].id)
 const d=pool[(r.i===0?0:roll%pool.length)]
 const start=center(s,r.base)
 r.bend=(center(s,r.base+34)-start)/34
 r.origin=start-r.bend*r.base
 r.flowBlock=downtownBlock(s,r.i)
 if(r.flowBlock&&![5,6,7,15,16].includes(r.i)){
  const {left,right}=r.flowBlock,open=['walk','high','span']
  r.openSide=open.includes(left)?-1:open.includes(right)?1:0
 }
 if(r.flowBlock&&r.i===7)r.splitTower={left:7.4,right:17.65,front:7.98,back:21.62}
 r.path=d
 r.weak=r.weak&&d.kind!=='climb'&&d.kind!=='timed'
 if(d.kind==='rail')r.train=true
 if(d.kind==='collapse')r.weak=true
 if(d.kind==='timed'&&!r.gate)r.exit='moving'
 if(d.kind==='crane')r.sling=true
 return buildSkyline(s,layout(s,r))
}
export function liftHeight(s,r){
 const t=r.path
 return t.height+(t.kind==='timed'?.65*Math.sin(s.time*t.rate+r.i):0)
}
export function ledge(s,r,x,z){
 const u=z-r.base,d=r.path
 if(!d||x*r.side<d.edge||x*r.side>d.edge+d.width||u<10||u>18)return 0
 return liftHeight(s,r)
}
export function lane(s,r,x,z){
 const d=r.path,u=z-r.base
 if(!d||u<=10||u>=18)return true
 const v=r.side*x
 return v<3.35||v>=d.edge&&v<=d.edge+d.width
}
