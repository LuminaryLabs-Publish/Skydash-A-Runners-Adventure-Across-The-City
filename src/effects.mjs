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
    v.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*xy;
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
    else v=max(d.x,d.y);
    if(v>=1.)discard;
    vec3 c=ink.rgb*(.66+.34*step(v,.77));
    if(kind>4.5){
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
 let n=0,cap=0,prev=null,last=-1,bursts=[],serial=0,peak=0,denied=0
 function burst(k,p,t,scale=1,variant=serial++){
  const all=recipes[k];if(!all)return
  const item=pool.length?pool.pop():bursts.shift()
  item.box=['near','lost','fatal','evade','ability0','boost'].includes(p.k)||k==='crash'||k==='rubble'||k==='train'||k==='barrel'||p.k==='crash'||p.k==='sector'
  item.q=all[variant%all.length];item.x=p.x+offset(prev,p.z);item.y=p.y;item.z=p.z;item.t=t;item.scale=scale
  bursts.push(item)
 }
 function draw(b,t){
  const {q,scale}=b,age=(t-b.t)*60
  if(age<-.001||age>135)return
  const palette=colors.get(q.id)
  for(const [start,life,l,x,y,z,vx,vy,vz] of q.tracks){
   const f=age-start,u=f/life
   if(f<0||u>=1)continue
   if(n>=cap){denied++;return}
   const size=q.size*scale*(l===2?1.8:l===3?.62:1)*(1-.53*u)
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
  counter.n=n;counter.peak=peak;counter.cap=cap;counter.calls=Number(n>0)+Number(tail.visible);counter.denied=denied
  return counter
 }
 function frame(s,events,tier,on,nearby,color){
  const t=s.time,tick=s.tick;cap=limits[tier];n=0;denied=0;tail.visible=false
  if(s!==prev||tick<last||!on){while(bursts.length)pool.push(bursts.pop());serial=peak=0;last=-1;prev=s}
  if(!on)return seal()
  for(const e of events){
   const power=e.k==='bank'||e.k==='win'
   burst(e.fx||e.k,e,e.t??t,power?1.7:e.k==='land'?.6+e.impact:1)
   if(e.k==='lost'||e.k==='fatal')for(let j=0;j<3;j++)burst('rubble',{...e,y:e.y+.62*j},t,.65)
   if(e.k==='crash')burst('crash',e,t)
   if(e.k==='rumble')burst('rubble',e,t,1.85)
   if(e.k==='barrel')burst('embers',e,t)
   if(power)for(let i=-2;i<=2;i++)burst(e.k,{...e,x:e.x+i*1.12,y:e.y+.64},t,1.3)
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
