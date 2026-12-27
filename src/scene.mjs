import {fallingCrew} from './ragdolls.mjs'
import {chaseCamera} from './camera.mjs'
import {offset,liftHeight,ledge} from './routes.mjs'
import {makeInterference} from './interference.mjs'
import {viewCuts} from './visibility.mjs'
import {makeCity} from './metropolis.mjs'
import {scheme} from './express.mjs'
import {streetBatches} from './street-batches.mjs'
import {createBanks} from './toon.mjs'
import {makeEffects} from './effects.mjs'
import {danger} from './hazards.mjs'
import * as T from 'three'
import {qualityPlan} from './quality.mjs'
import {makeSurfaces} from './surfaces.mjs'
import {makeBatches} from './batches.mjs'
import {makeBoard} from './district.mjs'
import {finishKit} from './finish.mjs'
import {templates} from './mesh.mjs'
import {skills,engineskin,followers,courseRoof,roof,deck,ground,zone,sweeper,shuttle,sink,supported,bankX} from './rules.mjs'
const bits='hut vent solar tower water wind crane sign pipe palm umbrella planter tank dish shop horn kite cargo duct lounge marker arrow flag mast halo rings pylon ad helipad sails hoist depot rotor door satellite'.split(' ')
const themes=[
 [0x96ddff,0xfff7df,0x6094bd,0x0b6991],
 [0x8ae7dd,0xfff2d0,0x5aaeb4,0x087461],
 [0xffbb88,0xffc18e,0x84789f,0xb66b43],
 [0xcc96fb,0xffabb6,0x72689c,0x513998],
 [0x463b86,0xffa7bd,0x32305d,0x181634]
]
export function makeScene(canvas,pack){
 const finish=finishKit(),models=templates(finish),scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.12,130)
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
 const interfere=makeInterference(renderer)
 scene.matrixWorldAutoUpdate=false
 const cuts=viewCuts(models,pack)
 const board=makeBoard(renderer,models,finish)
 renderer.shadowMap.type=T.PCFShadowMap
 const sun=new T.DirectionalLight(0xffeedc,2.22),hemi=new T.HemisphereLight(0xe4f4ff,0xe5b9b3,1.87)
 scene.add(sun,sun.target,hemi)
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-16,right:16,top:24,bottom:-19,near:.1,far:80})
 sun.shadow.normalBias=.036;sun.shadow.bias=-.00016
 scene.fog=new T.FogExp2(0xa4dbf5,.024)
 const sky=scene.background=new T.Color(themes[0][0])
 renderer.setOpaqueSort((a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||a.z-b.z||a.id-b.id)
 let plan=qualityPlan(),tier=1,quality=true,reduce=false,phase=-1,chase=1,particlesOn=true,drawCount=0
 let inkHit=0,strong=false,uiClock=0
 function syncInk(s,t,events,entry){
  inkHit=reduce||!s||t<uiClock?0:inkHit*Math.exp(-Math.max(0,t-uiClock)*9)
  uiClock=t
  if(!reduce&&s){
   for(const e of events){
    const strength=e.k==='land'?(.2+.72*e.impact):({crash:1,ability4:1,ability0:.68,kick:.69,spring:.48,join:.16,bank:.58,vault:.23}[e.k]||e.impact||0)
    inkHit=Math.max(inkHit,strength*Math.exp(-Math.max(0,s.active/60-e.at)*9))
   }
   if(entry<1)inkHit=Math.max(0,1-Math.abs(entry-.535)*8)
  }
  finish.set(canvas.clientWidth,canvas.clientHeight,inkHit,strong)
  canvas.dataset.impact=inkHit.toFixed(3)
 }
 const play=new T.Group();scene.add(play)
 const atlas=new Map(),colors=new Map(),dots=new T.CircleGeometry(1,16),ring=new T.RingGeometry(.69,.756,28),cube=new T.BoxGeometry(1,1,1)
 const shade=new T.MeshBasicMaterial({color:0x152341,transparent:true,opacity:.27,depthWrite:false})
 const white=new T.MeshBasicMaterial({color:0xffffff})
 function paint(c){
  if(!colors.has(c))colors.set(c,finish.material('enamel',c))
  return colors.get(c)
 }
 function resize(){
  board.reset()
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight)
  cam.aspect=w/h;cam.updateProjectionMatrix()
  tier=plan.level
  const native=Math.min(devicePixelRatio,quality||tier===2?1.5:1)
  const ratio=native*plan.scale
  if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)){
   renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)
  }
  canvas.dataset.tier=tier;canvas.dataset.target=plan.target
  canvas.dataset.scale=Math.round(plan.scale*100)
  plan.reset()
 }
 function prefs(q,r,settings={}){
  plan=qualityPlan(settings.detail,settings.scale);chase=(settings.distance??100)/100;particlesOn=settings.particles!==false
  reduce=r;quality=q;renderer.shadowMap.enabled=q;resize()
  strong=!!settings.contrast
 }
 window.addEventListener('resize',resize);resize()
 const remember=id=>{if(!atlas.has(id)){atlas.set(id,true);canvas.dataset.drawn=Array.from(atlas.keys()).join(',')}}
 const surfaces=makeSurfaces(finish,sun,hemi,scene)
 const batch=makeBatches(scene,finish,remember)
 const city=makeCity(scene)
 const streetsGPU=streetBatches(scene,renderer,models,finish,surfaces,batch.frustum,remember,cuts)
 canvas.dataset.multidraw=String(streetsGPU.multi)
 function pace(now,dt,force){
  if(plan.sample(dt))resize()
  return plan.draw(now,force||dt===0)
 }
 // Bound the stock of roof props and supports. Hero rigs, menus and their
 // event handlers are never borrowed from this pool.
 const stock=new Map(),supports=[]
 function recycle(q){
  for(const [,o] of q.recruits)stash(o,'recruit')
  for(const o of q.g.children){
   if(o.isGroup&&models[o.name]){
    let shelf=stock.get(o.name)
    if(!shelf)stock.set(o.name,shelf=[])
    if(shelf.length<4)shelf.push(o)
   }
  }
  for(const o of q.g.userData.supports)if(supports.length<224)supports.push(o)
  q.g.clear();play.remove(q.g)
 }
 function put(g,id,x=0,z=0,y=0,scale=1,angle=0){
  let o=g.userData.supports&&stock.get(id)?.pop()
  if(!o){
   o=models[id].clone();o.name=id;o.children[0].onBeforeRender=()=>remember(id)
  }else{
   o.visible=true
   for(const part of o.children){
    part.rotation.set(0,0,0);part.castShadow=true
    part.material=part.userData.sourceSurface||part.material
    part.userData.fullDetail=false
    part.children[0].visible=true
   }
  }
  o.position.set(x,y,-z);o.scale.setScalar(scale);o.rotation.set(0,angle,0);g.add(o);return o
 }
 function mesh(g,geo,mat,x=0,y=0,z=0){
  const instanced=geo===cube&&mat.isMeshStandardMaterial&&g!==play
  const o=instanced?(supports.pop()||new T.Object3D()):new T.Mesh(geo,mat)
  if(instanced){o.visible=true;o.rotation.set(0,0,0);o.scale.setScalar(1);o.material=mat;g.userData.supports.push(o)}
  o.position.set(x,y,z);g.add(o);return o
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
  if(role!=='hero')spot.userData.actor={rig,pivots:a}
  const oval=disc(spot,.085,0,.052,.52,.41),foot=(role==='crew'||role==='star')?null:disc(spot,0,0,.092,.94,.94,paint(role==='hero'?0xccff46:0xffca29),ring)
  const mark=role==='recruit'?put(spot,'marker',0,0,2.63,.56):null
  let power=null,glow=[],battery=null
  if(role==='hero'){
   const c=skills[kit][4]
   power=put(a.ElbowR,'glove-'+kit,0,-.206,-.122,1.18)
   battery=put(a.body,'battery-'+kit,0,-.46,1.061,.88)
   put(a.body,'gear-'+id,0,-.31,1.12,.91)
   for(const d of ['L','R']){
    const orb=lamp(a.KneeL,c);a['Knee'+d].add(orb);orb.position.set(0,-.261,.199);glow.push(orb)
   }
   const lampR=lamp(power,c);lampR.position.set(0,-.07,.02);glow.push(lampR)
  }
  if(role==='hero')rig.traverse(o=>{if(o.isMesh)o.userData.fullDetail=true})
  function pose(p,t,moving=true){
   rig.visible=true;if(mark)mark.visible=true
   const wall=p.wall||0,slide=p.duck>0,jump=p.h>.085&&!(p.vault>0),run=moving||jump
   const angle=p.angle??0,v=p.step||0,step=run?Math.sin(v):.064*Math.sin(3*t+id)
   const lean=p.stumble?(current?.presentation?.poses.stagger??.79):p.stun?.55:slide?-1.105:p.dash?.7:jump?.155:run?.205:.018
   rig.rotation.order='YXZ';rig.rotation.set(lean,angle+(p.flip&&!reduce?Math.PI*2*(1-p.flip/29):0),-wall*.72+(p.kick?.148:0),'YXZ')
   const branch=current?.endless?courseRoof(current,Math.floor(p.z/34)):null
   const above=branch&&p.z-branch.base>=10&&p.z-branch.base<=18?ledge(current,branch,p.x,p.z):0
   spot.position.set(p.x+(spot.parent===play?offset(current,p.z):0),ground(p.z)+above+.035,-p.z)
   const slope=roof(Math.floor(p.z/34));oval.rotation.x=-Math.PI/2+((p.z-slope.base>=18&&p.z-slope.base<=25)?Math.atan2(slope.rise,7):0);if(foot)foot.rotation.x=oval.rotation.x
   const y=p.y===undefined?0:p.y-ground(p.z)-above
   rig.position.set((slide?-.41*Math.sin(angle):0)+wall*.33,y+(slide?.16:run&&!jump?.093*Math.abs(step):.018*Math.sin(3*t+id))-(p.land||0)*.006,slide?-.41*Math.cos(angle):0)
   a.Head.rotation.x=-lean*.61;a.Head.rotation.z=wall*.23;a.Head.rotation.y=mark?.22*Math.sin(t+id):0
   for(const d of ['L','R']){
    const f=d==='L'?-1:1,l=a['Leg'+d],el=a['Elbow'+d],ar=a['Arm'+d],kn=a['Knee'+d]
    ar.rotation.set(p.rope?-2.74:slide?.37:jump&&!wall?-.82-f*.57:f*step*.87,0,f*(p.rope?.24:jump&&!wall?.89:wall?.44:.124))
    if(p.evade==='grab'||p.grab){ar.rotation.x=-(current?.presentation?.poses.hang??2.91);ar.rotation.z=f*.22}
    if(p.evade==='jump')ar.rotation.x=-(current?.presentation?.poses.reach??2.38)
    if(p.evade==='dodge'){ar.rotation.z=f*1.37;rig.rotation.z=.32}
    if(p.rejoining){ar.rotation.z=f*(1.58+.83*p.rejoining);ar.rotation.x=-.52}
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
   const r=current?courseRoof(current,Math.floor(p.z/34)):slope
   oval.visible=role==='star'||!current||supported(current,r,p.x,p.z)
   if(foot)foot.visible=oval.visible
  }
  return {spot,rig,pose,id,kit,mark,oval,foot}
 }
 const cache=new Map()
 function stash(o,role){
  if(!o)return
  o.spot.removeFromParent()
  const key=role+o.id
  if(!cache.has(key))cache.set(key,[])
  if(cache.get(key).length<6)cache.get(key).push(o)
 }
 function borrow(parent,skin,role){
  const available=cache.get(role+skin)?.pop()
  if(!available)return character(parent,skin,role)
  parent.add(available.spot);available.spot.visible=true;return available
 }
 let current=null,hero=null,team=[],blocks=new Map()
 const falling=fallingCrew(play,borrow,stash)
 const effects=makeEffects(scene),clouds=createBanks(scene),lost=new Map()
 const signals=[0xff3c46,0xffbf22,0x54ffda].map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide}))
 function riskView(q,d,s){
  if(q.beam)q.beam.visible=d.kind==='crane'&&d.z>s.z+2.8
  if(q.hazard?.name!==d.id){
   q.hazard?.removeFromParent()
   q.hazard=put(q.g,d.id)
  }
  const o=q.hazard,k=d.kind,slope=d.z-q.r.base>18?Math.atan2(q.r.rise,7):0
  o.visible=d.age<0&&d.z>s.z-(['crane','fan','debris','drone','glass','rotor'].includes(k)?1.22:7)&&d.z<s.z+40
  q.target.visible=q.ray.visible=false
  if(!o.visible)return
  o.position.set(d.x,d.y+.042,-d.z)
  if(k==='rotor'||k==='fan')o.children[1].rotation.z=d.angle*(k==='fan'?5:1)
  if(k==='steam'||k==='slick'||k==='electric')o.rotation.x=slope
  if(k==='crane'){
   if(!q.beam){
    q.beam=mesh(q.g,cube,paint(0xd48a24),0,0,-d.z);q.beam.scale.set(14,.33,.28)
   }
   q.beam.visible=d.z>s.z+2.8;q.beam.position.y=d.y+5.47
   o.rotation.z=-Math.sin(d.angle)*.11
  }
  if(k==='drone')o.rotation.y=Math.sin(d.angle)*.4
  const hot=d.hot
  q.target.visible=true;q.target.material=signals[hot?0:d.warn?1:2]
  const pulse=d.warn?.9+.13*Math.sin(s.time*16):1
  q.target.position.set(d.x,d.base+.112,-d.z)
  q.target.rotation.x=-Math.PI*.5+slope
  q.target.scale.set(d.width*1.58*pulse,Math.max(.94,d.depth)*1.68*pulse,1)
  if((k==='drone'||k==='steam'||k==='debris'||k==='electric')&&(hot||d.warn)){
   const h=k==='drone'?d.y-d.base:k==='debris'?d.y-d.base:k==='steam'?1.8:.45
   q.ray.visible=h>.02;q.ray.material=q.target.material
   q.ray.position.set(d.x,d.base+h*.5,-d.z);q.ray.scale.set(hot?.14:.035,h,hot?.14:.035)
  }
 }
 function streets(i,k){
  const g=new T.Group();play.add(g);g.userData.supports=[];g.userData.facades=[]
  const r=courseRoof(current,i),b=r.base,Y=r.y,f=i%10,skin=(k+i)%5
  if(r.path){
   g.matrixAutoUpdate=false
   g.matrix.set(1,0,-r.bend,r.origin,0,1,0,0,0,0,1,0,0,0,0,1)
   g.matrixWorldNeedsUpdate=true
  }
  function place(id,x,z,y=deck(r,b+z),s=1,a=0){return put(g,id,x,b+z,y,s,a)}
  const slab=place('terrace-'+f,0,9,Y)
  slab.scale.x=r.side;slab.children[0].castShadow=false
  // Sunken glass and stepped lintels make the exposed storeys legible in portrait.
  for(let row=0;row<4;row++){
   const h=Y-3.06-row*3.06
   const lip=mesh(g,cube,paint(0x1d324f),0,h+.99,.088-b)
   lip.scale.set(13.82,.34,.38)
   for(let j=-3;j<=3;j++){
    const pane=mesh(g,cube,paint((Math.abs(i*3+j+row*7)%6===1)?0xffbd60:[0x215780,0x387891,0x164461][(row+j+3)%3]),j*1.88,h,.026-b)
    pane.scale.set(1.51,1.72,.12)
   }
  }
  const moving=place(r.path?.id||'fracture-'+skin,5.175*r.side,14,Y)
  if(r.path){
   const d=r.path
   moving.position.x=(d.edge+d.width/2)*r.side
   moving.scale.x=1
   const sign=place('arrow',5.22*r.side,7,Y+.062,.84)
   sign.rotation.x=0
   for(const h of [.18,.48,.78]){const bar=mesh(g,cube,paint(0x25fbd0),5.17*r.side,Y+h,-b-9.92);bar.scale.set(1.55,.095,.065)}
  }else if(!r.weak){moving.visible=false;const fill=mesh(g,cube,paint(0xbecfd1),5.175*r.side,Y-.16,-b-14);fill.scale.set(3.65,.32,8)}
  const ramp=place('ramp-'+f,0,21.5,Y+r.rise*.5)
  ramp.rotation.x=Math.atan2(r.rise,7);ramp.scale.z=Math.hypot(7,r.rise)/7
  place('landing-'+f,0,27,Y+r.rise)
  const fill=mesh(g,cube,paint([0x385175,0x35606f,0x774957,0x594b75,0x28385d][skin]),0,Y-17.5,-b-8.92)
  fill.scale.set(13.85,34.1,17.85)
  if(r.weak||r.path){fill.scale.set(10.27,34.1,17.85);fill.position.x=-1.82*r.side;const lip=mesh(g,cube,fill.material,5.14*r.side,Y-17.5,-b-5);lip.scale.set(3.58,34.1,9.93)}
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
   wall.visible=!r.train;wall.scale.x=d;wall.children[0].castShadow=false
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
  let traffic
  if(r.path){
   const prop=place('facades-'+(i%40),-r.side*13.9,18,Y+1.21,1.43)
   g.userData.facades.push(prop)
   const rig=place('rigging-'+(r.sling?i%5:i%25),r.side*8.7,15,Y-.21,1.22,r.side===1?0:Math.PI)
   g.userData.facades.push(rig)
   traffic=place('fleet-'+(i%25),-r.side*9.1,0,Y-2.23,.84,i%2?Math.PI:0)
   g.userData.facades.push(traffic)
   const track=mesh(g,cube,paint(0x274675),-r.side*9.1,Y-2.42,-b-17)
   track.scale.set(3.4,.36,34)
  }
  const recruits=r.people.map(p=>[p,borrow(g,p.skin,'recruit')])
  for(let col=0;col<2;col++)for(const side of [-1,1])for(let q=0;q<3;q++){
   const v=i*18+col*6+(side>0?3:0)+q
   const x=side*(14.56+col*11.39+v%4*.51),z=q*11.2+3+v%3
   const y=Y+(col===0?-3-(v*13)%6:col===1?(v*11)%15-5:(v*13)%23-2)
   const obj=place('spire-'+((v*17)%50),x,z,y,1.092)
   obj.children[0].castShadow=false;g.userData.facades.push(obj)
   if(col<=1){
    const kind=bits[(v*9)%35],th=(v*17)%50,cap=[1,4,8].includes(Math.floor(th/5))?3.246:[2,3,7,9].includes(Math.floor(th/5))?2.33:.304
    const prop=place(kind,x,z,y+cap,1.08)
    if([3,7].includes(Math.floor(th/5))){prop.position.x+=2.32;prop.position.z-=1.53;prop.position.y=y+.31;prop.scale.setScalar(.63)}
    if(col===0&&q===1){
     const mark=place('sd-'+["pagoda","orchard","transmitter","observatory","harbour","turbine","tram","garden","refinery","arcade"][(i+(side>0?5:0))%10]+'-'+k,x-side*2.29,z+1.99,y+.31,1.05)
     mark.children[0].castShadow=false;g.userData.facades.push(mark)
    }
    prop.children[0].castShadow=false;g.userData.facades.push(prop)
   }
  }
  const target=disc(g,0,0,0,1,1,signals[0],ring),ray=mesh(g,cube,signals[0])
  blocks.set(i,{g,r,traffic,risk:{},target,ray,moving,rail,railShadow,bar,gate,shuttleMesh,recruits})
 }

 const fx=mesh(play,new T.RingGeometry(.91,1,64),new T.MeshBasicMaterial({color:0xff692b,transparent:true,side:T.DoubleSide,depthWrite:false}))
 const tether=mesh(play,cube,paint(0xffd43b)),hook=put(play,'rings',0,0,0,.37)
 fx.rotation.x=-Math.PI/2
 const line=[],risks=[],start=new T.Vector3(),anchor=new T.Vector3()
 let zoom=0,sway=0,lastTime=0,camX=0,lift=0,restartValue=0
 function render(s,t,events=[],entry=1){
  if(!s){falling(null,0,true,0);if(canvas.dataset.crt==='on')canvas.dataset.crt='off';board.draw();return}
  board.reset()
  syncInk(s,t,events,entry)
  if(current!==s){
   for(const q of blocks.values())recycle(q)
   blocks.clear()
   for(const o of lost.values())stash(o,'recruit')
   lost.clear()
  }
  current=s
  const stage=zone(s),light=scheme(s),color=themes[light]
  if(light!==phase){
   sky.set(color[0]);scene.fog.color.copy(sky);sun.color.set(color[1]);hemi.groundColor.set(color[2])
   hemi.color.set(light===4?0xe1dafa:0xfffafa);hemi.intensity=light===4?1.68:1.965
   phase=light
  }
  const mobile=cam.aspect<.95
  const time=reduce?0:t
  {
   if(!hero||hero.kit!==s.kit||hero.id!==s.look){
    if(hero)play.remove(hero.spot)
    hero=character(play,s.look,'hero',s.kit)
   }
   const index=Math.max(0,Math.floor(s.z/34)),dt=Math.max(0,t-lastTime)
   if(t<.21||t<lastTime){camX=s.x*.37;zoom=sway=0;lift=ground(s.z);restartValue=0}
   lastTime=t
   for(let i=Math.max(0,index-1);i<=index+2;i++)if(!blocks.has(i))streets(i,stage)
   risks.length=0
   for(const [i,q] of blocks)if(i<index-1||i>index+2){recycle(q);blocks.delete(i)}
   for(const [i,q] of blocks){
    q.g.visible=q.r.base+34>s.z-13&&q.r.base<s.z+(tier===0?45:56)
    const {r,moving,rail,railShadow,bar,gate,shuttleMesh,recruits}=q
    q.g.position.y=r.tower?-Math.min(40,Math.max(0,s.wave-r.base-29)**2*.44):0
    if(q.traffic)q.traffic.position.z=-r.base-((reduce?12:s.time*(i%2?8:-8))+i*11+340000)%34
    const d=danger(s,r,q.risk);riskView(q,d,s);risks.push(d)
    moving.position.y=r.y-sink(s,i)+(r.path?liftHeight(s,r):0)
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
   for(const [key,o] of lost)if(!s.stranded.has(key)||Math.abs(s.stranded.get(key).z-s.z)>26||s.stranded.get(key).skin!==o.id){
    stash(o,'recruit');lost.delete(key)
   }
   for(const [key,p] of s.stranded)if(Math.abs(p.z-s.z)<=26){
    if(!lost.has(key))lost.set(key,borrow(play,p.skin,'recruit'))
    const o=lost.get(key);o.pose(p,time,false);o.rig.rotation.z=.09*Math.sin(time*5)
   }
   hero.pose(s,time,!!(Math.abs(s.vz)+Math.abs(s.vx)>.27||s.wall))
   if(s.restart&&!reduce){
    const age=(59-s.restart)/60,fall=s.fail==='Missed the roof'
    hero.rig.rotation.z=age*(fall?3.9:1.47)
    hero.rig.rotation.x+=fall?-age*3.13:-Math.min(1.3,age*4)
    hero.rig.position.y-=fall?age*age*10:0
    for(const part of hero.rig.children)if(part.name.startsWith('Arm'))part.rotation.z=(part.name==='ArmL'?-1:1)*(1.3+Math.sin(age*13)*.51)
   }
   for(const o of team)o.spot.visible=false
   followers(s,true,line)
   line.forEach((p,j)=>{
    if(j>35)return
    if(team[j]?.id!==p.skin){
     stash(team[j],'crew')
     team[j]=borrow(play,p.skin,'crew')
    }
    team[j].spot.visible=true;team[j].pose(p,time,Math.abs(s.vx)+Math.abs(s.vz)>.2)
   })
   canvas.dataset.falling=falling(s,time,reduce,tier)
   clouds(s,time,sky,light)
   const m=effects.frame(s,events,tier,particlesOn&&!reduce,risks,skills[s.kit][4])
   canvas.dataset.burst=[m.n,m.cap,m.calls,m.peak,m.denied].join(',')
   fx.visible=s.pulse>0
   if(fx.visible){
    fx.material.opacity=s.pulse/33;fx.scale.setScalar(13*(1-s.pulse/34))
    fx.position.set(s.x+offset(s,s.z),s.y+.451,-s.z)
   }
   hook.visible=tether.visible=!!s.rope
   if(s.rope){
    const p=start.set(s.x+offset(s,s.z),s.y+1.72,-s.z),a=anchor.set(s.rope.x+offset(s,s.rope.z),s.rope.y,-s.rope.z)
    hook.position.copy(a);tether.position.lerpVectors(p,a,.5);tether.scale.set(.065,.065,p.distanceTo(a));tether.lookAt(a)
   }
   const f=1-Math.exp(-dt*5.52)
   zoom+=((reduce?.38:Math.min(1,line.length/9))-zoom)*f
   sway+=((reduce?0:s.wall*.069+s.vx*.0024)-sway)*f
   camX+=(s.x*(mobile?.365:.551)-camX)*f
   lift+=(s.y-s.h+Math.min(1,s.h*.27)-(reduce?0:s.land*.009)-lift)*f
   const d=((mobile?Math.min(2.25,1.05/cam.aspect):1)+zoom*(mobile?.1:.388))*chase
   chaseCamera(cam,s,camX,lift,d,(mobile?2.42:3.52)-zoom*(mobile?3.23:5.09),reduce)
   canvas.dataset.fov=cam.fov.toFixed(2)
   canvas.dataset.terrain=courseRoof(s,index).path?.id||s.course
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
   if(!reduce&&inkHit>.24){cam.position.x+=.082*inkHit*Math.sin(t*71);cam.position.y+=.061*inkHit*Math.cos(t*53)}
   cam.rotateZ(sway)
   sun.position.set(offset(s,s.z)-16,26,13-s.z);sun.target.position.set(offset(s,s.z),0,-s.z-4)
  }
  scene.fog.density=(light===4?.022:.0188)*Math.min(1,cam.aspect+.31)
  batch.begin(cam,canvas.height,tier)
  canvas.dataset.city=city.draw(s,tier,reduce,particlesOn,blocks,light,batch.frustum)
  play.updateMatrixWorld(true)
  streetsGPU.begin()
  function drawRunner(o){
   if(o.spot.visible){streetsGPU.marks(o,tier===2);batch.actor(o.rig,o.spot.userData.actor.pivots)}
  }
  for(const q of blocks.values()){
   if(!q.g.visible)continue
   for(const o of q.g.userData.supports)batch.structure(o)
   for(const o of q.g.userData.facades)streetsGPU.tower(o,cam,tier,quality)
   for(const [,o]of q.recruits)drawRunner(o)
  }
  for(const o of team)drawRunner(o)
  for(const o of lost.values())drawRunner(o)
  streetsGPU.end()
  canvas.dataset.pieces=batch.end()
  canvas.dataset.pose=s.duck?'slide':s.wall?'wall':s.h>0?'jump':'stride'
  surfaces.refresh()
  play.traverseVisible(o=>{
   if(!o.isMesh)return
   surfaces.choose(o,cam,tier,quality)
   cuts.apply(o,cam,batch.frustum,quality)
  })
  for(const layer of batch.layers)layer.solid.material=quality&&layer.line?layer.surface:surfaces.simplify(layer.surface,!layer.line)
  for(const obj of scene.children)if(obj!==play)obj.updateMatrixWorld(true)
  renderer.render(scene,cam)
  interfere(s,t,events,reduce)
  canvas.dataset.frames=++drawCount
 }
 return {render,prefs,resize,renderer,models,finish,pace}
}
