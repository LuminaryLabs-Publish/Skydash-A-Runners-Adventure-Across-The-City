import * as T from 'three'
import signal from './signal.json' with {type:'json'}

// Keep normal play on the direct toon pass. Only impacts copy the current
// framebuffer, so there is no full-resolution intermediate target while cruising.
export function makeInterference(renderer){
 const {size,bytes}=signal.noise
 const field=new T.DataTexture(Uint8Array.from(atob(bytes),c=>c.charCodeAt(0)),size,size,T.RedFormat)
 field.wrapS=field.wrapT=T.RepeatWrapping
 field.magFilter=field.minFilter=T.LinearFilter;field.needsUpdate=true
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={field:{value:field},source:{value:null},screenSize:{value:new T.Vector2()},hit:{value:0},clock:{value:0},collapse:{value:0},origin:{value:new T.Vector2(.5,.5)}}
 const material=new T.ShaderMaterial({name:'Signal loss',depthWrite:false,depthTest:false,uniforms,
  vertexShader:`varying vec2 at; void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
  varying vec2 at;
  uniform sampler2D source,field;
  uniform vec2 screenSize;
  uniform float clock,hit,collapse;uniform vec2 origin;
  void main(){
   vec2 e=abs(at*2.-1.);
   float edge=smoothstep(.67,.99,max(e.x,e.y));
   float t=floor(clock*24.)/24.;
   float wave=texture2D(field,vec2(at.x*.29+t*.11,at.y*1.8+t*1.5)).r;
   float mask=edge*.28*hit*(.67+.76*wave);
   float local=1.-smoothstep(.13,.52,distance(at,origin));
   mask=max(collapse,mask*(.88+.12*local));
   float block=1.+floor(mask*12.);
   vec2 grid=at*screenSize/block;
   float line=texture2D(field,vec2(.31+t*.71,floor(grid.y)*block/screenSize.y*3.+t)).r;
   vec2 split=vec2((wave-.42)*16.*mask,1.5*mask)/screenSize;
   vec2 offset=vec2((line-.5)*38.,(wave-.5)*16.)*mask/screenSize;
   vec2 q=(floor(grid)+.5)*block/screenSize+offset;
   q.y=mix(q.y,.5+(q.y-.5)*1.85,collapse);
   vec3 original=texture2D(source,at).rgb;
   vec3 rgb=vec3(texture2D(source,q+split).r,texture2D(source,q).g,texture2D(source,q-split).b);
   vec2 b=abs(fract(grid)-.5);
   float rim=step(.5-1./block,max(b.x,b.y))*step(5.,block)*step(.57,line);
   vec3 toned=mix(rgb,rgb*.33+vec3(.015,.028,.085),rim);
   vec3 col=mix(original,toned*vec3(1.-.21*edge,1.-.3*edge,1.),smoothstep(.035,.72,mask));
   col*=1.-smoothstep(.51-.43*collapse,.53-.43*collapse,abs(at.y-.5))*collapse;
   gl_FragColor=vec4(col,1.);
  }`})
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
 quad.frustumCulled=false;scene.add(quad)
 let frame,active,until=0,level=0,last=-1
 return (s,time,events,reduced)=>{
  const canvas=renderer.domElement
  if(active!==s||reduced){active=s;until=level=0;last=-1}
  if(!reduced)for(const e of events){
   const force=e.k==='crash'?1:e.k==='fatal'?.42:e.k==='sector'?.24:e.impact>=.65?.21:0
   const age=Math.max(0,s.active/60-e.at)
   if(force&&age<signal.ui.impactSeconds&&(force===1||time-last>.34)){
    const current=level*Math.max(0,(until-time)/signal.ui.impactSeconds)
    if(force>current){last=time;uniforms.origin.value.set(.5+e.pan*.22,.45);level=force;until=time+signal.ui.impactSeconds-age}
   }
  }
  const collapse=reduced||!s.endless||!s.restart?0:Math.min(1,Math.max(0,(42-s.restart)/35))
  uniforms.collapse.value=collapse
  const hit=s.ended?0:Math.max(collapse,level*Math.max(0,(until-time)/signal.ui.impactSeconds))
  if(hit<.055){
   if(canvas.dataset.crt!=='off')canvas.dataset.crt='off'
   return
  }
  canvas.dataset.crt='on'
  const w=canvas.width,h=canvas.height
  if(!frame||frame.image.width!==w||frame.image.height!==h){
   frame?.dispose()
   frame=new T.FramebufferTexture(w,h)
   frame.magFilter=frame.minFilter=T.NearestFilter
   uniforms.source.value=frame;uniforms.screenSize.value.set(w,h)
  }
  uniforms.hit.value=hit;uniforms.clock.value=time
  const clear=renderer.autoClear,reset=renderer.info.autoReset
  renderer.copyFramebufferToTexture(frame)
  renderer.autoClear=false;renderer.info.autoReset=false
  try{renderer.render(scene,camera)}
  finally{renderer.autoClear=clear;renderer.info.autoReset=reset}
 }
}
