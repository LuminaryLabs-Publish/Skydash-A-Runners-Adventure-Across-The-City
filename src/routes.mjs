// Coordinates along the course remain metres. Each section shares its two
// seam anchors with neighbours. Every world consumer uses the same affine map.
import routes from './terrain.json' with {type:'json'}
export const designs=routes
function anchor(s,i){
 if(i<=0)return 0
 const k=(Math.imul(s.seed^(i>>1),2654435761)>>>25)%5
 return (i%4===1?1:i%4===3?-1:0)*(7+k)
}
export function offset(s,z){
 if(!s?.endless)return 0
 const i=Math.floor(z/34),x=anchor(s,i)
 return x+(anchor(s,i+1)-x)*(z-i*34)/34
}
export function attach(s,r,roll){
 const n=Math.floor(r.i/20)
 const pool=routes.filter(t=>t.level<=n||!n&&t.id===routes[0].id)
 const d=pool[(r.i===0?0:roll%pool.length)]
 const start=anchor(s,r.i)
 r.bend=(anchor(s,r.i+1)-start)/34
 r.origin=start-r.bend*r.base
 r.path=d
 r.weak=r.weak&&d.kind!=='climb'&&d.kind!=='timed'
 if(d.kind==='rail')r.train=true
 if(d.kind==='collapse')r.weak=true
 if(d.kind==='timed'&&!r.gate)r.exit='moving'
 if(d.kind==='crane')r.sling=true
 return r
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
