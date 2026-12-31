import {crown} from './elevations.mjs'
import {frontageStyle} from './art-direction.mjs'
import {offset} from './routes.mjs'
import * as T from 'three'
import {weather,replay,railFace} from './express.mjs'
// The two car ends are spaced 0.46 m apart. The inset continuous
// bellows have three visible tones and end just inside the door frame.
export const carPitch=9,bodyHalf=4.27
export function railSection(z,half=bodyHalf){
 const a=Math.max(.6,z-half),b=Math.min(22.4,z+half)
 return b-a>.012?[.5*(a+b),b-a]:null
}
const dark=0x0d2345,ice=0xbafaff,light=0xf9f5e4,amber=0xffc047,mod=(a,b)=>((a%b)+b)%b
// The street furniture, trains and animated skyline share a single instanced draw.
// The ghost has its own depth-tested transparent pass and no collision body.
export function makeCity(scene){
 const cube=new T.BoxGeometry(),tmp=new T.Object3D(),colors=new Map()
 function group(n,mat){
  const mesh=new T.InstancedMesh(cube,mat,n)
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.count=0
  scene.add(mesh)
  return mesh
 }
 const solid=group(960,new T.MeshLambertMaterial()),echo=group(12,new T.MeshBasicMaterial({transparent:true,opacity:.41,depthWrite:false}))
 const bounds=new T.Sphere()
 let route,layer=solid,frustum
 function box(x,y,z,w,h,d,c,yaw=0,roll=0,bend=0){
  x+=offset(route,z)
  if(layer.count>=layer.instanceMatrix.count)return
  // A conservative sphere covers every rotation, including train and rotor motion.
  if(frustum&&layer===solid){
   bounds.center.set(x,y,-z);bounds.radius=.5*Math.sqrt(w*w+h*h+d*d)+.002
   if(!frustum.intersectsSphere(bounds))return
  }
  if(!colors.has(c))colors.set(c,new T.Color(typeof c==='string'?'#'+c:c))
  tmp.position.set(x,y,-z);tmp.rotation.set(bend,yaw,roll,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix()
  layer.setMatrixAt(layer.count,tmp.matrix);layer.setColorAt(layer.count++,colors.get(c))
 }
 function finish(mesh){
  mesh.visible=!!mesh.count
  if(!mesh.visible)return
  for(const a of [mesh.instanceColor,mesh.instanceMatrix]){
   a.clearUpdateRanges();a.addUpdateRange(0,a.itemSize*mesh.count);a.needsUpdate=true
  }
 }
 function shadowRunner(s){
  const p=replay(s)
  if(!p||Math.abs(s.z-p.z)>29||Math.hypot(p.x-s.x,p.y-s.y,p.z-s.z)<.72)return
  layer=echo
  const {x,y,z,angle:a}=p,k=p.duck?.51:1,t=s.active*.247,cyan=0x5bfaff
  box(x,y+1.14*k,z,.462,.75*k,.35,cyan,a,p.wall*-.65)
  box(x+p.wall*.28,y+1.76*k,z,.46,.5*k,.45,light,a)
  for(const side of [-1,1]){
   const f=side*Math.sin(t)*.68
   box(x+side*.15,y+.46*k,z-f*.43,.16,.82*k,.21,cyan,a,0,f)
   box(x+side*.335,y+1.08*k,z+f*.4,.156,.7*k,.18,ice,a,0,-f)
  }
 }
 function rail(r,s,pack,t){
  const face=railFace(s,r)+.56,b=r.base,y=r.y
  for(const side of [-1,1]){
   const x=side*(face+1.12)
   box(x,y+.1,b+11.5,2.34,.34,21.9,dark)
   // Connector recessed 3 cm below the painted flank. A single surface
   // under every gap prevents overlap as carriage ends enter the crop.
   box(x,y+1.83,b+11.5,2.18,3.27,21.772,0x709399)
   box(x,y+3.505,b+11.5,2.20,.155,21.788,0xe8dfc9)
   box(x-side*1.117,y+2.23,b+11.5,.07,1.248,21.796,0x50849b)
   box(x-side*1.096,y+.66,b+11.5,.05,.129,21.75,0xc2dee0)
   for(const [offset,c]of pack.trains){
    const z=mod(offset+side*t*9,72)-6
    const span=railSection(z)
    if(!span)continue
    const mid=b+span[0],d=span[1]
    box(x,y+1.82,mid,2.24,3.34,d,c)
    box(x,y+3.51,mid,2.29,.24,d+.011,light)
    box(x,y+3.67,mid,1.49,.09,d+.022,0x39536b)
    box(x-side*1.13,y+2.23,mid,.1,1.32,d+.016,0x396780)
    box(x-side*1.14,y+.66,mid,.1,.18,d+.016,light)
    for(let j=-3;j<=3;j+=1.5){
     const at=z+j
     const glass=railSection(at,.583)
     if(!glass)continue
     box(x-side*1.19,y+2.25,b+glass[0],.043,1.05,glass[1],j===0?amber:0x9ad7db)
     if(j===0&&at>.65&&at<22.35)box(x-side*1.2,y+1.31,b+at,.05,1.95,.08,0x2c5068)
    }
    const vent=railSection(z,1.05)
    if(vent)box(x,y+3.8,b+vent[0],1.59,.24,vent[1],0x758797)
   }
  }
 }
 function draw(s,tier,reduce,particles,blocks,stage,visible){
  route=s;frustum=visible
  layer=solid;solid.count=echo.count=0
  const city=weather(stage),t=reduce?0:s.time
  const floor=s.y-s.h,near=s.z
  // Distant silhouettes parallax behind the last loaded, playable roof.
  // Fixed street addresses keep recognizable spires in the same bearing.
  if(s.town){
   const t=s.town,open=t.memory.open[t.node%10],set=t.node%10
   const row=mod(t.node*103+7,79),style=frontageStyle(t.node)
   // Narrow spires behind the midtown cluster, separated in depth.
   // The same fixed block keys are used after a checkpoint reload.
   for(let j=-9;j<=9;j++){
    const v=mod(j*23+row,67),x=j*8.85-(near-340)*.006
    const roof=10+Math.abs(j)*1.56+mod(v*5+set*3,16)+(v%4===0?9:0)
    const z=near+102+(v%3)*1.34,w=5.4+(v%3)
    const hue=v%3===0?style.haze:[0x6268ae,0x37699b,0x355588,0x456f99][(v+set)%4]
    box(x,roof*.5-8,z,w,roof+16,4.4,hue)
    box(x,roof+1.21,z,w*.64,2.49,3.5,hue)
    if(v%2===0)box(x,roof+4.12,z,.54,4.64,.58,hue)
   }
   for(let j=-8;j<=8;j++){
    const v=mod(j*47+row,83),x=j*6.8-(near-340)*.013
    // Distinct grouped skylines leave an open central sightline at each turn.
    const profile=2.6*Math.sin(.7*j+set)+Math.min(8,Math.abs(j)*1.31)
    const top=4.1+profile+mod(v*7+set,16)+(j===set-5?8:0)
    const z=near+85+v%4*2
    const h=top+21,w=4.7+v%5*.36
    const c=v%2?style.base:[0x24426a,0x37789a,0x285d91,0x47718c][v%4]
    box(x,top-h*.5,z,w,h,4.8,c)
    const landmark=j===set-5||j===set-1||j===set-7
    if(landmark)crown(box,x,top,z,w,style)
    else box(x,top+1.02,z,w*.71,2,3.9,c)
    box(x,top-1.05,z-2.47,w-.21,.75,.28,open&(1<<(v%5))?style.lit:style.glass)
    if(!landmark&&v%3===0)box(x+.32,top+4.1,z,.48,4.54,.48,dark)
   }
  }
  for(const q of blocks.values()){
   const r=q.r
   if(!q.g.visible)continue
   if(r.train&&!s.endless)rail(r,s,city,t)
   if(s.express&&r.gate&&r.i>=s.extract){
    // Shrink the direction beacon as it passes the leader, before it crosses the eye.
    const u=Math.max(0,Math.min(1,(r.base+26.7-near)/2.4))
    if(!u)continue
    const fade=u*u*(3-2*u)
    const y=r.y+r.rise+4.36
    for(const side of [-1,1])box(1.37*side*fade,y+.23*Math.sin(t*4),r.base+25.3,3.1*fade,.41*fade,.36*fade,0xafff46,0,.38*side)
   }
   if(r.tower){
    for(const side of [-1,1]){
     const x=side*7.61
     for(let j=0;j<6;j++){
      const z=r.base+1.8+j*4.9,age=Math.max(0,(near-z+12)/10),a=reduce?0:Math.min(1.6,age)
      if(a>=1.6)continue
      const y=r.y+1.5-6*a*a,tilt=-side*.6*a
      box(x+side*a*2,y,z,.84,7.3,4.61,dark,0,tilt)
      box(x+side*a*2,y+2.72,z,1.46,.42,4.64,0xff6643,0,tilt)
      if(!reduce&&a>0)box(x+side*a,y+3.7+2*Math.sin(a*3),z,.92,1.47,2.2,j%2?amber:ice,a*3,-a*4)
     }
    }
   }
  }
  // Give a stationary runner a visible warning before the wave removes support.
  if(s.express&&s.wave<136&&s.wave>near-11&&s.wave<near+10){
   const y=floor+.13
   for(let j=-5;j<=5;j++){
    const d=.5*Math.sin(j*16+t*6)
    box(j*1.21,y,s.wave+1.18+d*.33,1.33,.15,.39,0xff5132,Math.sin(j)*.14)
    if(!reduce)box(j*1.21,y+.43+d*.78,s.wave-.58,.8,.31,.69,j%2?dark:amber,t*4,j*t)
   }
  }
  if(!s.endless){
  for(const [side,offset,v,c,d]of city.cars){
   const z=mod(offset+side*t*v-near,142)-12
   if(z<-31||z>(tier?36:22))continue
   const x=side*(8.32+(offset%2)*1.76),y=-2.67
   box(x,y,z+near,1.48,.69,d,c);box(x,y+.53,z+near,1.27,.49,d*.6,dark)
   box(x,y+.05,z+near+side*d*.5,1.24,.19,.05,amber)
  }
  for(const side of [-1,1])box(side*9.25,-3.08,near+13,4.2,.26,63,0x263254)
  for(const [side,u,c]of city.air){
   const x=side*(8.47+2.08*Math.sin(t*.94+u)),y=floor+4.51+Math.sin(t*1.56+u),z=near+16+8*Math.sin(u+t*.62)
   box(x,y,z,1.75,1.28,3,c);box(x,y+.08,z-1.27,1.52,1,.78,dark)
   box(x,y+.07,z-1.68,1.24,.35,.12,ice)
   box(x,y+.16,z+2.17,.42,.46,2.55,c);box(x,y+.5,z+3.44,.17,1.31,.62,c)
   box(x,y+.81,z,.23,.56,.23,dark)
   for(const a of [0,Math.PI*.5])box(x,y+1.1+(a?.012:0),z,5.46,.086,.24,0x415679,t*9.4+a)
   for(const n of [-1,1])box(x+n*.63,y-.75,z,.19,.16,2.62,dark)
   box(x,y-.52,z-1.62,.38,.29,.2,amber)
  }
  }
  if(!reduce&&particles){
   const wet=city.weather==='rain',hot=city.weather==='embers',wind=city.weather==='wind'
   const n=[18,42,84][tier]
   for(let i=0;i<n;i++){
    const [a,b,h,v,c]=city.wind[i]
    const y=mod(h+t*v*(hot?1.4:wet?-6:-1.1),14)
    const x=mod(a+t*v*(wind?3:.7),24)-12
    if(Math.abs(x-s.x)<1.37&&y<3)continue
    box(x,floor+y-.7,near+mod(b-near,33)-4,wind?.41:.039,wet?.58:.086,.052,wet?ice:c,t*.6,wet?-.28:t*v)
   }
  }
  shadowRunner(s)
  finish(solid);finish(echo)
  return [solid.count,echo.count,city.weather,s.stats.rides,+s.lift,s.look,s.stats.tricks,s.stats.precision].join(',')
 }
 return {draw}
}
