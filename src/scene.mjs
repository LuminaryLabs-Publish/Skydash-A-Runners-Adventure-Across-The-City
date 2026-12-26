import * as T from 'three'
import {templates} from './mesh.mjs'
import {skills,engineskin,followers,roof,deck,ground,zone,sweeper,shuttle,sink,supported,bankX} from './rules.mjs'
const bits='hut vent solar tower water wind crane sign pipe palm umbrella planter tank dish shop horn kite cargo duct lounge marker arrow flag mast halo rings pylon ad helipad sails hoist depot rotor door satellite'.split(' ')
const themes=[
 [0x96ddff,0xfff7df,0x6094bd,0x0b6991],
 [0x8ae7dd,0xfff2d0,0x5aaeb4,0x087461],
 [0xffbb88,0xffc18e,0x84789f,0xb66b43],
 [0xcc96fb,0xffabb6,0x72689c,0x513998],
 [0x463b86,0xffa7bd,0x32305d,0x181634]
]
export function makeScene(canvas){
 const models=templates(),scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.12,130)
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
 renderer.shadowMap.type=T.PCFShadowMap
 const sun=new T.DirectionalLight(0xffeedc,2.22),hemi=new T.HemisphereLight(0xe4f4ff,0xe5b9b3,1.87)
 scene.add(sun,sun.target,hemi)
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-16,right:16,top:24,bottom:-19,near:.1,far:80})
 sun.shadow.normalBias=.036;sun.shadow.bias=-.00016
 scene.fog=new T.FogExp2(0xa4dbf5,.024)
 const sky=scene.background=new T.Color(themes[0][0])
 let quality=true,reduce=false,phase=-1,renderScale=1,chase=1,particlesOn=true
 const lite=new T.ShaderMaterial({
 vertexColors:true,
 uniforms:{mist:{value:scene.fog.color},dusk:{value:new T.Vector3(1,1,1)}},
 vertexShader:'varying vec3 tint;uniform vec3 mist;uniform vec3 dusk;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*normal);float s=max(0.,dot(n,vec3(-.48,.799,.365)));vec3 c=color*(vec3(.512,.57,.657)+s*vec3(.69,.58,.45)+n.y*.109)*dusk;float fog=smoothstep(11.,73.,-p.z);tint=sqrt(clamp(mix(c,mist,fog),0.,1.));gl_Position=projectionMatrix*p;}',
 fragmentShader:'varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}'
 })
 const full=models.blaze.children[0].material
 const play=new T.Group(),intro=new T.Group();scene.add(play,intro)
 const atlas=new Map(),colors=new Map(),dots=new T.CircleGeometry(1,16),ring=new T.RingGeometry(.69,.756,28),cube=new T.BoxGeometry(1,1,1)
 const shade=new T.MeshBasicMaterial({color:0x152341,transparent:true,opacity:.27,depthWrite:false})
 const white=new T.MeshBasicMaterial({color:0xffffff})
 function paint(c){
  if(!colors.has(c))colors.set(c,new T.MeshBasicMaterial({color:c}))
  return colors.get(c)
 }
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  cam.aspect=w/h;cam.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,quality?1.5:1)*renderScale);renderer.setSize(w,h,false)
 }
 function prefs(q,r,settings={}){
  renderScale=(settings.scale??100)/100;chase=(settings.distance??100)/100;particlesOn=settings.particles!==false
  reduce=r;quality=q;renderer.shadowMap.enabled=q;resize()
  full.needsUpdate=true;for(const m of Object.values(models))m.traverse(o=>{if(o.isMesh)o.material=q?full:lite});scene.traverse(o=>{if(o.material===full||o.material===lite)o.material=q?full:lite})
 }
 window.addEventListener('resize',resize);resize()
 function put(g,id,x=0,z=0,y=0,scale=1,angle=0){
  const o=models[id].clone();o.name=id;o.children[0].onBeforeRender=()=>{if(!atlas.has(id)){atlas.set(id,true);canvas.dataset.drawn=Array.from(atlas.keys()).join(',')}};o.position.set(x,y,-z);o.scale.setScalar(scale);o.rotation.y=angle;g.add(o);return o
 }
 function mesh(g,geo,mat,x=0,y=0,z=0){
  let o=new T.Mesh(geo,mat);o.position.set(x,y,z);g.add(o);return o
 }
 function disc(g,x,z,y,w,d,mat=shade,geo=dots){
  const o=mesh(g,geo,mat,x,y,-z);o.rotation.x=-Math.PI/2;o.scale.set(w,d,1);return o
 }
 function lamp(g,color){
  let mat=colors.get('glow'+color)
  if(!mat){
   const c=document.createElement('canvas');c.width=c.height=64
   const a=c.getContext('2d'),b=a.createRadialGradient(32,32,1,32,32,32)
   b.addColorStop(0,'#ffffff');b.addColorStop(.22,'#ffffff9c');b.addColorStop(1,'#ffffff00')
   a.fillStyle=b;a.fillRect(0,0,64,64)
   mat=new T.SpriteMaterial({map:new T.CanvasTexture(c),color,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
   colors.set('glow'+color,mat)
  }
  const s=new T.Sprite(mat);g.add(s);return s
 }
 function pivot(a,child,parent){const b=a[child],p=a[parent];b.position.sub(p.position);p.add(b)}
 function character(root,id,role,kit=0){
  const spot=new T.Group();root.add(spot)
  const rig=put(spot,engineskin[id]),a=Object.fromEntries(rig.children.map(q=>[q.name,q]))
  for(const d of ['L','R']){pivot(a,'Knee'+d,'Leg'+d);pivot(a,'Elbow'+d,'Arm'+d)}
  const oval=disc(spot,.085,0,.052,.52,.41),foot=(role==='crew'||role==='star')?null:disc(spot,0,0,.092,.94,.94,paint(role==='hero'?0xccff46:0xffca29),ring)
  const mark=role==='recruit'?put(spot,'marker',0,0,2.63,.56):null
  let power=null,glow=[],battery=null
  if(role==='hero'){
   const c=skills[kit][4]
   power=put(a.ElbowR,'glove-'+kit,0,-.206,-.122,1.18)
   battery=put(a.body,'battery-'+kit,0,-.46,1.061,.88)
   for(const d of ['L','R']){
    const orb=lamp(a.KneeL,c);a['Knee'+d].add(orb);orb.position.set(0,-.261,.199);glow.push(orb)
   }
   const lampR=lamp(power,c);lampR.position.set(0,-.07,.02);glow.push(lampR)
  }
  function pose(p,t,moving=true){
   const wall=p.wall||0,slide=p.duck>0,jump=p.h>.085&&!(p.vault>0),run=moving||jump
   const angle=p.angle??0,v=p.step||0,step=run?Math.sin(v):.064*Math.sin(3*t+id)
   const lean=slide?-1.105:p.dash?.7:jump?.155:run?.205:.018
   rig.rotation.order='YXZ';rig.rotation.set(lean,angle,-wall*.72+(p.kick?.148:0),'YXZ')
   spot.position.set(p.x,ground(p.z)+.035,-p.z)
   const slope=roof(Math.floor(p.z/34));oval.rotation.x=-Math.PI/2+((p.z-slope.base>=18&&p.z-slope.base<=25)?Math.atan2(slope.rise,7):0);if(foot)foot.rotation.x=oval.rotation.x
   const y=p.y===undefined?0:p.y-ground(p.z)
   rig.position.set((slide?-.41*Math.sin(angle):0)+wall*.33,y+(slide?.16:run&&!jump?.093*Math.abs(step):.018*Math.sin(3*t+id))-(p.land||0)*.006,slide?-.41*Math.cos(angle):0)
   a.Head.rotation.x=-lean*.61;a.Head.rotation.z=wall*.23;a.Head.rotation.y=mark?.22*Math.sin(t+id):0
   for(const d of ['L','R']){
    const f=d==='L'?-1:1,l=a['Leg'+d],el=a['Elbow'+d],ar=a['Arm'+d],kn=a['Knee'+d]
    ar.rotation.set(p.rope?-2.74:slide?.37:jump&&!wall?-.82-f*.57:f*step*.87,0,f*(p.rope?.24:jump&&!wall?.89:wall?.44:.124))
    el.rotation.x=slide?.23:run?-.84:-.09
    l.rotation.x=slide?.89:p.vault?-.98+.39*f:jump&&!wall?f*.68-.42:-f*step*.84-(run?.24:0)
    kn.rotation.x=slide?.05:p.vault?1.25:jump&&!wall?1.08:run?.21+.87*Math.max(0,Math.sin(v+f*1.54)):.036
   }
   if(mark){mark.position.y=2.65+.134*Math.sin(t*3+id);mark.rotation.y=.23*Math.sin(t*4+id);a.ArmR.rotation.z=2.11+.45*Math.sin(t*5+id);a.ElbowR.rotation.x=-.37}
   if(power){
    for(const l of glow){l.visible=!p.cd;l.scale.setScalar(.76+.101*Math.sin(t*5.1))}
    battery.scale.setScalar(p.cd?.62:.88)
   }
   oval.scale.set((quality?.5:.68)+y*.05,(quality?.39:.47)+y*.06,1);oval.position.x=quality?.085:.21
   const r=roof(Math.floor(p.z/34))
   oval.visible=role==='star'||!current||supported(current,r,p.x,p.z)
   if(foot)foot.visible=oval.visible
  }
  return {spot,rig,pose,id,kit}
 }
 let current=null,hero=null,team=[],blocks=new Map(),particles=[],dust=0
 const stars=[0,7,2,1].map(n=>character(intro,n,'star'))
 const deck0=put(intro,'terrace-0',0,4);put(intro,'fracture-0',5.175,9)
 for(let j=0;j<16;j++){
  const x=((j%8)-3.5)*8.34,z=19+Math.floor(j/8)*14+j%3,h=(j*7)%14-5
  put(intro,'spire-'+((j*9+7)%50),x,z,h,.875)
  put(intro,['palm','tower','wind','crane','sails'][j%5],x,z,h+1)
 }
 put(intro,'palm',5.78,4,0,1.55)
 put(intro,'flag',-.78,3,0,1.11)
 put(intro,'sign',-3,5.9,0,1.36)
 for(let j=0;j<2;j++)put(intro,'arrow',1.41+j*2.6,-1.81,.062,.8)
 function streets(i,k){
  const g=new T.Group();play.add(g)
  const r=roof(i),b=r.base,Y=r.y,f=i%10,skin=(k+i)%5
  function place(id,x,z,y=deck(r,b+z),s=1,a=0){return put(g,id,x,b+z,y,s,a)}
  const slab=place('terrace-'+f,0,9,Y)
  slab.scale.x=r.side;slab.children[0].castShadow=false
  const moving=place('fracture-'+skin,5.175*r.side,14,Y)
  if(!r.weak){moving.visible=false;const fill=mesh(g,cube,paint(0xbecfd1),5.175*r.side,Y-.16,-b-14);fill.scale.set(3.65,.32,8)}
  const ramp=place('ramp-'+f,0,21.5,Y+r.rise*.5)
  ramp.rotation.x=Math.atan2(r.rise,7);ramp.scale.z=Math.hypot(7,r.rise)/7
  place('landing-'+f,0,27,Y+r.rise)
  const fill=mesh(g,cube,paint([0x385175,0x35606f,0x774957,0x594b75,0x28385d][skin]),0,Y-17.5,-b-8.92)
  fill.scale.set(13.85,34.1,17.85)
  if(r.weak){fill.scale.set(10.27,34.1,17.85);fill.position.x=-1.82*r.side;const lip=mesh(g,cube,fill.material,5.14*r.side,Y-17.5,-b-5);lip.scale.set(3.58,34.1,9.93)}
  for(const sign of [-1,1]){
   const trim=mesh(g,cube,paint(0x72a9bd),sign*3.24,Y-1.23,-b-.03);trim.scale.set(5.87,.52,.16)
   const skirt=mesh(g,cube,fill.material,sign*3.73,Y+r.rise-17.5,-b-27);skirt.scale.set(6.47,34.26,3.96)
  }
  // Vertical risers stay below the low end of each metre of sloped deck.
  for(let u=0;u<7;u++){
   const top=Y+Math.min(r.rise*u/7,r.rise*(u+1)/7)
   const apron=mesh(g,cube,fill.material,0,top-17.306,-b-18.5-u)
   apron.scale.set(13.86,34.02,1.003)
  }
  const center=mesh(g,cube,fill.material,0,Y+r.rise-17.51,-b-27);center.scale.set(1.22,34.26,3.89)
  
  for(const d of [-1,1]){
   const wall=place('wall-'+skin,6.69*d,12,Y)
   wall.scale.x=d;wall.children[0].castShadow=false
   place('flag',6.58*d,28.2,undefined,.72,d===1?Math.PI:0)
   const marker=place('arrow',5.22*d,3.42,Y+.04,.78,d<0?.52:-.52)
   marker.children[0].castShadow=false
  }
  const rail=place(r.main+'-'+skin,0,14,Y)
  const railShadow=disc(g,0,b+14,Y+.026,3.32,.5)
  const bar=!r.gate?place('sweeper-'+skin,0,22):null
  let gate=null,shuttleMesh=null
  if(r.gate||r.bonus){
   gate=place('gate-'+skin,bankX(r),25.27)
   if(!r.gate)gate.scale.x=.39
  }
  if(r.exit==='bridge')place('bridge-'+(Math.floor(i/3)%10),0,31.5,Y+r.rise)
  if(r.exit==='moving')shuttleMesh=place('shuttle-'+skin,0,31.5,Y+r.rise)
  if(r.exit==='pad')place('pad-'+skin,0,26.81,Y+r.rise)
  if(r.exit==='gap')for(const d of [-1,1])place('arrow',1.61*d,26.36,Y+r.rise+.04,.87)
  const recruits=r.people.map(p=>[p,character(g,p.skin,'recruit')])
  for(let col=0;col<2;col++)for(const side of [-1,1])for(let q=0;q<3;q++){
   const v=i*18+col*6+(side>0?3:0)+q
   const x=side*(14.56+col*11.39+v%4*.51),z=q*11.2+3+v%3
   const y=Y+(col===0?-3-(v*13)%6:col===1?(v*11)%15-5:(v*13)%23-2)
   const obj=place('spire-'+((v*17)%50),x,z,y,1.092)
   obj.children[0].castShadow=false
   if(col<=1){
    const kind=bits[(v*9)%35],th=(v*17)%50,cap=[1,4,8].includes(Math.floor(th/5))?3.246:[2,3,7,9].includes(Math.floor(th/5))?2.33:.304
    const prop=place(kind,x,z,y+cap,1.08)
    if([3,7].includes(Math.floor(th/5))){prop.position.x+=2.32;prop.position.z-=1.53;prop.position.y=y+.31;prop.scale.setScalar(.63)}
    prop.children[0].castShadow=false
   }
  }
  blocks.set(i,{g,r,moving,rail,railShadow,bar,gate,shuttleMesh,recruits})
 }

 const fx=mesh(play,new T.RingGeometry(.91,1,64),new T.MeshBasicMaterial({color:0xff692b,transparent:true,side:T.DoubleSide,depthWrite:false}))
 const tether=mesh(play,cube,paint(0xffd43b)),hook=put(play,'rings',0,0,0,.37)
 fx.rotation.x=-Math.PI/2
 const trail=Array.from({length:11},()=>mesh(play,cube,new T.MeshBasicMaterial({color:0x41eff8,transparent:true,depthWrite:false})))
 let zoom=0,sway=0,lastTime=0,camX=0,lift=0,restartValue=0
 function sparks(ev,t,count,range){
  for(let j=0;j<count;j++){
   const a=j*2.41,c=ev.k==='crash'?0xff6948:ev.k==='bank'?[0xb8ff36,0xffdf52,0xf9fff7][j%3]:ev.k==='land'?0xf1edcf:0x55ffff
   const o=mesh(play,cube,paint(c)),low=ev.k==='land'
   particles.push({o,t,x:ev.x,y:ev.y+(low?.07:.72),z:ev.z,dx:Math.cos(a)*range,dz:Math.sin(a)*range,dy:low?.83:3+j%5})
  }
 }
 function render(s,t,events=[],entry=1){
  const title=!s;current=s;intro.visible=title;play.visible=!title
  const stage=title?0:zone(s),color=themes[stage]
  if(stage!==phase){
   sky.set(color[0]);scene.fog.color.copy(sky);sun.color.set(color[1]);hemi.groundColor.set(color[2])
   hemi.color.set(stage===4?0xe1dafa:0xfffafa);hemi.intensity=stage===4?1.68:1.965
   lite.uniforms.dusk.value.set(...[[1,1,1],[.94,1.02,.96],[1.06,.856,.74],[.952,.851,1.04],[.81,.75,1.03]][stage]);phase=stage
  }
  const mobile=cam.aspect<.95
  const time=reduce?0:t
  if(title){
   stars.forEach((o,i)=>{
    const x=[1.55,3.23,-.52,1.82,4.34][i],z=[0,1.65,1.82,3.94,4.66][i]
    o.pose({x,z,y:ground(z)+(i===0?.538+.08*Math.sin(time*1.8):0),h:i===0?.6:0,angle:[-.26,-.411,.27,.18,-.21][i],step:2.64+.153*Math.sin(time*2)+i*.99},time)
   })
   cam.fov=50;cam.updateProjectionMatrix()
   cam.position.set((mobile?3.22:3.54)+.186*Math.sin(time*.57),(mobile?3.34:2.68)+.081*Math.sin(time*.86),mobile?7.37:5.22)
   cam.lookAt(mobile?1.92:-.54,mobile?.218:1.401,-.659)
   sun.position.set(-11,23,13);sun.target.position.set(0,0,0)
  }else{
   if(!hero||hero.kit!==s.kit){
    if(hero)play.remove(hero.spot)
    hero=character(play,0,'hero',s.kit)
   }
   const index=Math.max(0,Math.floor(s.z/34)),dt=Math.max(0,t-lastTime)
   if(t<.21||t<lastTime){camX=s.x*.37;zoom=sway=0;lift=ground(s.z);restartValue=0}
   lastTime=t
   for(let i=Math.max(0,index-1);i<=index+2;i++)if(!blocks.has(i))streets(i,stage)
   for(const [i,q] of blocks){
    q.g.visible=q.r.base+34>s.z-13&&q.r.base<s.z+56
    if(i<index-1||i>index+2){play.remove(q.g);blocks.delete(i);continue}
    const {r,moving,rail,railShadow,bar,gate,shuttleMesh,recruits}=q
    moving.position.y=r.y-sink(s,i)
    const age=s.cleared.has(i)?s.time-s.cleared.get(i):0
    rail.visible=age<.7&&s.z-r.base<16
    railShadow.visible=rail.visible&&!quality&&age===0;rail.position.x=r.side*age*21;rail.rotation.z=age*5
    if(bar){
     bar.visible=stage>=1&&age<.64
     bar.position.x=sweeper(s,r)+age*17*r.side
     bar.rotation.z=-age*8
    }
    if(gate)gate.visible=s.z-r.base<26.2
    if(shuttleMesh)shuttleMesh.position.x=shuttle(s,r)
    for(const [a,o] of recruits){
     o.spot.visible=!s.taken.has(a.key)&&a.z<s.z+21&&a.z>s.z-11&&!(a.x*r.side>3.35&&a.z-r.base>=10&&sink(s,i)>.62)
     if(o.spot.visible)o.pose(a,time,false)
    }
   }
   hero.pose(s,time,!!(Math.abs(s.vz)+Math.abs(s.vx)>.27||s.wall))
   if(s.restart){hero.rig.rotation.z=(59-s.restart)*.024;hero.rig.position.y-=s.fail==='Missed the roof'?(59-s.restart)**2*.005:0}
   for(const o of team)o.spot.visible=false
   const line=followers(s)
   line.forEach((p,j)=>{
    if(j>35)return
    if(team[j]?.id!==p.skin){
     if(team[j])play.remove(team[j].spot)
     team[j]=character(play,p.skin,'crew')
    }
    team[j].spot.visible=true;team[j].pose(p,time,Math.abs(s.vx)+Math.abs(s.vz)>.2)
   })
   if(!reduce&&particlesOn)for(const e of events){
    if(['join','bank','crash','land','wall','kick','ability0','ability1'].includes(e.k))sparks(e,t,e.k==='bank'?44:e.k==='land'?6:12,e.k==='bank'?6.4:2.43)
   }
   for(let i=particles.length-1;i>=0;i--){
    const p=particles[i],a=t-p.t
    if(!particlesOn||reduce||a<0||a>.79){play.remove(p.o);particles.splice(i,1);continue}
    p.o.position.set(p.x+p.dx*a,p.y+p.dy*a-a*a*8.3,-p.z+p.dz*a)
    p.o.rotation.set(a*9,a*5,0);p.o.scale.set(.087,.223*(1-a),.076)
   }
   fx.visible=s.pulse>0
   if(fx.visible){
    fx.material.opacity=s.pulse/33;fx.scale.setScalar(13*(1-s.pulse/34))
    fx.position.set(s.x,s.y+.451,-s.z)
   }
   hook.visible=tether.visible=!!s.rope
   if(s.rope){
    const p=new T.Vector3(s.x,s.y+1.72,-s.z),a=new T.Vector3(s.rope.x,s.rope.y,-s.rope.z)
    hook.position.copy(a);tether.position.lerpVectors(p,a,.5);tether.scale.set(.065,.065,p.distanceTo(a));tether.lookAt(a)
   }
   trail.forEach((o,j)=>{
    const a=s.history[j*2]
    o.visible=particlesOn&&!reduce&&!!a&&!s.restart&&!!(s.kick||s.wall||s.dash||s.slow||s.charge)
    if(o.visible){o.position.set(a.x,a.y+.19,-a.z);o.scale.set(.211-.015*j,.096,.36);o.rotation.y=a.angle;o.material.opacity=.78-j*.062;o.material.color.set(skills[s.kit][4])}
   })
   const f=1-Math.exp(-dt*5.52),fast=Math.min(1,Math.hypot(s.vx,s.vz)/11)
   zoom+=((reduce?.38:Math.min(1,line.length/9))-zoom)*f
   sway+=((reduce?0:s.wall*.069+s.vx*.0024)-sway)*f
   camX+=(s.x*(mobile?.365:.551)-camX)*f
   lift+=(ground(s.z)+Math.min(1,s.h*.27)-lift)*f
   const d=((mobile?Math.min(2.25,1.05/cam.aspect):1)+zoom*(mobile?.1:.388))*chase
   cam.fov=reduce?54:50+fast*4.4+(s.dash?3.12:0);cam.updateProjectionMatrix()
   cam.position.set(camX,lift+8.37*d,10.62*d-s.z)
   cam.lookAt(camX*.87,lift,-s.z-(mobile?2.42:3.52)+zoom*(mobile?3.23:5.09))
   if(entry<1){
    // A real camera arc around the runner, then the same chase camera used by gameplay.
    const v=entry*entry*(3-2*entry),arc=(1-v)*.92
    const flight=Math.max(0,1-(entry/.52)**2),settle=Math.max(0,1-Math.abs(entry-.58)/.085)
    const radius=5.7*(1-v)+10.62*d*v
    cam.position.set(Math.sin(arc)*radius,3.84+(8.37*d-3.84)*v+flight*3.98,Math.cos(arc)*radius-s.z)
    cam.lookAt(0,(1-v)*1.28+flight*3.78,-s.z-v*(mobile?2.42:3.52))
    hero.pose({...s,h:flight*5.1,y:flight*5.1,land:settle*12,step:2.02+entry*3},entry,false)
    hero.rig.scale.y=1-.15*settle
    hero.rig.rotation.x+=.28*settle
    hero.rig.rotation.y-=(1-v)*2.38
    hero.rig.position.y+=.1*settle
   }else hero.rig.scale.y=1
   cam.rotateZ(sway)
   sun.position.set(-16,26,13-s.z);sun.target.position.set(0,0,-s.z-4)
  }
  scene.fog.density=title?.025:(stage===4?.022:.0188)*Math.min(1,cam.aspect+.31)
  renderer.render(scene,cam)
 }
 return {render,prefs,resize,renderer}
}


