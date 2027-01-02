import {circuitView,circuitSky} from './circuit-view.mjs'
import {vents} from './embers.mjs'
import {frontageStyle} from './art-direction.mjs'
import {Lens,Motion,Rescue} from './profiles.mjs'
import {newLayout} from './ward-map.mjs'
import {streetsAbove} from './skyline-view.mjs'
import {partitionDeck,trimDeck} from './deck47.mjs'
import {dressPassages} from './passages.mjs'
import {towerProfile,attachTower,frontage} from './towers.mjs'
import {panelSet} from './precinct.mjs'
import {snapOffset,wardSky as districtSky,routeMark} from './art-direction.mjs'
import {smooth} from './bezier.mjs'
import {cityDetail,walkingPose} from './city-detail.mjs'
import {cityBlock} from './city-view.mjs'
import {support} from './crossings.mjs'
import {fallingCrew,crashPose} from './ragdolls.mjs'
import {chaseCamera,animated} from './camera.mjs'
import {offset,liftHeight,ledge} from './routes.mjs'
import {makeInterference} from './interference.mjs'
import {viewCuts} from './visibility.mjs'
import {makeCity} from './metropolis.mjs'
import {scheme,schemeAt} from './express.mjs'
import {streetBatches} from './street-batches.mjs'
import {createBanks} from './toon.mjs'
import {makeEffects} from './effects.mjs'
import {danger} from './hazards.mjs'
import * as T from 'three'
import {avenue} from './avenues.mjs'
import {qualityPlan} from './quality.mjs'
import {makeSurfaces} from './surfaces.mjs'
import {makeBatches,passingRoom,refinePose,leaderSilk,crewLane,crewCoverage,crewPhase,landingLoad,welcomeHop} from './batches.mjs'
import {makeBoard} from './district.mjs'
import {finishKit} from './finish.mjs'
import {yieldTask} from './startup.mjs'
import {templates,modelBatches} from './mesh.mjs'
import {skills,engineskin,followers,courseRoof,roof,deck,ground,zone,sweeper,shuttle,sink,supported,bankX} from './rules.mjs'
const bits='hut vent solar tower water wind crane sign pipe palm umbrella planter tank dish shop horn kite cargo duct lounge marker arrow flag mast halo rings pylon ad helipad sails hoist depot rotor door satellite'.split(' ')
const themes=[
 [0x74cafa,0xfff7e8,0x5479a8,0x0b6991],
 [0x8ae7dd,0xfff2d0,0x5aaeb4,0x087461],
 [0xffbb88,0xffc18e,0x84789f,0xb66b43],
 [0xcc96fb,0xffabb6,0x72689c,0x513998],
 [0x463b86,0xffa7bd,0x32305d,0x181634]
]
export async function openScene(canvas,{data,pack}){
 const finish=finishKit(),models={},cuts=viewCuts({},pack)
 let start=performance.now(),batch=0
 for(const name of modelBatches(finish,data,models)){
  cuts.prepare(name,models[name],pack.models[name])
  if(++batch>=64||performance.now()-start>=5){
   await yieldTask();batch=0;start=performance.now()
  }
 }
 await yieldTask()
 return makeScene(canvas,null,{finish,models,cuts})
}
export function makeScene(canvas,pack,prepared){
 const finish=prepared?.finish??finishKit(),models=prepared?.models??templates(finish),scene=new T.Scene(),cam=new T.PerspectiveCamera(Lens.rest,1,Lens.near,Lens.far)
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
 const interfere=makeInterference(renderer)
 scene.matrixWorldAutoUpdate=false
 const cuts=prepared?.cuts??viewCuts(models,pack)
 for(const [id,model] of Object.entries(models))if(id.startsWith("terrace-")){
  const deck=model.children[0]
  deck.geometry=partitionDeck(deck.geometry,false,true)
  deck.children[0].geometry=partitionDeck(deck.children[0].geometry,true,true)
 }
 const board=makeBoard(renderer,models,finish)
 renderer.shadowMap.type=T.PCFShadowMap
 const sun=new T.DirectionalLight(0xffeedc,2.22),hemi=new T.HemisphereLight(0xe4f4ff,0xe5b9b3,1.87)
 scene.add(sun,sun.target,hemi)
 const normalSun=sun.intensity
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-16,right:16,top:24,bottom:-19,near:.1,far:80})
 sun.shadow.radius=1.45;sun.shadow.normalBias=.026;sun.shadow.bias=-.000105
 scene.fog=new T.FogExp2(0xa4dbf5,.024)
 const tempSky=new T.Color(),accentSky=new T.Color()
 const skylineColor=(v,id,base,night)=>v.set(base).lerp(accentSky.set(districtSky[id%10]),night?.18:.52).lerp(accentSky.set(frontageStyle(id).haze),night?.05:.16)
 const lightX=new T.Vector3(17,0,16).normalize()
 const lightY=new T.Vector3().crossVectors(new T.Vector3(-16,26,17).normalize(),lightX)
 const sky=scene.background=new T.Color(themes[0][0])
 renderer.setOpaqueSort((a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||a.z-b.z||a.id-b.id)
 let lastCircuit=false,plan=qualityPlan(),tier=1,quality=true,reduce=false,phase=-1,chase=1,particlesOn=true,drawCount=0
 let inkHit=0,strong=false,uiClock=0
 function syncInk(s,t,events,entry){
  inkHit=reduce||!s||t<uiClock?0:inkHit*Math.exp(-Math.max(0,t-uiClock)*9)
  uiClock=t
  if(!reduce&&s){
   for(const e of events){
    const strength=s.town&&e.k==='bank'?.09:e.k==='land'?(.12+.47*e.impact):({crash:1,ability4:1,ability0:.68,kick:.69,spring:.48,join:.16,bank:.58,vault:.23}[e.k]||e.impact||0)
    inkHit=Math.max(inkHit,strength*Math.exp(-Math.max(0,s.active/60-e.at)*9))
   }
   if(entry<1)inkHit=Math.max(0,1-Math.abs(entry-.535)*8)
  }
  finish.set(canvas.clientWidth,canvas.clientHeight,inkHit,strong)
  canvas.dataset.impact=inkHit.toFixed(3)
 }
 const play=new T.Group();scene.add(play)
 const atlas=new Map(),colors=new Map(),dots=new T.CircleGeometry(1,16),ring=new T.RingGeometry(.69,.756,28),cube=new T.BoxGeometry(1,1,1)
 const shade=new T.MeshBasicMaterial({polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,color:0x152341,transparent:true,opacity:.31,depthWrite:false})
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
 const batch=makeBatches(scene,finish,remember,surfaces)
 const city=makeCity(scene),sparks=vents(scene)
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
  q.life?.dispose()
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
  delete o.userData.baseY;delete o.userData.fullY;o.matrixAutoUpdate=true;o.position.set(x,y,-z);o.scale.setScalar(scale);o.rotation.set(0,angle,0);g.add(o);return o
 }
 function mesh(g,geo,mat,x=0,y=0,z=0){
  const instanced=geo===cube&&mat.isMeshStandardMaterial&&g!==play
  const o=instanced?(supports.pop()||new T.Object3D()):new T.Mesh(geo,mat)
  if(instanced){o.userData={};o.matrixAutoUpdate=true;o.visible=true;o.rotation.set(0,0,0);o.scale.setScalar(1);o.material=mat;g.userData.supports.push(o)}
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
  // Drive both shoulders and the neck from the same twist as the torso.
  for(const child of ['ArmL','ArmR','Head'])pivot(a,child,'body')
  if(role!=='hero')spot.userData.actor={rig,pivots:a}
  const oval=disc(spot,.085,0,.052,role==='hero'?.59:.48,role==='hero'?.48:.38),foot=(role==='crew'||role==='star')?null:disc(spot,0,0,.092,.94,.94,paint(role==='hero'?0xccff46:0xffca29),ring)
  const mark=role==='recruit'?put(spot,'marker',0,0,2.63,.56):null
  let power=null,glow=[],battery=null,scarf=null
  if(role==='hero'){
   const c=skills[kit][4]
   // A two-piece runner scarf stays recognizable even when equipment is cooling.
   const silk=leaderSilk()
   const rim=finish.ink('leader',current?.presentation?.poses?.leadWidth??1.93,.41)
   for(const part of [a.Head,a.body]){
    const hull=part.children.find(c=>c.userData.ink)
    if(hull)hull.material=rim
   }
   if(foot)foot.material=silk
   const collar=new T.Mesh(cube,silk)
   collar.scale.set(.75,.177,.61);collar.position.set(0,1.318,-.024);a.body.add(collar)
   scarf=new T.Group();scarf.position.set(-.23,1.318,-.238);a.body.add(scarf)
   const tab=new T.Mesh(cube,silk)
   tab.scale.set(.30,.087,.89);tab.position.set(-.06,0,-.393);scarf.add(tab)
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
   const wall=p.wall||0,slide=p.duck>0,jump=p.h>.01&&!p.vault,run=moving||jump
   const motion=current?.presentation?.poses
   const angle=p.angle??0
   const v=role==='crew'?crewPhase(p.step||0,p.key??id,motion?.crewCadence??.18):p.step||0
   const step=run?Math.sin(v):.064*Math.sin(3*t+id)
   const stride=run&&!jump&&!slide&&!p.vault&&!p.grab&&!p.rope
   const swing=reduce?.32:1,vy=p.vy??0
   const soaring=jump&&!wall&&!p.rope&&!p.grab
   // Anticipation comes from the actual takeoff and approach to the roof.
   // Never delay a jump or predict an input. Compression peaks after contact.
   const spring=soaring&&vy>0?1-smooth(p.h/.52):0
   const brace=soaring&&vy<0?1-smooth(p.h/1.14):0
   const plant=slide||jump||wall?0:(p.land||0)
   const rebound=plant&&plant<5?Math.sin(plant*Math.PI/5)*swing:0
   const heavy=smooth(((p.contactSpeed||0)-6)/10)
   const recover=smooth((p.recoverStep||0)/Motion.latePenalty)
   const bank=swing*Math.tanh((p.vx||0)/8)*(motion?.turnLean??.15)
   const weight=swing*(landingLoad(plant)*(1+heavy*(motion?.impactBend??.17))+.39*brace+.63*spring+recover*(motion?.crouch??.23))
   const cheer=reduce?0:p.cheer||0
   const pulse=reduce?0:Math.sin(t*15+id*2.4)
   const driveWall=wall?step*swing:0
   const lift=soaring?smooth((vy+9)/18):0
   const tuck=soaring?smooth(p.h/1.24)*(1-.53*brace):0
   const kick=soaring&&p.kick&&!p.dash?Math.sign(p.vx||-p.x||1)*smooth(p.kick/21):0
   const trip=p.stumble?smooth(p.stumble/8):0
   const danger=p.panic||p.fall||p.after!==undefined||p.evade==='dodge'
   const show=danger?swing:0
   const size=role==='crew'?(motion?.crewScale??.92):1
   const narrow=motion?.torsoWidth??.823,depth=motion?.bodyDepth??.884
   rig.scale.set(narrow*(1+.047*weight),1-weight*(motion?.compression??.145)+rebound*((motion?.landingRebound??.037)+heavy*(motion?.rebound??.064)),depth).multiplyScalar(size)
   a.Head.scale.set(.95,.953,.95)
   a.Head.rotation.z=-bank*.54
   const twist=stride?step*swing*(1-weight*.6):0
   a.body.rotation.set(.128*weight+recover*(motion?.snap??.18)-.087*cheer,-twist*(motion?.twist??.265)+kick*.21-driveWall*.19,twist*.043+show*.117*pulse)
   if(scarf){
    scarf.rotation.x=(run?.16:-.77)+swing*(.14*Math.sin(v*2)+.23*lift+.17*tuck-.24*weight)
    scarf.rotation.y=.36+twist*.28+wall*.22+kick*.19-bank*1.8
    scarf.rotation.x+=swing*(motion?.scarfDrag??.16)*Math.tanh((p.vz||0)/9)*Math.sin(v-1.2)
   }
   const lean=p.stun?.55:slide?-(motion?.slideLean??1.16):p.dash?.7:p.grab?.06:
    trip?(motion?.stagger??.79)*trip:jump?.115+lift*.155+spring*(motion?.anticipation??.16):run?.211+weight*.19:.018
   const roll=-wall*((motion?.wallLean??.91)+.057*driveWall)+kick*(motion?.kickLean??.54)+twist*.042+trip*.24
   const action=Motion.tricks[p.style]||Motion.tricks[0]
   const air=p.flip&&!reduce?smooth(1-p.flip/Motion.spin):0
   const tilt=Math.sin(Math.PI*air)
   rig.rotation.set(lean+recover*.19+tilt*.24,angle+Math.PI*2*air*action.rotation,roll+bank+tilt*action.tilt,'YXZ')
   const branch=current?.endless?courseRoof(current,Math.floor(p.z/34)):null
   const below=branch?.city&&(branch.sky||Math.abs(p.x)>7.02)?support(current,branch,p.x,p.z,(p.y??100)+.13):null
   const above=below?below.y-ground(p.z):branch?.sky?0:branch&&p.z-branch.base>=10&&p.z-branch.base<=18?ledge(current,branch,p.x,p.z):0
   spot.position.set(p.x+(spot.parent===play?offset(current,p.z):0),ground(p.z)+above+.035,-p.z)
   const slope=roof(Math.floor(p.z/34));oval.rotation.x=-Math.PI/2+(!branch?.sky&&(p.z-slope.base>=18&&p.z-slope.base<=25)?Math.atan2(slope.rise,7):0);if(foot)foot.rotation.x=oval.rotation.x
   if(branch?.sky&&spot.parent!==play)spot.position.x+=offset(current,p.z)-branch.origin-p.z*branch.bend
   const y=p.y===undefined?0:p.y-ground(p.z)-above
   const bob=stride?.065*step*step*swing:slide?.015:.012*Math.sin(3*t+id)*swing
   rig.position.set((slide?.26*Math.sin(angle):0)+wall*(branch?.sky?.flight&&p.surface==='facade'?.12:.33),y+bob-.086*weight-.047*trip+.041*rebound+cheer*(motion?.cheerLift??.31)+show*.055*Math.max(0,pulse),slide?.26*Math.cos(angle):0)
   a.Head.rotation.set(-lean*.68+(soaring?(1-lift)*.16:0)-show*.13,
    mark?.22*Math.sin(t+id):twist*.18-kick*.27,wall*.47-twist*.065)
   for(const d of ['L','R']){
    const f=d==='L'?-1:1,l=a['Leg'+d],el=a['Elbow'+d],ar=a['Arm'+d],kn=a['Knee'+d]
    const drive=motion?.armDrive??1.08
    const reach=soaring?-.32-lift*.73-f*(.32+.64*lift):f*step*drive
    const wide=p.rope?.24:soaring?1.22-.64*lift:wall?.58:.17+weight*.45
    ar.rotation.set(p.rope?-2.74:slide?.89-.43*f:reach,0,f*wide)
    el.rotation.x=slide?-.39:soaring?-.48:run?-1.03+f*step*.21:-.09
    // During swing the heel comes up behind the hip. At foot strike the
    // opposite knee extends, avoiding two simultaneous high knees.
    const heel=run?Math.max(0,-f*Math.cos(v)):0
    const reachLeg=(motion?.stride??.84)*step*f
    l.rotation.x=slide?-.455-.12*f:p.vault?-1.12+.56*f:soaring?
     f*(.45+.3*lift)-.39-.57*tuck+.35*f*kick:-reachLeg-(run?.22:0)-.53*weight
    kn.rotation.x=slide?.225-.10*f:p.vault?1.46:soaring?
     .41+tuck*((motion?.tuck??1.84)-.41)+f*.23-.36*f*kick:
     run?.16+(motion?.kneeDrive??1.21)*heel+.59*weight:.036+.82*weight
    kn.rotation.z=soaring?f*.13:0
    l.rotation.z=soaring?f*.16:0
    if(wall){
     // Inside palm braces along the wall. The free arm drives the stride.
     const inside=f===-wall
     ar.rotation.x=inside?-.61-.39*driveWall:f*driveWall*(motion?.wallDrive??1.14)
     ar.rotation.z=f*(inside?.93:.39)
     el.rotation.x=inside?-.19:-1.04
     l.rotation.x-=.21+.12*f*driveWall
     kn.rotation.x+=.29*heel
     l.rotation.z=f*(inside?.23:.12)
    }
    if(tilt>0&&soaring){
     ar.rotation.z*=1-tilt*.56
     ar.rotation.x-=tilt*(.68+f*(motion?.reachSwing??.37))
     kn.rotation.x+=tilt*.24
    }
    if(stride){
     l.rotation.x-=bank*f*.36
     kn.rotation.x+=heel*(motion?.heelLift??.18)*swing
     ar.rotation.x+=bank*f
    }
    if(trip||show){
     ar.rotation.z=f*((motion?.panic??2.08)+.46*swing*Math.sin(14*t+f+id))
     ar.rotation.x=-.58+f*(.43+.36*pulse);el.rotation.x=-.48+.27*f*pulse
    }
    if(p.evade==='grab'||p.grab){ar.rotation.x=-(motion?.hang??2.91);ar.rotation.z=f*.22;el.rotation.x=-.14}
    if(p.evade==='jump')ar.rotation.x=-(motion?.reach??2.38)
    if(p.evade==='dodge'){ar.rotation.z=f*1.37;rig.rotation.z=.32}
    if(p.rejoining){
     const back=smooth(p.rejoining)
     ar.rotation.z+=(f*(motion?.wave??2.29)-ar.rotation.z)*back
     ar.rotation.x+=(-.52-ar.rotation.x)*back
     kn.rotation.x+=.48*Math.sin(Math.PI*p.rejoining)
    }
    if(p.handoff&&f===p.handoff){
     ar.rotation.z=f*((motion?.wave??2.29)+.33*swing*Math.sin(12*t+id))
     ar.rotation.x=-.31;el.rotation.x=-.29
    }
    if(cheer){
     ar.rotation.z+=(f*2.58-ar.rotation.z)*cheer
     ar.rotation.x+=(-.23-ar.rotation.x)*cheer
     el.rotation.x+=(-.2-el.rotation.x)*cheer
     kn.rotation.x+=.44*cheer
    }
   }
   refinePose(a,rig,role,p,v,swing,scarf,motion)
   if(mark){mark.scale.setScalar(.53-.225*smooth((p.z-current.z-7)/14));mark.position.y=2.56+.095*Math.sin(t*3+id);mark.rotation.y=.23*Math.sin(t*4+id);if(!danger){a.ArmR.rotation.z=2.11+.45*Math.sin(t*5+id);a.ElbowR.rotation.x=-.37}}
   if(power){
    for(const l of glow){l.visible=!p.cd;l.scale.setScalar(.76+.101*Math.sin(t*5.1))}
    battery.scale.setScalar(p.cd?.62:.88)
   }
   oval.scale.set((quality?.5:.68)+y*.05,(quality?.39:.47)+y*.06,1);oval.position.x=quality?.085:.21
   const r=current?courseRoof(current,Math.floor(p.z/34)):slope
   oval.visible=role==='star'||!current||supported(current,r,p.x,p.z)
   if(foot)foot.visible=oval.visible
  }
  return {spot,rig,pose,id,kit,mark,oval,foot,pivots:a}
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
 let revision=-1,arrivals=[],current=null,hero=null,team=[],blocks=new Map()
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
  o.visible=d.age<0&&d.z>s.z-32&&d.z<s.z+40
  q.target.visible=q.ray.visible=false
  if(!o.visible)return
  o.position.set(d.x,d.y+.042,-d.z)
  if(k==='rotor'||k==='fan')o.children[1].rotation.z=d.angle*(k==='fan'?5:1)
  if(k==='steam'||k==='slick'||k==='electric')o.rotation.x=slope
  if(k==='crane'){
   if(!q.beam){
    q.beam=mesh(q.g,cube,paint(0xd48a24),0,0,-d.z);q.beam.scale.set(14,.33,.28)
   }
   q.beam.visible=d.z>s.z-30;q.beam.position.y=d.y+5.47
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
 function streets(i,k,source=current,into=blocks){
  const current=source
  const g=new T.Group();play.add(g);g.userData.supports=[];g.userData.facades=[];g.userData.towers=[]
  const r=courseRoof(current,i),b=r.base,Y=r.y,f=i%10,skin=(k+i)%5
  if(r.path){
   g.matrixAutoUpdate=false
   g.matrix.set(1,0,-r.bend,r.origin,0,1,0,0,0,0,1,0,0,0,0,1)
   g.matrixWorldNeedsUpdate=true
  }
  function place(id,x,z,y=deck(r,b+z),s=1,a=0){return put(g,id,x,b+z,y,s,a)}
  if(r.sky){
   const box=c=>mesh(g,cube,paint(c))
   const {rail,trim}=streetsAbove(current,r,box,place)
   const track=r.circuit?circuitView(current,r,box,place):null
   if(track&&!current.town&&(r.gate||r.bonus)){
    const gate=place('gate-'+skin,bankX(r)+offset(current,b+25.27)-r.origin-(b+25.27)*r.bend,25.27,Y+r.rise)
    if(!r.gate)gate.scale.x=.39
   }
   const transit=cityBlock(current,r,g,put)
   const life=cityDetail(current,r,g,place,(x,z,y,w,h,d,c)=>{
    const o=mesh(g,cube,paint(c),x,y,-b-z);o.scale.set(w,h,d);return o
   })
   const recruits=r.people.map(p=>[p,borrow(g,p.skin,'recruit')])
   into.set(i,{g,r,rail,life,transit,trim,recruits,track})
   return
  }
  const slab=place('terrace-'+f,0,9,Y)
  slab.scale.x=r.side;slab.children[0].castShadow=false
  // Sunken glass and stepped lintels make the exposed storeys legible in portrait.
  for(let row=0;row<4;row++){
   const h=Y-3.06-row*3.06
   const lip=mesh(g,cube,paint(0x1d324f),0,h+1.036,.088-b)
   lip.scale.set(13.82,.34,.38)
   for(let j=-3;j<=3;j++){
    const pane=mesh(g,cube,paint((Math.abs(i*3+j+row*7)%6===1)?0xffbd60:[0x215780,0x387891,0x164461][(row+j+3)%3]),j*1.88,h,.026-b)
    pane.scale.set(1.51,1.67,.12)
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
   apron.scale.set(13.846,34.02,.998)
  }
  const center=mesh(g,cube,fill.material,0,Y+r.rise-17.51,-b-27);center.scale.set(1.22,34.26,3.89)
  
  const ward=current.town?.node??0
  const frontageSide=g.userData.frontage=r.flowBlock&&i===7?1:frontage(ward,i,!!r.city,r.train)
  for(const d of [-1,1]){
   const gate=current.town?panelSet(current.town.node,i,d):null

   if(r.openSide===d){
    // Leave the promenade open on the same side as the simulation.
   }else if(gate){
    // Mount outside the playable wall. Let the existing frustum and
    // instancing passes own its visibility, like the other district trims.
    const cap=place(avenue(current.town.node,i,d).wall,7.12*d,13.12,Y+4.11,1,-d*Math.PI/2)
    cap.children[0].castShadow=false;g.userData.facades.push(cap)
    for(const [x,y,z,w,h,len,c,rot] of gate){
     const run=mesh(g,cube,paint(c),d*x,Y+y,-b-z)
     run.scale.set(w,h,len);run.rotation.x=rot
    }
   }else{
   const wall=place('wall-'+skin,6.69*d,12,Y)
   if(r.city){wall.scale.z=.74;wall.position.z=-b-13.1}
   wall.visible=!!r.city||!r.train;wall.scale.x=d;wall.children[0].castShadow=false
   }
   if(frontageSide===d){
    const profile=towerProfile(current.town?.node??skin,r.flowBlock&&i===7?4:i,d)
    g.userData.towers.push(attachTower(g,r,d,profile,!!r.city,(x,y,z,w,h,len,c)=>{
     const part=mesh(g,cube,paint(c),x,y,z)
     part.scale.set(w,h,len)
    },ward))
   }
   const cue=routeMark(i,d,r.side,r.station,r.exit)
   if(cue==='pennant')place('flag',6.58*d,28.2,undefined,.72,d===1?Math.PI:0)
   if(cue==='turn'&&!r.path){
    const marker=place('arrow',5.22*d,3.42,Y+.065,.72,d<0?.52:-.52)
    marker.children[0].castShadow=false
   }
  }
  if(current.town&&i===0&&current.town.crossings&&into===blocks){
   // The preview already has its departure bridge. Only fill the new roof's near edge.
   place('bridge-6',0,-2.514,Y-.018)
  }
  const rail=place(r.main+'-'+skin,0,14,Y)
  const railShadow=disc(g,0,b+14,Y+.026,3.32,.5)
  const bar=!r.gate?place('sweeper-'+skin,0,22):null
  let gate=null,shuttleMesh=null
  if(!current.town&&(r.gate||r.bonus)){
   gate=place('gate-'+skin,bankX(r),25.27)
   if(!r.gate)gate.scale.x=.39
  }
  if(r.exit==='bridge')place('bridge-'+(Math.floor(i/3)%10),0,31.5,Y+r.rise)
  if(r.exit==='moving')shuttleMesh=place('shuttle-'+skin,0,31.5,Y+r.rise)
  if(r.exit==='pad')place('pad-'+skin,0,26.81,Y+r.rise)
  if(r.exit==='gap')for(const d of [-1,1])place('arrow',1.61*d,26.36,Y+r.rise+.04,.87)
  if(r.path){
   const prop=place('facades-'+(i%40),-r.side*(r.flowBlock?36:26.8),16.5,Y-.2,.75)
   const rig=place('rigging-'+(r.sling?i%5:i%25),r.side*(r.flowBlock?32:23.45),15,Y-.21,.72,r.side===1?0:Math.PI)
   g.userData.facades.push(prop,rig)
  }
  const recruits=r.people.map(p=>[p,borrow(g,p.skin,'recruit')])
  if(!r.city)for(let col=0;col<2;col++)for(const side of [-1,1])for(let q=0;q<3;q++){
   const v=i*18+col*6+(side>0?3:0)+q
   const x=side*((frontageSide===side?34.5:14.56)+col*11.39+v%4*.51),z=q*11.2+3+v%3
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
  if(r.flowBlock){
   for(const d of [-1,1]){
    const arrow=place('arrow',d*4.82,2.63,Y+.095,.8,-d*1.2)
    arrow.children[0].castShadow=false
   }
   dressPassages(current,r,(x,y,z,w,h,l,c)=>{
    const o=mesh(g,cube,paint(c),x,y,-z)
    o.scale.set(w,h,l)
   })
  }
  const transit=r.city?cityBlock(current,r,g,put):null
  const life=cityDetail(current,r,g,place,(x,z,y,w,h,d,c)=>{
   const o=mesh(g,cube,paint(c),x,y,-b-z);o.scale.set(w,h,d);return o
  })
  into.set(i,{slab,g,r,life,transit,risk:{},target,ray,moving,rail,railShadow,bar,gate,shuttleMesh,recruits})
 }

 const fx=mesh(play,new T.RingGeometry(.91,1,64),new T.MeshBasicMaterial({color:0xff692b,transparent:true,side:T.DoubleSide,depthWrite:false}))
 const tether=mesh(play,cube,paint(0xffd43b)),hook=put(play,'rings',0,0,0,.37)
 fx.rotation.x=-Math.PI/2
 // The next street is presentation-only. Construct it from the destination
 // seed and live shelter memory, with no second run, scheduler or save.
 const upcoming=new Map()
 let nextWard=-1,approach
 function dropPreview(){
  for(const q of upcoming.values())recycle(q)
  upcoming.clear();nextWard=-1;approach=null
 }
 function preview(s,visual,time){
  const t=s.town,goal=t&&s.z>609?t.exits[t.exit]:-1
  if(nextWard!==goal)dropPreview()
  if(goal===-1)return
  if(!approach){
   nextWard=goal
   const count=t.crossings+1
   const level=Math.min(4,Math.floor(count/2)+Math.floor(goal/20)+(goal%10>4?1:0))
   approach={...s,circuit:s.nextCircuit?{version:61}:s.circuit,regions:new Map(),seed:t.api.seeds[goal],town:{...t,node:goal,length:t.length+680,crossings:count,level,layoutVersion:5,skyline:newLayout(goal)},z:-71,
    intensity:Math.min(1,.13*level+.4*count/(5+count))}
  }
  approach.z=visual.z-680;approach.time=visual.time
  for(let i=0;i<2;i++){
   if(approach.z<34*i-69)continue
   if(!upcoming.has(i)){
    streets(i,zone(approach),approach,upcoming)
    const q=upcoming.get(i)
    q.g.matrix.elements[12]+=offset(s,680)
    q.g.matrix.elements[14]-=680
    q.g.matrixWorldNeedsUpdate=true
    if(q.ray)q.ray.visible=q.target.visible=false
    if(q.bar)q.bar.visible=zone(approach)>=1
   }
   const q=upcoming.get(i)
   q.track?.(approach,visual.time,reduce);q.transit?.(visual.time,reduce);q.life?.update(time,reduce)
   if(q.moving)q.moving.position.y=q.r.y+liftHeight(approach,q.r)
   for(const [p,o] of q.recruits){
    o.spot.visible=p.z<approach.z+21
    if(o.spot.visible)o.pose(p,time,false)
   }
  }
 }
 const towerBounds=new T.Box3()
 const focus=new T.Vector3(),head=new T.Vector3(),ankle=new T.Vector3()
 let disk=0
 function coverage(o){
  if(!hero.rig.visible)return 0
  const m=o.rig.matrixWorld
  head.set(0,1.63,0).applyMatrix4(m)
  const radius=disk*.49+.35*cam.projectionMatrix.elements[5]/Math.max(1,head.distanceTo(cam.position))
  head.project(cam)
  ankle.set(0,.91,0).applyMatrix4(m).project(cam)
  let covered=Math.max(crewCoverage(cam,focus,head,radius),crewCoverage(cam,focus,ankle,radius))
  ankle.set(0,.27,0).applyMatrix4(m).project(cam)
  return Math.max(covered,crewCoverage(cam,focus,ankle,radius))
 }
 const heroes=new Map()
 const line=[],risks=[],start=new T.Vector3(),anchor=new T.Vector3()
 let restartValue=0
 function render(s,t,events=[],entry=1){
  if(!s){sparks({},0,false);dropPreview();falling(null,0,true,0);if(canvas.dataset.crt==='on')canvas.dataset.crt='off';board.draw();return}
  board.reset()
  syncInk(s,t,events,entry)
  if(current!==s||revision!==(s.town?.revision??-1)){
   dropPreview()
   revision=s.town?.revision??-1
   for(const q of blocks.values())recycle(q)
   blocks.clear()
   for(const o of lost.values())stash(o,'recruit')
   lost.clear()
  }
  current=s
  const stage=zone(s),light=scheme(s),color=themes[light]
  if(light!==phase){
   sky.set(color[0]);scene.fog.color.copy(sky);sun.color.set(color[1]);hemi.groundColor.set(color[2])
   hemi.color.set(light===4?0xe2ddff:0xfffbf6);hemi.intensity=light===4?1.72:1.92
   phase=light
  }
  if(s.town){
   // Crossfade the palette while the destination streets enter the frustum.
   skylineColor(sky,s.town.node,color[0],light===4)
   if(s.z>620){
    const id=s.town.exits[s.town.exit],dest=themes[schemeAt(id,s.active)]
    const portion=smooth((s.z-623)/55)
    sky.lerp(skylineColor(tempSky,id,dest[0],dest===themes[4]),portion)
    sun.color.set(color[1]).lerp(tempSky.set(dest[1]),portion)
    hemi.groundColor.set(color[2]).lerp(tempSky.set(dest[2]),portion)
   }else{sun.color.set(color[1]);hemi.groundColor.set(color[2])}
   scene.fog.color.copy(sky)
   scene.fog.color.lerp(tempSky.set(light===4?0x9484ab:0xf2f3ff),light===4?.066:.104)
  }
  if(s.circuit){
   if(!s.town){sky.set(color[0]);scene.fog.color.copy(sky)}
   hemi.intensity=light===4?1.72:1.92
   circuitSky(s,sky,scene.fog.color,sun,hemi,tempSky,accentSky,normalSun)
  }else{
   sun.intensity=normalSun
   if(lastCircuit){sky.set(color[0]);scene.fog.color.copy(sky);hemi.intensity=light===4?1.72:1.92}
  }
  lastCircuit=!!s.circuit
  const mobile=cam.aspect<.95
  const time=reduce?0:t,visual=animated(s)
  {
   if(!hero||hero.kit!==s.kit||hero.id!==s.look){
    if(hero)play.remove(hero.spot)
    const id=s.look*5+s.kit
    hero=heroes.get(id)
    if(hero)play.add(hero.spot)
    else{
     hero=character(play,s.look,'hero',s.kit)
     if(heroes.size>=5)heroes.delete(heroes.keys().next().value)
     heroes.set(id,hero)
    }
   }
   const index=Math.max(0,Math.floor(s.z/34))
   if(t<.21)restartValue=0
   for(let i=Math.max(0,index-1);i<=(s.town?Math.min(19,index+2):index+2);i++)if(!blocks.has(i))streets(i,stage)
   preview(s,visual,time)
   canvas.dataset.approach=String(nextWard)
   risks.length=0
   for(const [i,q] of blocks)if(i<index-1||i>index+2){recycle(q);blocks.delete(i)}
   for(const [i,q] of blocks){
    q.g.visible=q.r.base+34>s.z-32&&q.r.base<s.z+(s.town?(tier===0?60:76):tier===0?45:56)
    const {r,moving,rail,railShadow,bar,gate,shuttleMesh,recruits}=q
    q.g.position.y=r.tower?-Math.min(40,Math.max(0,s.wave-r.base-29)**2*.44):0
    if(q.transit)q.transit(visual.time,reduce)
    q.track?.(s,visual.time,reduce)
    q.life?.update(time,reduce)
    if(r.sky){
     if(rail)rail.visible=!s.cleared.has(i)
     for(const [a,o] of recruits){
      o.spot.visible=!s.taken.has(a.key)&&a.z<s.z+24&&a.z>s.z-32
      if(o.spot.visible)o.pose(a,time,false)
     }
     continue
    }
    const d=danger(s,r,q.risk);riskView(q,d,s);risks.push(d)
    moving.position.y=r.y-sink(s,i)+(r.path?liftHeight(s,r):0)
    const age=s.cleared.has(i)?s.time-s.cleared.get(i):0
    rail.visible=age<.7
    railShadow.visible=rail.visible&&!quality&&age===0;rail.position.x=r.side*age*21;rail.rotation.z=age*5
    if(bar){
     bar.visible=stage>=1&&age<.64
     bar.position.x=sweeper(s,r)+age*17*r.side
     bar.rotation.z=-age*8
    }
    if(gate)gate.visible=true
    if(shuttleMesh)shuttleMesh.position.x=shuttle(s,r)
    for(const [a,o] of recruits){
     o.spot.visible=!s.taken.has(a.key)&&a.z<s.z+21&&a.z>s.z-32&&!(a.x*r.side>3.35&&a.z-r.base>=10&&sink(s,i)>.62)
     if(o.spot.visible)o.pose(a,time,false)
    }
   }
   for(const [key,o] of lost)if(!s.stranded.has(key)||Math.abs(s.stranded.get(key).z-s.z)>26||s.stranded.get(key).skin!==o.id){
    stash(o,'recruit');lost.delete(key)
   }
   for(const [key,p] of s.stranded)if(!(s.endless&&s.restart)&&Math.abs(p.z-s.z)<=26){
    if(!lost.has(key))lost.set(key,borrow(play,p.skin,'recruit'))
    const o=lost.get(key);o.pose(p,time,false);o.rig.rotation.z=.09*Math.sin(time*5)
   }
   hero.pose(visual,time,!!(Math.abs(s.vz)+Math.abs(s.vx)>.27||s.wall))
   if(s.restart&&!reduce)crashPose(hero,s.restart,(s.fail==='Missed the roof'||s.fail==='Street contact'),s.endless&&particlesOn)
   for(const o of team)o.spot.visible=false
   followers(s,true,line)
   line.forEach((p,j)=>{
    if(j>35)return
    if(team[j]?.id!==p.skin){
     stash(team[j],'crew')
     team[j]=borrow(play,p.skin,'crew')
    }
    const o=team[j]
    p.panic=s.chain[j]?.miss>0||p.missedRide
    o.spot.visible=true;o.pose(p,time,Math.abs(s.vx)+Math.abs(s.vz)>.2&&!p.stumble)
    // Same 1.52 m trail interval as followers(). A late cursor moves toward
    // its new rank over several ticks when a teammate drops out.
    const cursor=s.chain[j]?.cursor
    const rank=cursor==null?j:Math.max(j,(s.dist-cursor)/1.52-1)
    if(p.branch===undefined)o.spot.position.x+=passingRoom(line,j,rank,s.presentation?.poses)
   })
   for(const o of arrivals)o.spot.visible=false
   if(s.town)s.town.walk.forEach((w,j)=>{
    if(j>=36)return
    if(arrivals[j]?.id!==w.skin){stash(arrivals[j],'crew');arrivals[j]=borrow(play,w.skin,'crew')}
    const o=arrivals[j],p=walkingPose(w,s.tick,time)
    const progress=smooth((s.tick-w.start-w.delay)/26)
    p.angle+=Math.PI
    p.handoff=-w.side
    p.key=w.key
    p.cheer=welcomeHop(s.tick-w.start-w.delay)
    o.spot.visible=true;o.pose(p,time,s.tick>w.start+w.delay)
    o.spot.position.x+=crewLane(p,w.delay/3,s.presentation?.poses.crewWidth??.79)*(1-progress)
   })
   canvas.dataset.falling=falling(s,time,reduce,tier)
   clouds(s,time,sky,light)
   const m=effects.frame(s,events,tier,particlesOn&&!reduce,risks,skills[s.kit][4])
   canvas.dataset.burst=[m.n,m.cap,m.calls,m.peak,m.denied].join(',')
   canvas.dataset.contacts=[m.landings,m.deaths].join(',')
   fx.visible=s.pulse>0
   if(fx.visible){
    fx.material.opacity=s.pulse/Rescue.pulseTicks;fx.scale.setScalar(13*(1-s.pulse/(Rescue.pulseTicks+1)))
    fx.position.set(s.x+offset(s,s.z),s.y+.451,-s.z)
   }
   hook.visible=tether.visible=!!s.rope
   if(s.rope){
    const p=start.set(s.x+offset(s,s.z),s.y+1.72,-s.z),a=anchor.set(s.rope.x+offset(s,s.rope.z),s.rope.y,-s.rope.z)
    hook.position.copy(a);tether.position.lerpVectors(p,a,.5);tether.scale.set(.065,.065,p.distanceTo(a));tether.lookAt(a)
   }
   const d=(mobile?Math.min(1.64,.81/cam.aspect):1)*chase
   chaseCamera(cam,visual,d,reduce)
   canvas.dataset.fov=cam.fov.toFixed(2)
   canvas.dataset.surface=s.surface||'center'
   canvas.dataset.position=[s.x,s.y,s.z].map(v=>v.toFixed(2)).join(',')
   canvas.dataset.riding=s.ride||''
   canvas.dataset.terrain=courseRoof(s,index).path?.id||s.course
   if(entry<1){
    // A real camera arc around the runner, then the same chase camera used by gameplay.
    const v=entry*entry*(3-2*entry),arc=(1-v)*.92
    const flight=Math.max(0,1-(entry/.52)**2),settle=Math.max(0,1-Math.abs(entry-.58)/.085)
    const radius=5.7*(1-v)+10.62*d*v
    cam.position.set(Math.sin(arc)*radius,3.84+(6.55*d-3.84)*v+flight*3.98,Math.cos(arc)*radius-s.z)
    cam.lookAt(0,(1-v)*1.28+flight*3.78,-s.z-v*5.9925*d)
    hero.pose({...s,h:flight*5.1,y:flight*5.1,land:settle*12,step:2.02+entry*3},entry,false)
    hero.rig.scale.y=1-.15*settle
    hero.rig.rotation.x+=.28*settle
    hero.rig.rotation.y-=(1-v)*2.38
    hero.rig.position.y+=.1*settle
   }
   // Align the sun frustum in its own basis to avoid shadow-map crawl.
   const origin=sun.target.position.set(offset(s,s.z),0,-s.z-4)
   if(quality){
    const {camera:c,mapSize:size}=sun.shadow
    const dx=snapOffset(origin.dot(lightX),c.right-c.left,size.x),dy=snapOffset(origin.dot(lightY),c.top-c.bottom,size.y)
    origin.addScaledVector(lightX,dx).addScaledVector(lightY,dy)
   }
   sun.position.set(-16,26,17).add(origin)
  }
  scene.fog.density=(s.town?(light===4?.0154:.01238):(light===4?.022:.0188))*Math.min(1,cam.aspect+.31)
  sparks(visual,tier,particlesOn&&!reduce)
  batch.begin(cam,canvas.height,tier)
  canvas.dataset.city=city.draw(s,tier,reduce,particlesOn,blocks,light,batch.frustum)
  play.updateMatrixWorld(true)
  streetsGPU.begin()
  focus.set(0,1.18,0).applyMatrix4(hero.rig.matrixWorld)
  disk=((s.presentation?.poses?.clearance??1.09)+.18*smooth(s.h/1.2))*cam.projectionMatrix.elements[5]/Math.max(1,focus.distanceTo(cam.position))
  const runnerDepth=-towerBounds.min.copy(focus).applyMatrix4(cam.matrixWorldInverse).z
  focus.project(cam)
  batch.protect(focus,disk,canvas.width,canvas.height,runnerDepth)
  let dimmed=0
  function drawRunner(o,crew=false){
   if(!o.spot.visible)return
   const amount=crew?coverage(o):0
   if(amount>0)dimmed++
   streetsGPU.marks(o,tier===2);batch.actor(o.rig,o.spot.userData.actor.pivots,amount)
  }
  function drawBlock(q){
   if(!q.g.visible)return
   if(q.trim&&blocks.get(q.r.i)===q)q.trim(visual.z,visual.y,cam.position,visual.x+offset(s,visual.z))
   if(q.slab)trimDeck(q.slab.children[0],batch.frustum)
   const {supports,towers}=q.g.userData
   const tower=towers[0]
   const visible=tower&&batch.frustum.intersectsBox(towerBounds.copy(tower.bounds).applyMatrix4(q.g.matrixWorld))
   for(let k=0;k<supports.length;k++){
    const o=supports[k]
    if(!o.visible)continue
    if(tower&&k>=tower.first&&k<tower.end){
     if(visible)batch.structure(o,true)
     else k=tower.end-1
    }else batch.structure(o)
   }
   for(const o of q.g.userData.facades)streetsGPU.tower(o,cam,tier,quality)
   for(const [,o]of q.recruits)drawRunner(o)
  }
  for(const q of blocks.values())drawBlock(q)
  for(const q of upcoming.values())drawBlock(q)
  for(const o of team)drawRunner(o,true)
  for(const o of arrivals)drawRunner(o,true)
  canvas.dataset.fade=String(dimmed)
  for(const o of lost.values())drawRunner(o)
  streetsGPU.end()
  canvas.dataset.pieces=batch.end(quality)
  canvas.dataset.pose=s.duck?'slide':s.wall?'wall':s.h>0?'jump':'stride'
  surfaces.refresh()
  play.traverseVisible(o=>{
   if(!o.isMesh)return
   surfaces.choose(o,cam,tier,quality)
   cuts.apply(o,cam,batch.frustum,quality)
  })
  for(const layer of batch.layers)layer.solid.material=layer.override||(quality&&layer.line?layer.surface:surfaces.simplify(layer.surface,!layer.line))
  for(const obj of scene.children)if(obj!==play)obj.updateMatrixWorld(true)
  renderer.render(scene,cam)
  interfere(s,t,events,reduce)
  canvas.dataset.frames=++drawCount
 }
 return {render,prefs,resize,renderer,models,finish,pace}
}
