import * as T from 'three'

// One layout drives the raised roofs and focus targets, in CSS pixels.
export function locations(w,h){
 const portrait=w/h<1.02
 const cell=Math.min(w,1.87*h),unit=Math.min(w,h)
 const map=portrait?{play:[.5,.344,.39],locker:[.243,.554,.241],guide:[.757,.554,.241],records:[.243,.771,.241],settings:[.757,.771,.241]}:
  {play:[.5,.49,.342],locker:[.272,.405,.202],guide:[.122,.638,.19],records:[.728,.405,.191],settings:[.878,.638,.19]}
 const coords={}
 for(const [id,[x,y,size]] of Object.entries(map)){
  const scale=portrait?Math.min(unit,h*.594):Math.min(h,w*.725)
  coords[id]={x:w/2+(x-.5)*cell,y:y*h,size:scale*size}
 }
 return coords
}

function atmosphere(){
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=960
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 // Banded sky, stepped sun and horizontal scan streaks.
 const bands=['#173efa','#006aff','#009aff','#00c7ff','#21edff','#66fbfa','#a8fbec','#ffeda7']
 bands.forEach((v,i)=>{c.fillStyle=v;c.fillRect(0,i*68,w,h-i*68)})
 for(let y=-90;y<=90;y+=10){
  const dx=10*Math.round(Math.sqrt(90*90-y*y)/10)
  c.fillStyle=y<0?'#fff993':y<40?'#ffcd39':'#ff7b45'
  c.fillRect(1260-dx,194+y,dx*2,y>0?7:10)
 }
 let seed=16
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 function path(color,p){c.fillStyle=color;c.beginPath();p.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fill()}
 for(let i=0;i<24;i++){
  const x=rnd()*w,y=35+rnd()*305,r=(y+160)/11
  path('#ffffff60',[[x-r*4,y],[x+6*r,y-r*.33],[x+4*r,y]])
 }
 for(const [x,y,m] of [[30,206,1.35],[1430,92,.87],[1427,242,1.2],[287,261,.77],[780,313,1.1],[50,85,.53],[1160,300,.68]]){
  const points=[[-265,2],[-162,-9],[-134,-39],[-87,-41],[-47,-87],[32,-91],[65,-62],[101,-65],[148,-21],[199,-22],[222,-6],[300,0]]
  const stair=points.flatMap(([a,b],i)=>[[x+a*m,y+(points[i-1]?.[1]??b)*m],[x+a*m,y+b*m]])
  path('#05baff',stair.map(([x,y])=>[x-12,y+14]))
  path('#fffdf1',stair)
  path('#fffeee',[[x-260*m,y+11],[x+80*m,y+7],[x+40*m,y+16]])
 }
 for(let i=0;i<8;i++){
  const x=i<4?194+rnd()*218:1134+rnd()*146,y=i<4?89+rnd()*87:156+rnd()*57
  const d=4+7*rnd()
  path('#2378a4',[[x-d,y-5],[x,y-1],[x+d*1.1,y-6],[x,y+3]])
 }
 for(let i=0;i<3;i++){
  const color=['#3bdcff','#178bfa','#3151d2'][i]
  for(let x=-10;x<w;){
   const z=22+rnd()*62,y=313+103*i+(rnd()-.5)*192
   c.fillStyle=color;c.fillRect(x,y,z,h-y)
   if(rnd()>.6){c.fillRect(x+z*.24,y-18,z*.46,21);c.fillRect(x+z*.45,y-61,3,60)}
   c.fillStyle='#e6ffff42';c.fillRect(x,y,z*.22,h-y)
   for(let k=16;k<226;k+=14)c.fillRect(x+z*.42,y+k,z*.41,4)
   x+=z+3
  }
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 tex.magFilter=tex.minFilter=T.NearestFilter;tex.generateMipmaps=false
 return tex
}

export function makeBoard(renderer,models,finish){
 const stage=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,1100)
 const hemi=new T.HemisphereLight(0xfffcf0,0x9dbfff,2.21),sun=new T.DirectionalLight(0xfff3c5,2.56)
 sun.position.set(-36,52,28);stage.add(hemi,sun)
 stage.background=atmosphere()
 const group=new T.Group();stage.add(group)
 const tilt=.397,cos=Math.cos(tilt),sin=Math.sin(tilt)
 const cube=new T.BoxGeometry(),drum=new T.CylinderGeometry(1,1,.72,32),ring=new T.RingGeometry(.85,1,48),disk=new T.CircleGeometry(1,48)
 const flat=new Map()
 function paint(hex){
  if(!flat.has(hex))flat.set(hex,new T.MeshBasicMaterial({color:hex}))
  return flat.get(hex)
 }

 function block(root,x,y,z,w,h,d,col){
  const o=new T.Mesh(cube,finish.material('steel',col))
  o.position.set(x,y,z);o.scale.set(w,h,d);root.add(o);return o
 }
 function asset(root,id,x,y,z,s=1,angle=0){
  const o=models[id].clone();o.position.set(x,y,z);o.scale.setScalar(s);o.rotation.y=angle;root.add(o);return o
 }
 let cache='',dirty=true
 function arrange(w,h){
  const ratio=w/h,portrait=ratio<1.02,W=100*ratio
  camera.left=-W/2;camera.right=W/2;camera.top=50;camera.bottom=-50;camera.updateProjectionMatrix()
  camera.position.set(0,sin*450,cos*450);camera.lookAt(0,0,0)
  group.clear()
  const at=(x,y,dy=0)=>new T.Vector3(x-W/2,dy,(y-50+dy*cos)/sin)
  // A stepped city with towers on either side of a canal.
  for(let i=0;i<18;i++){
   const x=(i+.5)*W/18,y=51+12*Math.sin(i*3.755)+5*Math.cos(i*5),s=1.52
   const p=at(x,y,-26)
   const tower=asset(group,'spire-'+((i*17+4)%50),p.x,p.y,p.z,s,.45)
   if(i%3===0)asset(group,['wind','water','tower','mast','sign','sails'][i/3],p.x,p.y+2,p.z,1.42)
  }
  for(let i=0;i<12;i++){
   const x=(i-.14)*W/11,y=75+17*Math.sin(i*1.363),s=1.835,p=at(x,y,-21)
   asset(group,'spire-'+((i*9+1)%50),p.x,p.y,p.z,s,-.41)
   asset(group,['tank','palm','vent','sign','dish','shop'][i%6],p.x,p.y+1.3,p.z,1.59)
  }
  const locationsByName=locations(w,h)
  function station(name,index,color){
   const pos=locationsByName[name],x=100*pos.x/h,rad=pos.size*100/h
   const big=name==='play',y=100*pos.y/h+rad*(big?.454:.53)
   const scale=rad*(big?.519:.668)
   const pod=new T.Group();pod.position.copy(at(x,y,0));pod.rotation.y=(index===0?.21:index%2===1?.373:-.379);pod.scale.setScalar(scale)
   group.add(pod)
   block(pod,0,-3.1,0,1.98,6,1.91,0x1c3964)
   block(pod,0,-.15,0,2.15,.28,2.14,0x334770)
   block(pod,0,-.071,0,2.18,.074,2.16,color)
   block(pod,0,-.011,0,2.08,.061,2.06,big?0x6b879d:0x53758e)
   for(const sign of [-1,1]){
    block(pod,sign*.975,-2.47,sign*.916,.12,4.52,.15,0x457299)
    for(let j=0;j<5;j++){
     block(pod,sign*.995,-.53-j*.42,0,.051,.263,1.62,0x3d779e)
     block(pod,0,-.53-j*.42,sign*.963,1.62,.26,.045,j===1?0x427ca3:0x315683)
    }
    block(pod,sign*.92,.04,0,.035,.032,1.92,0xdde8ed)
    for(const end of [-.91,.91])block(pod,sign*.92,.124,end,.113,.232,.1,color)
    for(let i=0;i<3;i++)block(pod,sign*(.55+i*.124),.037,.82,.08,.022,.16,color)
   }
   const pad=new T.Mesh(drum,finish.material('enamel',0x132944));pad.position.y=.069;pad.scale.set(.75,.123,.75);pod.add(pad)
   function disc(geo,r,y,col){
    const o=new T.Mesh(geo,paint(col));o.rotation.x=-Math.PI/2;o.scale.setScalar(r);o.position.y=y;pod.add(o)
   }
   disc(ring,.692,.123,color);disc(disk,.509,.125,0x254b68);disc(ring,.418,.126,0x46738a)
   if(big){
    for(const [id,a,b,rot] of [['comet',-.818,.51,.53],['blaze',.77,.51,-.33]]){
     const o=asset(pod,id,a,.051,b,.183,rot);o.children.find(m=>m.name==='ArmL').rotation.z=.39
    }
   }else if(index<=2){
    asset(pod,'flag',index===1?-.88:.83,.041,-.805,.188)
   }
  }
  station('locker',1,0xffb323);station('records',2,0xffc13e)
  station('play',0,0xc6ff3b);station('guide',3,0x49f3cf);station('settings',4,0x91cbff)

  if(!portrait){
   for(const sign of [-1,1]){
    const p=at(W/2+sign*W*.231,94,-5)
    asset(group,'spire-'+(sign===1?'44':'10'),p.x,p.y,p.z,2.35,sign*.38)
    asset(group,sign===1?'palm':'solar',p.x,p.y+2,p.z,2,-.47)
   }
  }
 }
 function draw(force=false){
  const w=renderer.domElement.clientWidth,h=renderer.domElement.clientHeight
  const key=w+'/'+h+'/'+renderer.domElement.width
  if(key!==cache){arrange(w,h);cache=key;dirty=true}
  if(!dirty&&!force)return
  finish.set(w,h,0,false)
  const old=renderer.shadowMap.enabled;renderer.shadowMap.enabled=false
  renderer.render(stage,camera);renderer.shadowMap.enabled=old;dirty=false
 }
 return {draw,reset(){dirty=true}}
}
