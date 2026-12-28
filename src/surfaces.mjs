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
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true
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
    #ifdef STONE
     varying float deckX;
    #endif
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
       mat3 bm=mat3(batchingMatrix);
       n=bm*(n/vec3(dot(bm[0],bm[0]),dot(bm[1],bm[1]),dot(bm[2],bm[2])));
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
      // Use the CPU-composed model-view transform for depth, just like the ink hull.
      vec4 mv=modelViewMatrix*p;
      facing=normalize(transpose(mat3(viewMatrix))*(normalMatrix*n));eye=cameraPosition-world.xyz;
      #ifdef STONE
       deckX=position.x;
      #endif
      tex=uv;depth=-mv.z;
      #ifdef FAR_TILE
        float b=cel(facing,lightDir);vec3 f=(mix(down,up,.5+.5*facing.y)*.932+sunlight*b)*tone(b);
        albedo=gradePaint(c*f*(1.-metal)*.955+vec3(.002));
      #else
        albedo=c;
      #endif
      gl_Position=projectionMatrix*mv;
    }`,
   fragmentShader:`${bands}
    varying vec3 albedo,facing,eye;
    #ifdef STONE
     varying float deckX;
    #endif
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
        // Attenuate relief for foreshortened surfaces as well as distant ones.
        float footprint=max(length(dFdx(tex)),length(dFdy(tex)));
        vec2 offset=(s.gb*2.-1.)*relief*(1.-.92*smoothstep(7.,24.,depth))*(1.-.68*smoothstep(.025,.095,footprint));
        n=normalize(n+offset.x*tangent+offset.y*cross(n,tangent));
        // Preserve the large six-band silhouette. Fine normals affect the highlight,
        // not a whole band on each side of the quantization boundary.
        float light=cel(normalize(facing),lightDir);
        vec3 base=albedo*s.r;
        vec3 lit=base*tone(light)*(1.-rm.y)*(mix(down,up,.5+.5*n.y)*s.a+light*sunlight);
        vec3 halfDir=normalize(normalize(eye)+lightDir);
        float h=max(dot(n,halfDir),0.);
        float a=max(.055,rm.x*rm.x);float a2=a*a;
        float den=(a2-1.)*h*h+1.;
        lit+=mix(vec3(.04),base,rm.y)*sunlight*light*min(1.6,.39*a2/max(.001,den*den));
        lit+=vec3(.050,.087,.109)*smoothstep(.76,.953,1.-dot(normalize(facing),normalize(eye)))*(.38+.62*light);
        lit=gradePaint(lit);
      #endif
      #ifdef STONE
       vec3 wp=cameraPosition-eye;
       // Keep edge shading attached to the curving deck, independent of world X.
       float edge=abs(deckX);
       float shadeEdge=smoothstep(4.82,5.53,edge);
       float pad=clamp(.72*fwidth(deckX),.045,.22);
       float border=smoothstep(5.94-pad,5.94+pad,edge)+.42*smoothstep(5.64-pad,5.64+pad,edge);
       // Filter thin panel joints over the pixel footprint. Suppress subpixel seams in the distance.
       vec2 coord=vec2(wp.z*.4,wp.x*.356);
       vec2 r=abs(fract(coord+.5)-.5);
       vec2 aa=clamp(.74*fwidth(coord),.003,.17);
       vec2 seam=(1.-smoothstep(vec2(.012)-aa,vec2(.012)+aa,r))*min(vec2(1.),vec2(.018)/aa);
       float joints=max(seam.x,seam.y)*(1.-smoothstep(9.,22.,depth));
       lit*=mix(vec3(1.),vec3(.59,.745,.915),clamp(shadeEdge*.48+border*.43+joints*.27,0.,1.));
      #endif
      gl_FragColor=vec4(lit,1.);
      #include <colorspace_fragment>
      // Preserve nearby paint. Pull the far field toward a restrained blue ramp.
      float haze=smoothstep(26.,85.,depth);
      float lum=dot(gl_FragColor.rgb,vec3(.21,.72,.07));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(lum)*vec3(.81,.97,1.10),.32*haze);
      float d=depth*density*(1.+.105*smoothstep(35.,84.,depth));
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
  // Dead bands avoid repeatedly swapping material variants at a threshold.
  const fullLast=o.material===base && o.userData.nearSurface===true
  const detail=tier===2||(dist<near+(fullLast?1:0)||shadow&&dist<32+(fullLast?2:0))&&!o.userData.skyline
  o.userData.nearSurface=detail
  o.userData.farSurface=dist>far-(o.userData.farSurface?1.8:0)
  o.material=detail&&(shadow||base.name!=='stone')?base:simplify(base,o.userData.farSurface)
 }
 return {refresh,choose,simplify}
}
