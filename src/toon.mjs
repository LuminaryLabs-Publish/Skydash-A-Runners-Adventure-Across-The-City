import {offset} from './routes.mjs'
import * as T from 'three'
// Exactly six lighting bands, wrapped to give the unlit side a blue violet bounce.
export const bands=`
 float cel(vec3 N,vec3 L){return floor(clamp(dot(N,L)*.57+.428,0.,.999)*6.)*.2;}
 vec3 tone(float f){return mix(vec3(.49,.57,.83),vec3(1.15,1.055,.98),f);}
`
export function inkLight(shader){
 // Every coated material shares one ORM texture, UV set and transform.
 // Fetch it once for all three PBR channels.
 shader.fragmentShader=shader.fragmentShader
  .replace('#include <roughnessmap_fragment>','vec3 ormSample=texture2D(roughnessMap,vRoughnessMapUv).rgb; float roughnessFactor=roughness*ormSample.g;')
  .replace('#include <metalnessmap_fragment>','float metalnessFactor=metalness*ormSample.b;')
  .replace('#include <aomap_fragment>',T.ShaderChunk.aomap_fragment.replace('texture2D( aoMap, vAoMapUv ).r','ormSample.r'))
 shader.fragmentShader=bands+shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 L=normalize(mat3(viewMatrix)*vec3(-16.,26.,17.));
  float f=cel(normal,L);
  float edge=1.-max(0.,dot(normal,normalize(vViewPosition)));
  vec3 bounce=diffuseColor.rgb*(.13+.29*f);
  outgoingLight=mix(outgoingLight,bounce,.28)*tone(f)*1.19;
  outgoingLight+=vec3(.18,.22,.24)*smoothstep(.72,.91,edge)*(.35+.65*f);
  #include <opaque_fragment>`)
}
// Three hard-edged, overlapping banks. Fog is kept below the parkour plane or outside its edges.
export function createBanks(scene){
 const g=new T.PlaneGeometry(1,1,120,1)
 const colors=Array.from({length:5},()=>new T.Color())
 const uniforms={origin:{value:0},time:{value:0},banksRGB:{value:colors}}
 let palette=-1
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,
 vertexShader:`
 uniform float time,origin;
 varying float cut;varying float layer;
 void main(){
  vec4 p=instanceMatrix*vec4(position,1.);
  layer=float(gl_InstanceID%3);
  float t=time*(.85+layer*.34),w=p.z-origin+t+layer*13.+p.x*5.3;
  float puff=sqrt(max(0.,1.-pow(abs(fract(w*.084)*2.-1.),2.)));
  float scallop=sqrt(max(0.,1.-pow(abs(fract(w*.173+.21)*2.-1.),2.)));
  p.y+=sin(w*.16)*1.19+sin(w*.41)*.45+1.84*puff+.47*scallop+.31*sin(time+layer);
  cut=uv.y;
  gl_Position=projectionMatrix*modelViewMatrix*p;
 }`,
 fragmentShader:`
 uniform vec3 banksRGB[5];
 varying float cut;varying float layer;
 void main(){
  vec3 tint=cut<.53?banksRGB[0]:cut<.78?banksRGB[1]:cut<.9?banksRGB[2]:cut<.976?banksRGB[3]:banksRGB[4];
  gl_FragColor=vec4(tint,(.72-layer*.094)*smoothstep(0.,.34,cut));
 }`})
 const banks=new T.InstancedMesh(g,mat,6),dummy=new T.Object3D()
 for(let i=0;i<6;i++){
  const l=i%3
  dummy.rotation.y=Math.PI*.5
  dummy.position.set((i<3?-1:1)*(8.48+l*7.95),-11.25+3.72*l,-29)
  dummy.scale.set(116,14,1);dummy.updateMatrix();banks.setMatrixAt(i,dummy.matrix)
 }
 banks.frustumCulled=false;mat.forceSinglePass=true;banks.renderOrder=6;scene.add(banks)
 return (s,t,sky,stage)=>{
  banks.position.z=-s.z;banks.position.x=offset(s,s.z)
  // Offset the scroll by camera travel so the wind stays in world space.
  uniforms.origin.value=s.z;uniforms.time.value=t;if(palette!==stage){
   // Color and sRGB conversion depend only on the district and discrete band.
   palette=stage
   const base=new T.Color(.52,.64,.9).multiply(sky)
   const rim=new T.Color(.99,.96,1).lerp(new T.Color(.52,.32,.76),stage===4?1:stage===3?.42:0)
   for(const [i,t] of [.35,.52,.68,.82,.82].entries()){
    const c=colors[i].copy(base).lerp(rim,t)
    if(i===4)c.add(new T.Color(.24,.19,.09))
    c.convertLinearToSRGB()
   }
  }
 }
}
