import {inkLight} from './toon.mjs'
import * as T from 'three'

// Material tiles share a wrapped height field. RGB masks store occlusion, roughness and metalness.
export function finishKit(){
 const surfaces={},inks={},materials=new Map(),viewport={value:new T.Vector2(800,450)},impact={value:0},contrast={value:1}
 function tile(kind){
  if(surfaces[kind])return surfaces[kind]
  const n=128,L=n*n,h=new Float32Array(L),shade=new Uint8Array(L*4),normal=new Uint8Array(L*4),mask=new Uint8Array(L*4)
  let seed=891213
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const at=(x,y)=>((y+n)%n)*n+(x+n)%n
  const make=data=>{
   const t=new T.DataTexture(data,n,n,T.RGBAFormat)
   t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.anisotropy=2;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;t.needsUpdate=true;return t
  }
  for(let y=0;y<n;y++){
   const brush=random()
   for(let x=0;x<n;x++){
    const i=at(x,y),p=i*4,a=random(),b=random(),seam=(x<2||y<2),pore=b<.075
    let lum=1,relief=0,rough=.6,metal=.04
    if(kind==='weave'){
     const thread=Math.sin((x+y)*Math.PI/4)*Math.cos((y-x)*Math.PI/4)
     relief=.18*thread+.045*a;lum=.918+.108*thread+.061*b;rough=.82+.085*thread
    }else if(kind==='stone'){
     const join=seam||y===64
     relief=(join?-.41:0)+.052*a-(pore?.079:0)
     lum=(join?.748:.926)+a*.084-(pore?.132:0);rough=join?.989:.8+.16*a
    }else if(kind==='steel'){
     const slot=(x-6)**2+(y-6)**2<9
     relief=(slot?-.31:seam?-.18:0)+.041*brush+.018*a
     lum=(seam?.72:slot?.62:.844)+brush*.138+b*.058;metal=(seam||slot)?.09:.29;rough=.32+b*.23
    }else if(kind==='tread'){
     const ridge=(x+Math.abs(y-64))%16<4
     relief=(ridge?-.28:.04)+.026*a;lum=(ridge?.72:.935)+.06*b;rough=ridge?.89:.71
    }else{
     const flake=b>.986,band=Math.sin((x+y)*Math.PI/8)
     relief=a*.055+band*.027+(flake?.066:0);lum=.943+.055*a+.042*band;rough=.34+a*.22;metal=.085
    }
    h[i]=relief
    const c=Math.min(255,Math.round(lum*255))
    shade.set([c,c,c,255],p)
    mask.set([Math.min(255,Math.round((.955+relief*.24)*255)),rough*255,metal*255,255],p)
   }
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const dx=h[at(x-1,y)]-h[at(x+1,y)],dy=h[at(x,y-1)]-h[at(x,y+1)],len=127/Math.hypot(dx,dy,1)
   normal.set([128+dx*len,128+dy*len,128+len,255],4*at(x,y))
  }
  return surfaces[kind]={map:make(shade),normalMap:make(normal),mask:make(mask)}
 }
 function material(kind,paint=null){
  const key=kind+'-'+paint
  if(materials.has(key))return materials.get(key)
  const {map,normalMap,mask}=tile(kind)
  const m=new T.MeshStandardMaterial({vertexColors:paint===null,color:paint??0xffffff,roughness:1,metalness:1,map,normalMap,aoMap:mask,roughnessMap:mask,metalnessMap:mask})
  m.name=kind;m.normalScale.setScalar(kind==='stone'?.51:kind==='weave'?.51:kind==='steel'?.45:.55)
  m.onBeforeCompile=inkLight
  materials.set(key,m);return m
 }
 function ink(name,thickness,weight){
  if(inks[name])return inks[name]
  const m=new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,transparent:true,uniforms:{viewport,impact,contrast,width:{value:thickness},weight:{value:weight},deckInk:{value:name==='slab'?1:0}},
   vertexShader:`varying float alpha;attribute vec3 hullNormal; uniform vec2 viewport; uniform float impact,contrast,width,weight,deckInk;
    void main(){
     vec4 pos=vec4(position,1.);
     vec3 axis=hullNormal;
     #ifdef USE_INSTANCING
      pos=instanceMatrix*pos;
      mat3 axes=mat3(instanceMatrix);
      axis=normalize(axes[0])*axis.x+normalize(axes[1])*axis.y+normalize(axes[2])*axis.z;
     #endif
     vec4 p=modelViewMatrix*pos;
     vec4 clip=projectionMatrix*p;
     vec3 n=normalize(normalMatrix*axis);
     vec2 dir=n.xy/max(.32,length(n.xy));
     float range=projectionMatrix[2][3]==0. ? 1. : mix(1.,.81,smoothstep(9.,25.,-p.z));
     alpha=projectionMatrix[2][3]==0. ? 1. : 1.-smoothstep(12.,27.,-p.z);
     // The raised lane markings are only millimetres tall. Expanding
     // their underside generates dark pinholes at grazing angles.
     float paint=deckInk*step(-.024,position.y)*(1.-smoothstep(5.8,6.6,abs(position.x)));
     // Fade the thinnest strokes before their coverage falls below a pixel.
     alpha*=1.-.94*paint;
     if(projectionMatrix[2][3]!=0.)alpha*=mix(1.,.52,smoothstep(6.,19.,-p.z)*(1.-smoothstep(.88,1.32,width)));
     clip.xy+=dir*2.*width*range*contrast*(1.-.8*paint)*(1.+impact*weight)*clip.w/viewport;
     // Push outlines away in camera units. Retain the same separation
     // across perspective clipping ranges, including during the fly-in.
     if(projectionMatrix[2][3]!=0.){
      float distanceBias=.008+.000195*clip.w*clip.w;
      // The rear endpoint of a wall can pass the eye while the wall is
      // still visible. Never let that endpoint reverse the depth offset
      // or approach the pole at w = -distanceBias. The gameplay near plane is 1.48.
      float stableDepth=max(1.48,abs(clip.w));
      clip.z-=projectionMatrix[3][2]*distanceBias/(stableDepth+distanceBias);
     }else clip.z+=.00018*clip.w;
     gl_Position=clip;
    }`,fragmentShader:'varying float alpha;void main(){gl_FragColor=vec4(.035,.077,.153,alpha);}'
  })
  if(name==='leader'){
   // Accent the outside edge, keeping the near side of a dark silhouette legible.
   m.fragmentShader='varying float alpha;void main(){gl_FragColor=vec4(.811,.993,.238,.94*alpha);}'
  }
  m.name='Ink '+name;return inks[name]=m
 }
 function geometry(g,period){
  if(g.getAttribute('hullNormal'))return
  const p=g.getAttribute('position'),n=g.getAttribute('normal')
  const smooth=new Map(),sums=[],uv=[],hull=[],v=new T.Vector3()
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i))
   const k=[x,y,z].map(q=>Math.round(q*10000)).join(',')
   if(!smooth.has(k))smooth.set(k,new T.Vector3())
   sums[i]=smooth.get(k).add(v.fromBufferAttribute(n,i))
   if(b>=a&&b>=c)uv.push(x/period,z/period)
   else if(a>=c)uv.push(z/period,y/period)
   else uv.push(x/period,y/period)
  }
  for(const v of sums)hull.push(...v.normalize().toArray())
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('hullNormal',new T.Float32BufferAttribute(hull,3))
 }
 function coat(mesh,kind,style,period,color=null){
  geometry(mesh.geometry,period)
  mesh.material=material(kind,color)
  const line=new T.Mesh(mesh.geometry,style)
  line.name='Inverted hull';line.userData.ink=true;line.renderOrder=4;mesh.add(line)
 }
 function prepare(id,mesh,runner){
  const isIcon=id.startsWith('ui-'),slab=/^(line|terrace|ramp|landing|bridge|fracture)-/.test(id)
  const structural=/^(blocks|links|landings|fixtures|spandrel|belvedere|spirelet|pylon|clockwork|lantern|cornice|patio|citadel|utility|obelisk|haven|carriage|spire|facades|ward|vista|horizon|pinnacle|roofscape|refuge|highrise|frontage|roofyard|monument)-/.test(id),metal=/^(sd-(electric|crane|rotor|steam|fan|drone|barrel)|fleet|rigging|gear|glove|battery|ui-(gear|trophy|bolt|hook|clock|lock|medal|screen|sound)|wall|gate|shuttle|slide|hurdle|sweeper|crane|tower|pipe|vent|duct|tank|mast|tram|gantry|motor|fixture|foundry|wayside|carriage)/.test(id)
  const kind=slab?'stone':runner&&mesh.name!=='Head'?'weave':metal||structural?'steel':/^(pad|vault)-/.test(id)?'tread':'enamel'
  const style=isIcon?ink('glyph',2.45,.82):runner?ink('runner',1.46,1.08):slab?ink('slab',.81,.07):structural?ink('district',.77,.07):ink('object',1.04,.34)
  coat(mesh,kind,style,slab?3.6:structural?6:runner?.37:isIcon?1.44:1.65)
 }
 function set(w,h,value,strong=false){
  viewport.value.set(w,h);impact.value=value;contrast.value=strong?1.41:1
 }
 return {set,prepare,material,coat,ink,surfaces,inks,impact,viewport,contrast}
}
