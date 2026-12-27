import signal from './signal.json' with {type:'json'}

// A single low-resolution atlas shared by panels, buttons and the exit sweep.
// Input is delegated, sampled once per existing render tick, and quantized.
export function makeSignalUI(layer,cut){
 const cfg=signal.ui,[w,h]=cfg.panel,{pink,cyan,lime}=cfg.palette
 const root=document.documentElement,css=root.style
 const atlas=document.createElement('canvas')
 atlas.width=w*cfg.steps;atlas.height=h
 const c=atlas.getContext('2d')
 for(const [i,spans] of cfg.frames.entries()){
  c.save();c.translate(i*w,0);c.beginPath();c.rect(0,0,w,h);c.clip()
  for(const [x,y,width,height,index] of spans){
   c.fillStyle=[cyan,pink,lime][index];c.fillRect(x,y,width,height)
  }
  c.restore()
 }
 for(const [name,value] of Object.entries(cfg.palette))css.setProperty('--sd-'+name,value)
 css.setProperty('--strip','url('+atlas.toDataURL()+')')
 css.setProperty('--tile',w+'px '+h+'px')
 css.setProperty('--atlas',atlas.width+'px '+h+'px')
 css.setProperty('--stroke',cfg.border+'px')
 root.dataset.signal=w+'x'+h
 let pointer,frame=-1,selected,oldX,oldY,leaving
 const aim=e=>{
  const el=e.target.closest?.('button,label.option')
  if(el)pointer={el,x:e.clientX,y:e.clientY}
 }
 for(const event of ['pointerdown','pointermove'])document.addEventListener(event,aim,{passive:true,capture:true})
 const host=document.createElement('div')
 host.id='outgoing';host.inert=true;host.setAttribute('aria-hidden','true')
 // The outgoing snapshot must never compete with live controls or selectors.
 host.hidden=true
 const shadow=host.attachShadow({mode:'closed'})
 shadow.append(document.querySelector('style').cloneNode(true))
 document.body.append(host)
 function stop(){
  leaving?.cancel();leaving=null;host.hidden=true;shadow.querySelector('.layer')?.remove()
  cut.getAnimations().forEach(a=>a.cancel())
 }
 function leave(reduced){
  stop()
  if(reduced)return
  const timing={duration:cfg.exitMs,easing:'steps(12,end)'}
  if(!layer.hidden){
   const copy=layer.cloneNode(true)
   copy.classList.add('same')
   shadow.append(copy);host.hidden=false
   if(copy.firstElementChild)copy.firstElementChild.scrollTop=layer.firstElementChild.scrollTop
   leaving=host.animate([
    {opacity:1,transform:'none',filter:'none'},
    {opacity:.95,transform:'translate(4px,4vh)',filter:'drop-shadow(-4px 0 '+cyan+') drop-shadow(4px 2px '+pink+')',offset:.24},
    {opacity:.66,transform:'translate(-6px,35vh) skewX(-3deg)',filter:'drop-shadow(-11px 0 '+pink+') drop-shadow(9px 3px '+cyan+')',offset:.55},
    {opacity:0,transform:'translateY(105vh)',filter:'none'}
   ],{...timing,fill:'forwards'})
   const animation=leaving
   animation.onfinish=()=>{
    copy.remove()
    if(animation===leaving){host.hidden=true;animation.cancel();leaving=null}
   }
  }
  cut.animate([{transform:'translateY(-105%)',opacity:0},{transform:'translateY(26vh)',opacity:.85,offset:.36},{transform:'translateY(108vh)',opacity:0}],timing)
 }
 function update(now,reduced){
  if(reduced){if(leaving||!cut.hidden)stop();cut.hidden=true;pointer=null;return}
  cut.hidden=false
  if(!layer.hidden){
   const f=Math.floor(now/120)%cfg.steps
   if(f!==frame){
    frame=f
    layer.style.setProperty('--phase',(-w*f)+'px')
    layer.style.setProperty('--edge',f===5?pink:f===6?lime:cyan)
   }
  }
  if(!pointer)return
  const {el,x,y}=pointer;pointer=null
  if(!el.isConnected)return
  const box=el.getBoundingClientRect()
  const quant=(v,n)=>Math.min(n-1,Math.max(0,Math.floor(v*n)))
  const px=quant((x-box.left)/box.width,w),py=quant((y-box.top)/box.height,h)
  if(selected===el&&oldX===px&&oldY===py)return
  selected=el;oldX=px;oldY=py
  el.style.setProperty('--mx',Math.round(100*px/(w-1))+'%')
  el.style.setProperty('--my',Math.round(100*py/(h-1))+'%')
  el.style.setProperty('--split',((px-w/2)>>2)+'px')
 }
 return {leave,update}
}
