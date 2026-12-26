import {bands} from './toon.mjs'
import * as T from 'three'

// One packed sample carries the linear albedo multiplier, XY normal and occlusion.
// Roughness and metalness come from the original ORM tile. Keep the original PBR
// material on close geometry, the lead runner, held equipment and shadow receivers.
export function makeSurfaces(finish,sun,hemi,scene){
 const cached=new Map(),packed=new Map(),direction=new T.Vector3(),sunlight=new T.Color(),up=new T.Color(),down=new T.Color(),fog=new T.Color()
 const uniforms={lightDir:{value:direction},sunlight:{value:sunlight},up:{value:up},down:{value:down},sky:{value:fog},density:{value:0}}
 function refresh(){
  direction.copy(sun.position).sub(sun.target.position).normalize()
  sunlight.copy(sun.color).multiplyScalar(sun.intensity/Math.PI)
  up.copy(hemi.color).multiplyScalar(hemi.intensity/Math.PI)
  down.copy(hemi.groundColor).multiplyScalar(hemi.intensity/Math.PI)
  fog.copy(scene.fog.color).convertLinearToSRGB();uniforms.density.value=scene.fog.density
 }
 function tile(kind){
  if(packed.has(kind))return packed.get(kind)
  const {map,normalMap,mask}=finish.surfaces[kind],{width,height,data}=map.image
  const bytes=new Uint8Array(data.length)
  for(let i=0;i<data.length;i+=4){
   bytes[i]=data[i];bytes[i+1]=normalMap.image.data[i];bytes[i+2]=normalMap.image.data[i+1];bytes[i+3]=mask.image.data[i]
  }
  const t=new T.DataTexture(bytes,width,height)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true
  packed.set(kind,t);return t
 }
 function simplify(base,far){
  const key=base.id*2+Number(far)
  if(cached.has(key))return cached.get(key)
  const kind=base.name
  const m=new T.ShaderMaterial({
   name:kind+(far?' distant':' compact'),vertexColors:base.vertexColors,
   defines:{...(far?{FAR_TILE:1}:{}),...(kind==='stone'?{STONE:1}:{})},
   uniforms:{...uniforms,paint:{value:base.color},surface:{value:tile(kind)},orm:{value:base.aoMap},relief:{value:base.normalScale.x},metal:{value:kind==='steel'?.274:kind==='enamel'?.085:.04}},
   vertexShader:`${bands}
    #include <batching_pars_vertex>
    uniform vec3 paint,lightDir,sunlight,up,down;
    uniform float metal;
    varying vec3 albedo;
    varying vec2 tex;
    varying float depth;
    varying vec3 facing;
    varying vec3 eye;
    void main(){
      vec4 p=vec4(position,1.);
      vec3 n=normal;
      #include <batching_vertex>
      #ifdef USE_BATCHING
       p=batchingMatrix*p;
       n=mat3(batchingMatrix)*n;
      #endif
      vec3 c=paint;
      #ifdef USE_COLOR
        c*=color;
      #endif
      #ifdef USE_INSTANCING_COLOR
        c*=instanceColor.rgb;
      #endif
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
        mat3 a=mat3(instanceMatrix);
        n=a*(n/vec3(dot(a[0],a[0]),dot(a[1],a[1]),dot(a[2],a[2])));
      #endif
      vec4 world=modelMatrix*p;
      vec4 mv=viewMatrix*world;
      facing=normalize(transpose(mat3(viewMatrix))*(normalMatrix*n));eye=cameraPosition-world.xyz;
      tex=uv;depth=-mv.z;
      #ifdef FAR_TILE
        float b=cel(facing,lightDir);vec3 f=(mix(down,up,.5+.5*facing.y)*.932+sunlight*b)*tone(b);
        albedo=c*f*(1.-metal)*.945+vec3(.002);
      #else
        albedo=c;
      #endif
      gl_Position=projectionMatrix*mv;
    }`,
   fragmentShader:`${bands}
    varying vec3 albedo,facing,eye;
    varying vec2 tex;
    varying float depth;
    uniform sampler2D surface,orm;
    uniform float density,relief;
    uniform vec3 sky,sunlight,lightDir,up,down;
    void main(){
      #ifdef FAR_TILE
        vec3 lit=albedo;
      #else
        vec4 s=texture2D(surface,tex);
        vec2 rm=texture2D(orm,tex).gb;
        vec3 n=normalize(facing);
        vec3 axis=abs(n.y)>.74?vec3(1.,0.,0.):vec3(0.,1.,0.);
        vec3 tangent=normalize(cross(axis,n));
        vec2 offset=(s.gb*2.-1.)*relief;
        n=normalize(n+offset.x*tangent+offset.y*cross(n,tangent));
        float light=cel(n,lightDir);
        vec3 base=albedo*s.r;
        vec3 lit=base*tone(light)*(1.-rm.y)*(mix(down,up,.5+.5*n.y)*s.a+light*sunlight);
        vec3 halfDir=normalize(normalize(eye)+lightDir);
        float h=max(dot(n,halfDir),0.);
        float a=max(.055,rm.x*rm.x);float a2=a*a;
        float den=(a2-1.)*h*h+1.;
        lit+=mix(vec3(.04),base,rm.y)*sunlight*light*min(1.6,.39*a2/max(.001,den*den));
        lit+=vec3(.074,.108,.146)*smoothstep(.74,.91,1.-dot(n,normalize(eye)))*(.32+light);
      #endif
      #ifdef STONE
       vec3 wp=cameraPosition-eye;
       float edge=abs(wp.x);
       float shadeEdge=step(wp.x,-2.94+.65*fract(-wp.z*.068))+step(5.54,wp.x);
       float border=step(5.94,edge)+.42*step(5.64,edge);
       float joints=1.-step(.023,min(fract(wp.z*.4),fract(wp.x*.356)));
       lit*=mix(vec3(1.),vec3(.55,.71,.93),clamp(shadeEdge*.71+border*.43+joints*.35,0.,1.));
      #endif
      gl_FragColor=vec4(lit,1.);
      #include <colorspace_fragment>
      float d=depth*density;
      gl_FragColor.rgb=mix(sky,gl_FragColor.rgb,exp(-d*d));
    }`
  })
  cached.set(key,m);return m
 }
 const center=new T.Vector3()
 function choose(o,camera,tier,shadow){
  const base=o.userData.sourceSurface||o.material
  if(!base?.isMeshStandardMaterial||o.userData.fullDetail)return
  if(!o.userData.sourceSurface)o.userData.sourceSurface=base
  const dist=center.setFromMatrixPosition(o.matrixWorld).distanceTo(camera.position)
  const near=tier===1?8:6,far=tier===1?29:24
  const detail=tier===2||(dist<near||shadow&&dist<32)&&!o.userData.skyline
  o.material=detail&&(shadow||base.name!=='stone')?base:simplify(base,dist>far)
 }
 return {refresh,choose,simplify}
}
