import * as T from 'three'
import {levelLabel,position} from './campaign.mjs'
import {nameOf} from './city-state.mjs'
import {locations} from './district.mjs'
import {skills} from './rules.mjs'

const kits=['dash','leap','clock','hook','pulse']
const hints={
 city:['shoe','Play','Run 60 levels in order. Green arches save your progress.'],
 retryPad:['restart','Retry checkpoint','Return to your last checkpoint. Rescued residents stay safe.'],
 shelve:['home','Save and exit','Leave the city with your current run saved.'],
 dispatch:['clock','Rush routes','Play a 60-second escape, try today’s course or change your runner.'],
 escape:['shoe','Sky Escape','Lead 12 people to safety and cross the lift on roof 12.'],
 daily:['map','Daily run','A different route and bonus challenge every day at midnight UTC.'],
 prevLook:['back','Previous runner','Switch to the previous outfit for all runs.'],
 nextLook:['resume','Next runner','Switch to the next outfit for all runs.'],
 echo:['eye','Personal ghost','Race a translucent replay of your best finish on this course.'],
 endless:['shoe','Endless','One life. A new district every 680 m. Change your power during play.'],
 play:['clock','5 min shift','Lead 60 people through the green gates in five minutes.'],
 locker:['bolt','Abilities','Choose a timed power or try any skill in Endless.'],
 records:['trophy','Records','See your best score, longest line and total rescues.'],
 guide:['map','How to play','Lead runners to shelter, explore the city and learn the controls.'],
 settings:['gear','Settings','Adjust video, audio, controls and accessibility.'],
 pause:['pause','Pause','Take a break or change your settings.'],
 resume:['resume','Resume','Return to the course with your current line.'],
 cancel:['resume','Keep playing','Continue without losing progress.'],
 title:['home','Main menu','Return to the rooftop menu.'],
 back:['back','Done','Keep your preferences and go back.'],
 tab0:['screen','Video','Adjust camera, resolution, shadows and effects.'],
 tab1:['sound','Audio','Set volume and stereo effects.'],
 tab2:['controls','Controls','Rebind keys or change the touch layout.'],
 tab3:['access','Accessibility','Change HUD size, contrast and motion.'],
 reset:['reset','Restore defaults','Reset settings and keys. Keep progress and records.'],
 keyReset:['reset','Reset bindings','Restore the original movement and action keys.'],
 fullscreen:['screen','Fullscreen','Switch between fullscreen and windowed play.'],
 music:['sound','Music','Adjust district tracks.'],
 ambience:['sound','Ambience','Adjust wind and machinery.'],
 volume:['sound','Volume','Adjust all game and menu effects.'],
 spatial:['sound','Stereo panning','Position action sounds to the left and right.'],
 sound:['sound','Sound effects','Mute or enable game audio.'],
 menuFx:['sound','Menu sounds','Play a cue when you select an option.'],
 testSound:['resume','Test audio','Preview the rescue sound at your current volume.'],
 detail:['sun','Graphics','Auto adjusts to sustained frame time. Low targets 30 fps. Medium and High target 60 fps.'],
 scale:['screen','Resolution','Lower the render scale to help slower devices.'],
 distance:['eye','Camera distance','Pull back to see more of your line.'],
 shadows:['sun','Dynamic shadows','Add real-time shadows. This uses more graphics power.'],
 particles:['bolt','Trails and particles','Show bursts, landing dust and speed trails.'],
 reduced:['access','Reduced motion','Stop floating icons and outline pulses. Skip the entrance.'],
 contrast:['eye','High contrast','Strengthen outlines and menu contrast.'],
 hud:['screen','HUD size','Resize the timer and rescue counter.'],
 circuit:['map','10 km circuit','Change the rooftop challenge every 500 m on new City and Endless runs.'],
 arrival:['shoe','Animated entrance','Play the camera sweep before each run.'],
 swap:['swap','Left-handed touch','Swap the stick and the action buttons.'],
 buttons:['controls','Touch controls','Choose automatic, always visible or hidden.'],
 skip:['resume','Skip entrance','Start with the full time on the clock.'],
 jump:['jump','Jump','Jump next to a wall, then jump again to kick.'],
 slide:['slide','Slide','Duck under a violet barrier.']
}
const slot=id=>'<i aria-hidden="true" class="glyph" data-icon="'+id+'"></i>'
export function home(save,stored,memory,route=position(memory)){
 const title=(route.loops?'Run '+(route.loops+1)+' · ':'')+levelLabel(route.node)+' · '+nameOf(route.node)
 const button=k=>'<button class="station s-'+(k==='endless'?'locker':k)+'" data-action="'+(k==='play'?'city':k)+'">'+slot(hints[k==='play'?'city':k][0])+'<span class="tag">'+(k==='play'&&route.started?'Continue':hints[k==='play'?'city':k][1])+(k==='play'?' <i>»</i>':'')+'</span></button>'
 return '<section class="title"><header class="brand"><h1 aria-label="Skydash">SKY<span>DASH</span></h1><div class="tagline">'+title+'</div></header>'+
 '<nav aria-label="Rooftop menu">'+['play','endless','guide','records','settings'].map(button).join('')+'</nav>'+
 '<button class="track" data-action="play">'+slot('clock')+'<strong>5 min shift</strong></button>'+
 '<div class="journeys"><button class="express" data-action="dispatch">'+slot('clock')+'<span>60s Escape　 /　 Daily</span></button></div>'+(!stored?'<div class="volatile">SESSION ONLY · Storage unavailable</div>':'')+'</section>'
}
export function makeFloating(models,finish,save){
 const canvas=document.getElementById('floating'),tip=document.getElementById('tooltip')
 const gpu=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
 gpu.setClearColor(0,0)
 const stage=new T.Scene(),cam=new T.OrthographicCamera(0,1,1,0,.01,2000)
 cam.position.set(0,0,900)
 const sun=new T.DirectionalLight(0xffefd4,2.55),rim=new T.DirectionalLight(0xa6e7ff,1.74)
 sun.position.set(-3,6,5);rim.position.set(5,1,-3)
 stage.add(new T.HemisphereLight(0xfffeef,0xacccff,2.25),sun,rim)
 const pool=new Map(),sizes={},seen=new Set()
 for(const [id,m] of Object.entries(models))if(id.startsWith('ui-')){
  const r=new T.Box3().setFromObject(m).getSize(new T.Vector3())
  sizes[id]=Math.max(r.x,r.y)
 }
 let entries=[],target=null,tapped=null,lastTime=0,page='',dirty=true,strength=0,W=0,H=0,hidden=false
 const root=document.getElementById('overlay')
 let stations=[]
 function layout(){
  stations=[]
  W=innerWidth;H=innerHeight
  cam.right=W;cam.top=H;cam.updateProjectionMatrix()
  if(page==='title'){
   for(const [k,p] of Object.entries(locations(W,H))){
    const b=root.querySelector('.s-'+k)
    if(b){stations.push({b,...p,dx:0,dy:0});b.style.left=p.x+'px';b.style.top=p.y+'px';b.style.setProperty('--d',p.size+'px')}
   }
  }
  dirty=true
 }
 function info(button){
  const k=button.dataset.action||button.dataset.control||button.querySelector('input')?.dataset.value
  const txt=button.innerText.trim()
  if(k==='city'&&txt.startsWith('Continue'))return ['resume','Continue','Pick up at your last saved point.']
  if(k==='accept'&&txt.startsWith('Retry'))return hints.retryPad
  if(k==='act'){
   const i=Number(button.dataset.kit??save.kit)
   return [kits[i],skills[i][0],skills[i][3]]
  }
  if(k==='play'&&['win','loss','pause'].includes(page))return ['restart','Restart','Start this course again.']
  if(k==='accept')return txt.toLowerCase().includes('leave')?['home','Leave run','Discard this run and return to the menu.']:['restart','Restart','Start again from the first roof.']
  if(k==='title'&&txt.toLowerCase()==='back')return ['back','Back','Return to the rooftop menu.']
  if(/^kit[0-4]$/.test(k)){
   const i=+k[3],s=skills[i]
   return [kits[i],s[0],s[3]+(save.xp<s[1]?' Unlock through timed runs.':i===1?'':' Cooldown '+s[2]+'s.')]
  }
  if(k?.startsWith('bind-'))return ['controls','Change key','Choose another key. Occupied keys swap places.']
  return hints[k]||['check','Select','Choose this option.']
 }
 function placeTip(el){
  const a=el.getBoundingClientRect(),block=el.classList.contains('station')
  const w=tip.offsetWidth,h=tip.offsetHeight,m=10
  let x=a.right+16,y=a.top+(a.height-h)/2,dir='right'
  if(block||x+w>W-m&&a.left<w+22){
   x=a.left+a.width/2-w/2;y=a.top-h-(block?22:14);dir='above'
   if(y<m){dir='below';y=(block?el.querySelector('.tag').getBoundingClientRect().bottom:a.bottom)+13}
  }else if(x+w>W-m){x=a.left-15-w;dir='left'}
  x=Math.max(m,Math.min(W-m-w,x));y=Math.max(m,Math.min(H-m-h,y))
  Object.assign(tip.style,{left:Math.round(x)+'px',top:Math.round(y)+'px'})
  tip.dataset.side=dir
 }
 function highlight(el){
  if(el===target)return
  if(target)target.classList.remove('lit')
  target=el;dirty=true
  if(!target){tip.hidden=true;return}
  const [,name,note]=info(el)
  el.classList.add('lit')
  if(page==='title'){tip.hidden=true;return}
  tip.hidden=false;tip.firstElementChild.textContent=name;tip.lastElementChild.textContent=note
  placeTip(el)
  if(!save.reduced)tip.animate([{opacity:0,transform:'translateY(6px) scale(.95)'},{opacity:1,transform:'none'}],{duration:150,easing:'ease-out'})
 }
 const owner=t=>t?.closest?.('[data-help]')
 document.addEventListener('pointerover',e=>{if(e.pointerType!=='touch'){const b=owner(e.target);if(b)highlight(b)}})
 document.addEventListener('pointerout',e=>{if(e.pointerType!=='touch'&&target===owner(e.target)&&owner(e.relatedTarget)!==target)highlight(null)})
 document.addEventListener('focusin',e=>{const el=owner(e.target);if(el&&e.target.matches(':focus-visible'))highlight(el)})
 document.addEventListener('focusout',e=>{if(owner(e.target)===target)highlight(null)})
 document.addEventListener('pointerdown',e=>{
  const b=owner(e.target)
  if(!b){tapped=null;highlight(null);return}
  if(!save.reduced)strength=.92
  if(e.pointerType==='touch'&&b.matches('.locker .wide')){
   if(tapped===b){tapped=null;highlight(null);return}
   tapped=b;highlight(b)
  }else tapped=null
 },true)
 document.addEventListener('click',e=>{
  const b=owner(e.target)
  if(b&&b===tapped&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation()}
 },true)
 document.addEventListener('keydown',e=>{
  if(e.code==='Escape'&&target&&page==='title'){target.blur();tapped=null;highlight(null);return}
  if(page!=='title'||!e.code.startsWith('Arrow'))return
  e.preventDefault()
  const names=['guide','endless','city','records','settings']
  const i=names.indexOf(document.activeElement?.dataset?.action)
  const button=root.querySelector('[data-action='+names[i<0?2:(i+(['ArrowUp','ArrowRight'].includes(e.code)?1:4))%5]+']')
  button.focus();highlight(button)
 })
 addEventListener('resize',()=>{layout();highlight(null)})
 document.addEventListener('scroll',()=>{dirty=true;highlight(null)},true)
 document.fonts.ready.then(()=>{dirty=true})
 function sync(next){
  page=next;tapped=null;highlight(null)
  const surface=next==='play'?document.getElementById('hud'):next==='arrival'?document.getElementById('arrive'):root
  if(surface===root&&next!=='title'){
   const sub=surface.querySelector('h2')
   const symbol={dispatch:'clock',pause:'pause',win:'trophy',loss:'rescue',records:'medal',confirm:'close',guide:'map',locker:'bolt',settings:'gear',pausedSettings:'gear'}[next]
   if(sub&&symbol)sub.insertAdjacentHTML('afterbegin',slot(symbol))
   if(next==='records')surface.querySelectorAll('.stats div').forEach((el,i)=>el.insertAdjacentHTML('afterbegin',slot(['trophy','clock','bolt','medal','rescue','shoe'][i])))
   if(next==='guide')surface.querySelectorAll('.guide p').forEach((el,i)=>el.insertAdjacentHTML('afterbegin',slot(['rescue','controls','jump','bolt','pause','map','clock'][i]??'map')))
  }
  for(const b of surface.querySelectorAll('button,label.option')){
   if(b.closest('.runTools,.itinerary'))continue
   const [id,name,note]=info(b)
   b.dataset.help=name;b.setAttribute('aria-description',note)
   if(!b.querySelector('.glyph'))b.insertAdjacentHTML('afterbegin',slot(id))
   else b.querySelector('.glyph').dataset.icon=id
   if(b.disabled)b.querySelector('.cost')?.insertAdjacentHTML('afterbegin',slot('lock'))
   if(b.classList.contains('selected'))b.querySelector('.cost')?.insertAdjacentHTML('afterbegin',slot('check'))
  }
  const used=new Map()
  entries.forEach(e=>e.mesh.visible=false)
  entries=Array.from(surface.querySelectorAll('.glyph')).map(el=>{
   const id='ui-'+el.dataset.icon
   const rank=used.get(id)||0;used.set(id,rank+1)
   const key=id+'-'+rank
   if(!pool.has(key)){
    const o=models[id].clone();o.name=id;o.children[0].onBeforeRender=()=>seen.add(id);stage.add(o);pool.set(key,o)
   }
   const mesh=pool.get(key);mesh.visible=true
   return {el,mesh,id,button:owner(el),v:0}
  })
  layout();canvas.hidden=false;hidden=false;lastTime=0;strength=0
  document.body.dataset.page=next
  paint(performance.now())
 }
 function paint(now){
  if(!dirty&&!target&&now>lastTime&&now-lastTime<32&&page!=='play'&&strength<.01)return
  const dt=lastTime?Math.max(0,Math.min(.1,(now-lastTime)/1000)):.016
  lastTime=now
  if(!dirty&&(save.reduced||(!target&&strength<.01&&(page==='play'||page==='arrival')&&entries.every(e=>!e.mesh.visible||e.v<.01))))return
  if(!W||!H)return
  if(page==='title'){
   const selected=stations.find(v=>v.b===target)
   for(const s of stations){
    const dx=selected?s.x-selected.x:0,dy=selected?s.y-selected.y:0
    const dist=Math.max(1,Math.hypot(dx,dy))
    const urge=selected&&!save.reduced?Math.min(s.size*.23,selected.size**2*.17/dist):0
    const clamp=(v,low,high)=>Math.min(Math.max(v,low),high)
    const pad=Math.max(s.size*.58,s.b.querySelector('.tag').offsetWidth*.54)
    const tx=clamp(dx*urge/dist,Math.min(0,pad-s.x),Math.max(0,W-pad-s.x))
    const ty=clamp(dy*urge/dist,-s.size*.061,s.size*.078)
    const k=save.reduced?1:1-Math.exp(-dt*13)
    s.dx+=(tx-s.dx)*k;s.dy+=(ty-s.dy)*k
   }
   for(const s of stations){
    const pos=Math.round(s.dx)+'px '+Math.round(s.dy)+'px'
    if(s.pos!==pos){s.b.style.translate=pos;s.pos=pos}
   }
  }
  const base=save.reduced?0:now*.001
  strength=save.reduced?0:strength*Math.exp(-dt*11)
  let l=W,t=H,r=0,b=0
  for(const [i,e]of entries.entries()){
   const a=e.el.getBoundingClientRect(),m=e.mesh
   const clip=e.el.closest('.modal section')
   if(!a.width||!a.height||a.bottom<=0||a.top>=H||clip&&(a.top<clip.getBoundingClientRect().top||a.bottom>clip.getBoundingClientRect().bottom)){m.visible=false;continue}
   m.visible=true
   const active=e.button&&e.button===target
   const home=e.button?.classList.contains('station')
   e.v+=((active?1:0)-e.v)*(save.reduced?1:1-Math.exp(-dt*15))
   const d=Math.min(a.width,a.height),ph=i*1.88+base*2.21
   const float=save.reduced||page==='play'||page==='arrival'?0:Math.sin(ph)*(home?.036:.023)
   const lift=save.reduced?0:e.v*(home?.091:.051)
   const size=d*(home?(e.id==='ui-shoe'?.912:.815):.91)*(1+e.v*(save.reduced?0:home?.232:.13))
   const x=a.left+a.width*.5,y=a.top+a.height*.5-d*(float+lift+(home?.021:0))
   m.position.set(x,H-y,0)
   const spin=save.reduced?0:e.v*.633+Math.sin(ph*.71)*.102
   m.rotation.set(.211+float,-.302+spin,e.id==='ui-shoe'?.104+e.v*.084:e.id==='ui-gear'?spin*.85:float*.94,'YXZ')
   m.scale.setScalar(size/sizes[e.id])
   l=Math.min(l,x-d*.83);t=Math.min(t,y-d*.83);r=Math.max(r,x+d*.83);b=Math.max(b,y+d*.83)
  }
  if(r===0){canvas.hidden=true;return}
  canvas.hidden=false
  l=Math.max(0,Math.floor(l));t=Math.max(0,Math.floor(t));r=Math.min(W,Math.ceil(r));b=Math.min(H,Math.ceil(b))
  const cw=r-l,ch=b-t
  // Keep the drawing buffer stable while icons bob and move the viewport instead.
  const hud=page==='play'||page==='arrival'
  const x0=hud&&entries.filter(e=>e.mesh.visible).length===1?l:0,y0=x0?t:0
  const width=x0?cw:W,height=x0?ch:H
  if(dirty||canvas.clientWidth!==width||canvas.clientHeight!==height){
   gpu.setPixelRatio(Math.min(devicePixelRatio,1.5));gpu.setSize(width,height,true)
  }
  canvas.style.left=x0+'px';canvas.style.top=y0+'px'
  cam.left=x0;cam.right=x0+width;cam.bottom=H-y0-height;cam.top=H-y0;cam.updateProjectionMatrix()
  const saved=[finish.viewport.value.x,finish.viewport.value.y,finish.impact.value,finish.contrast.value>1]
  finish.set(width,height,strength,save.contrast)
  const glyph=finish.inks.glyph
  glyph.uniforms.width.value=page==='title'?2.76:1.16
  gpu.render(stage,cam);finish.set(...saved)
  canvas.dataset.drawn=Array.from(seen).join(',');canvas.dataset.projection='orthographic'
  canvas.dataset.lift=(entries.find(e=>e.button&&e.button===target)?.v||0).toFixed(3)
  dirty=false
 }
 return {sync,paint}
}
