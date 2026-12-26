import * as T from 'three'
// Exactly six lighting bands, wrapped to give the unlit side a blue violet bounce.
export const bands=`
 float cel(vec3 N,vec3 L){return floor(clamp(dot(N,L)*.57+.428,0.,.999)*6.)*.2;}
 vec3 tone(float f){return mix(vec3(.57,.63,.85),vec3(1.1,1.035,.97),f);}
`
export function inkLight(shader){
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
 const uniforms={origin:{value:0},time:{value:0},haze:{value:new T.Color()},dusk:{value:0}}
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
 uniform vec3 haze;uniform float dusk;
 varying float cut;varying float layer;
 void main(){
  float band=.35+.17*step(.53,cut)+.16*step(.78,cut)+.14*step(.9,cut);
  vec3 tint=mix(haze*vec3(.52,.64,.9),mix(vec3(.99,.96,1.),vec3(.52,.32,.76),dusk),band);
  tint+=vec3(.24,.19,.09)*step(.976,cut);
  gl_FragColor=vec4(tint,(.72-layer*.094)*smoothstep(0.,.34,cut));
  #include <colorspace_fragment>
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
  banks.position.z=-s.z
  // Offset the scroll by camera travel so the wind stays in world space.
  uniforms.origin.value=s.z;uniforms.time.value=t;uniforms.haze.value.copy(sky);uniforms.dusk.value=stage===4?1:stage===3?.42:0
 }
}
