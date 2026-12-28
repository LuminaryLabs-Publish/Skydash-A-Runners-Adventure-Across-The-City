import {courseRoof} from './rules.mjs'
import {offset} from './routes.mjs'
import {historyAt} from './history.mjs'
import * as T from 'three'
import atlas from './effect-atlas.json' with {type:'json'}
// Nexus 0.0.7 trajectories are baked at 60 Hz. Replay uses simulation time, including slow motion.
export const limits=[500,1500,3000]
export const recipes=atlas.fx
export function makeEffects(scene){
 const geometry=new T.InstancedBufferGeometry(),tile=new T.PlaneGeometry(2,2)
 geometry.index=tile.index;geometry.setAttribute('position',tile.attributes.position)
 const max=limits[2],attr=(name,n)=>{
  const a=new T.InstancedBufferAttribute(new Float32Array(max*n),n).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute(name,a);return a
 }
 const centres=attr('origin',3),paint=attr('tint',4),form=attr('shape',4)
 const material=new T.ShaderMaterial({name:'Nexus particles',depthWrite:false,transparent:true,
  vertexShader:`
   attribute vec3 origin;attribute vec4 tint,shape;
   varying vec4 ink; varying vec2 p; varying float kind;
   void main(){
    p=position.xy;ink=tint;kind=shape.x;
    vec2 xy=p*shape.yz;float a=shape.w;
    vec4 v=viewMatrix*vec4(origin,1.);
    if(kind>5.5 && kind<6.5){
     // The landing print sits in world space, including the slope of the roof.
     v=viewMatrix*vec4(origin+vec3(xy.x,xy.y*a,-xy.y),1.);
    }else v.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*xy;
    gl_Position=projectionMatrix*v;
   }`,
  fragmentShader:`
   varying vec4 ink;varying vec2 p;varying float kind;
   void main(){
    vec2 d=abs(p);float r=length(p),v=r;
    if(kind<.5)v=r*(1.+.12*sin(p.x*5.+p.y*3.));
    else if(kind<1.5)v=d.x+d.y*d.y;
    else if(kind<2.5)v=d.x+d.y+7.*d.x*d.y;
    else if(kind<3.5)v=max(abs(p.x+.31*p.y),abs(p.y)*.97);
    else if(kind<4.5)v=abs(r-.86)*7.;
    else if(kind<5.5)v=max(d.x,d.y);
    else if(kind<6.5){
     float radial=max(max(d.x,d.y),.7071*(d.x+d.y));
     v=abs(radial-.842)*8.;
    }else{
     float spokes=abs(fract(atan(p.y,p.x+.00001)*1.59155+.5)-.5)*2.;
     v=r*(1.+spokes*1.08);
    }
    if(v>=1.)discard;
    vec3 c=ink.rgb*(.66+.34*step(v,.77));
    if(kind>6.5){
     // Hard comic-book flare, two warm bands and a navy rim.
     c=mix(vec3(1.,.89,.34),vec3(1.,.24,.025),step(.38,v));
     c=mix(c,vec3(.048,.012,.063),step(.77,v));
    }else if(kind>5.5){
     c=mix(ink.rgb,vec3(.008,.025,.087),step(.62,v));
    }else if(kind>4.5){
     float band=step(.21,p.y-p.x*.46);
     vec3 face=ink.rgb*(.53+.47*band)+.13*step(.50,p.y);
     vec3 stroke=vec3(.004,.012,.049)+ink.rgb*(.04+.12*band);
     c=mix(face,stroke,step(.72,v));
    }
    gl_FragColor=vec4(c,ink.a*(kind>4.5?1.:1.-smoothstep(.79,1.,v)));
    #include <colorspace_fragment>
   }`})
 const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;mesh.renderOrder=5;scene.add(mesh)
 const a=atlas.trail,strip=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(a.positions,3)
 strip.setAttribute('position',pos);strip.setIndex(a.indices)
 const tail=new T.Mesh(strip,new T.MeshBasicMaterial({color:0x4ddfff,transparent:true,depthWrite:false,opacity:.76,side:T.DoubleSide}))
 tail.frustumCulled=false;scene.add(tail)
 const colors=new Map(),pool=Array.from({length:196},()=>({})),counter={}
 for(const all of Object.values(recipes))for(const q of all)colors.set(q.id,q.palette.map(c=>new T.Color('#'+c)))
 let n=0,cap=0,landings=0,deaths=0,prev=null,last=-1,bursts=[],serial=0,peak=0,denied=0
 function burst(k,p,t,scale=1,variant=serial++){
  const all=recipes[k];if(!all)return
  const item=pool.length?pool.pop():bursts.shift()
  item.pulse=k==='bank'&&prev.town?4:k==='land'?1:p.k==='fatal'&&k==='rubble'&&scale===1?2:p.k==='crash'&&prev.endless&&k==='crash'?3:0
  item.box=['near','lost','fatal','evade','ability0','boost'].includes(p.k)||k==='crash'||k==='rubble'||k==='train'||k==='barrel'||p.k==='crash'||p.k==='sector'
  item.q=all[variant%all.length];item.x=p.x+offset(prev,p.z);item.y=p.y;item.z=p.z;item.t=t;item.scale=scale
  bursts.push(item)
 }
 // These accents use the same clock, particle budget and instanced pass as the baked tracks.
 function stamp(b,k,x,y,z,w,h,a,r,g,blue,alpha){
  if(n>=cap){denied++;return}
  centres.setXYZ(n,b.x+x,b.y+y,-b.z+z)
  paint.setXYZW(n,r,g,blue,alpha)
  form.setXYZW(n,k,w,h,a);n++
 }
 function accent(b,age){
  const land=b.pulse===1,span=land?17:b.pulse===2?23:30
  if(age>=span)return
  const u=age/span,ease=1-(1-u)**3
  if(land){
   landings++
   const radius=(.54+1.22*ease)*Math.min(1.18,b.scale)
   stamp(b,6,0,.086,0,radius,radius*.82,b.slope,.19,.96,.98,(1-u*u)*.70)
   return
  }
  if(b.pulse===4){
   // An upward mint chevron stays at the shelter, clear of the travel lane.
   for(const side of [-1,1])stamp(b,5,.19*side,1+ease*.86,.14,.14,.36,side*.76,.38,1,.68,1-u*u)
   return
  }
  deaths++
  const large=b.pulse===3,radius=large?1.91:1.09
  const t=Math.min(1,u*1.74),flash=.28+radius*Math.sin(t*Math.PI)
  if(t<1)stamp(b,7,0,1.19,.79,flash,flash,.25+t*.53,1,.65,.15,1-t**4)
  const m=large?16:9
  for(let j=0;j<m;j++){
   const a=j*2.39996+b.z*.11,dist=radius*(.1+ease*(.7+(j%4)*.19))
   const w=(.12+.055*(j%3))*(1-u*.76),hot=j%3
   stamp(b,5,Math.cos(a)*dist,.99+Math.sin(a)*dist*.69+1.34*u-1.86*u*u,
    Math.sin(a*4)*dist*.71,w,w*(hot?.8:1.33),a+u*(j%2?4:-4),
    hot?1:.035,hot===2?.17:hot?.74:.8,hot?.034:1,1-u*u)
  }
 }
 function draw(b,t){
  const {q,scale}=b,age=(t-b.t)*60
  if(age<-.001||age>135)return
  if(b.pulse===3)return
  const palette=colors.get(q.id)
  for(const [start,life,l,x,y,z,vx,vy,vz] of q.tracks){
   const f=age-start,u=f/life
   if(f<0||u>=1)continue
   if(n>=cap){denied++;return}
   const size=q.size*scale*(b.pulse===1?.52:1)*(l===2?1.8:l===3?.62:1)*(1-.53*u)
   const k=b.box&&l!==2?5:l===2?2:q.shape,c=palette[(l-1)%palette.length]
   const d=f/6000
   centres.setXYZ(n,b.x+(x*.001+vx*d)*scale,b.y+.12+(y*.001+vy*d+q.acc[l]*f*(f+1)/7200)*scale,-b.z-(z*.001+vz*d)*scale)
   paint.setXYZW(n,c.r,c.g,c.b,(1-u*u)*(k===0?.64:.97))
   form.setXYZW(n,k,size*(k===1?.24:k===4?1+u*4:1),size*(k===1?2.2:k===4?1+u*4:1),k===5?0:k===1?Math.atan2(-vx,vy):.08*vx+u*2)
   n++
  }
 }
 function seal(){
  for(const a of [centres,paint,form]){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}
  mesh.visible=n>0;geometry.instanceCount=n;peak=Math.max(n,peak)
  counter.landings=landings;counter.deaths=deaths
  counter.n=n;counter.peak=peak;counter.cap=cap;counter.calls=Number(n>0)+Number(tail.visible);counter.denied=denied
  return counter
 }
 function frame(s,events,tier,on,nearby,color){
  const t=s.time,tick=s.tick;landings=deaths=0;cap=limits[tier];n=0;denied=0;tail.visible=false
  if(s!==prev||tick<last||!on){while(bursts.length)pool.push(bursts.pop());serial=peak=0;last=-1;prev=s}
  if(!on)return seal()
  for(const e of events){
   if(s.endless&&s.restart){
    if(e.k==='lost')continue
    if(e.k==='crash'){burst('crash',e,e.t??t);continue}
   }
   if(s.town&&e.k==='bank'){burst('bank',e,e.t??t,.38);continue}
   const power=e.k==='bank'||e.k==='win'
   burst(e.fx||e.k,e,e.t??t,e.k==='bank'?.7:power?1.7:e.k==='land'?.6+e.impact:1)
   if(e.k==='land'&&bursts.at(-1)?.pulse===1){
    const u=e.z%34
    bursts.at(-1).slope=Math.abs(e.x)<7&&u>18&&u<25?courseRoof(s,Math.floor(e.z/34)).rise/7:0
   }
   if(e.k==='lost'||e.k==='fatal')for(let j=0;j<3;j++)burst('rubble',{...e,y:e.y+.62*j},t,.65)
   if(e.k==='crash')burst('crash',e,t)
   if(e.k==='rumble')burst('rubble',e,t,1.85)
   if(e.k==='barrel')burst('embers',e,t)
   if(e.k==='bank')for(const side of [-1,1])burst('bank',{...e,x:e.x+side*2.18,y:e.y+.32},t,.72)
   else if(power)for(let i=-2;i<=2;i++)burst(e.k,{...e,x:e.x+i*1.12,y:e.y+.64},t,1.3)
  }
  if(Math.floor(tick/5)!==Math.floor(last/5)&&!s.restart){
   if(s.flow||s.flip||s.wall||s.dash||s.kick||s.rope||s.skid||s.slow)burst(s.wall?'wall':s.rope?'ability3':s.skid?'slick':'rush',s,t,.77)
   else if(Math.abs(s.vz)>5&&s.h<.1)burst(s.duck?'slide':'run',s,t,.63)
   for(const q of nearby)if(q.age<0&&q.z-s.z<25&&q.z-s.z>-7&&(q.warn||q.hot)){
    const p={x:q.x,z:q.z,y:q.base+.15}
    if(q.kind==='steam'&&q.hot)p.y+=.64
    burst(q.kind,p,t,q.warn?.48:q.kind==='steam'?1.44:.77)
   }
  }
  if(Math.floor(tick/10)!==Math.floor(last/10)){
   const stage=s.endless?s.section%5:Math.min(4,Math.floor(s.active/(s.limit/5)))
   for(let j=0;j<=tier;j++)burst(['spray','gust','plume','neon','neon'][stage],{x:Math.sin(tick*3.1+j*2.5)*7,y:s.y+.8+j*1.82,z:s.z+3+(tick+11*j)%13},t,.56)
  }
  last=tick
  for(let i=bursts.length-1;i>=0;i--){
   if(t-bursts[i].t>2.25){pool.push(bursts[i]);bursts.splice(i,1);continue}
   draw(bursts[i],t)
  }
  for(const b of bursts){
   if(!b.pulse)continue
   const age=(t-b.t)*60
   if(age>=-.001)accent(b,Math.max(0,age))
  }
  if(!s.restart&&s.history.length>27&&(s.flow||s.flip||s.wall||s.kick||s.dash||s.slow||s.charge||s.rope)){
   for(let i=0;i<pos.count;i++){
    const j=a.positions[i*3+2],p=historyAt(s,j*2),w=a.positions[i*3]*.17*(1-j/14)
    pos.setXYZ(i,p.x+offset(s,p.z)+w*Math.cos(p.angle),p.y+.17+.065*(i%2),-p.z-w*Math.sin(p.angle))
   }
   pos.needsUpdate=true;tail.material.color.set(color);tail.visible=true
  }
  return seal()
 }
 // Used by the contact sheet and deterministic saturation test.
 function sample(shots,t,tier=2){n=denied=0;cap=limits[tier];tail.visible=false;for(const shot of shots)draw(shot,t);return {...seal()}}
 return {frame,sample}
}
