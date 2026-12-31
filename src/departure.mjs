// Runs inline before the model payload is parsed. Coordinates are derived
// from the same authored box rig used for Blaze in the game.
;(()=>{
 const rig=/*blaze*/,screen=document.getElementById('departure'),c=screen.getContext('2d')
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches,origin=performance.now()
 function runner(x,y,scale,t,air){
  c.save();c.translate(x,y);c.scale(scale,scale)
  function part(name,x,y,angle){
   c.save();c.translate(x,y);c.rotate(angle)
   for(const [color,u,v,w,a,b,d,q=0,r=0,s=0,k=1] of rig[name]){
    c.save();c.translate(w+u*.47,-v);c.rotate(2*Math.atan2(q,k))
    c.strokeStyle='#0c1a39';c.lineWidth=.026
    if(b>.12)c.strokeRect(-d*.5,-b*.5,d+a*.2,b)
    c.fillStyle='#'+color;c.fillRect(-d*.5,-b*.5,d+a*.2,b)
    c.fillStyle='#fff4';c.fillRect(-d*.5,-b*.5,d+a*.2,Math.min(.032,b*.2))
    c.restore()
   }
   c.restore()
  }
  const phase=Math.sin(t*6*Math.PI),lean=.09+.11*air
  const limb=(leg,side)=>{
   const f=side==='R'?1:-1
   const a=(leg?.91:-.98)*f*(phase*(1-air)+air)
   const pivot=leg?.414:.329,x=leg?0:.19,y=leg?-.75:-1.26
   part((leg?'Leg':'Arm')+side,x,y,a)
   part((leg?'Knee':'Elbow')+side,x-Math.sin(a)*pivot,y+Math.cos(a)*pivot,a+(leg?.72-.49*Math.cos(t*6*Math.PI)*f:-1.24))
  }
  limb(false,'R');limb(true,'R');part('body',0,0,lean);part('Head',.19,-1.32,.037)
  limb(true,'L');limb(false,'L');c.restore()
 }
 function draw(now){
  if(!screen.isConnected)return
  const t=still?.92:(now-origin)/1000
  const h=540,w=Math.max(290,h*innerWidth/innerHeight),px=Math.min(2,1600/w)
  if(screen.width!==Math.round(w*px)||screen.height!==Math.round(h*px)){screen.width=Math.round(w*px);screen.height=Math.round(h*px)}
  c.setTransform(px,0,0,px,0,0)
  const sky=c.createLinearGradient(0,0,0,h)
  sky.addColorStop(0,'#122957');sky.addColorStop(.55,'#418ab5');sky.addColorStop(.79,'#ffc789');sky.addColorStop(1,'#ef7851')
  c.fillStyle=sky;c.fillRect(0,0,w,h)
  c.fillStyle='#ffedba';c.beginPath();c.arc(w*.72,261,61,0,Math.PI*2);c.fill()
  const rect=(color,...r)=>{c.fillStyle=color;c.fillRect(...r)}
  for(let layer=0;layer<3;layer++){
   const width=[34,62,104][layer],rate=[6,22,53][layer],k=t*rate/width
   for(let i=Math.floor(k)-1;i<=k+w/width+1;i++){
    const x=(i-k)*width,p=(i*127+34931)%37,y=205+layer*49+p*3.5
    const wall=['#6b9ab0','#36688c','#1a3b65'][layer]
    rect(wall,x,y,width*.94,h-y);rect(wall,x+6,y-10,width*.61,16)
    if(p%3===0)rect(wall,x+12,y-46,2,44)
    rect('#08152e44',x,y,width*.21,h-y)
    if(layer)for(let j=0;j<7;j++)for(let u=1;u<5;u++)rect((p+3*u+j)%9===0?'#ffcf87':'#80e6ff42',x+u*width*.17,y+10+j*16,width*.11,7)
   }
  }
  const at=w*.435,cycle=t%2,air=Math.max(0,1-((cycle-1)/.43)**2)
  for(let i=-2;i<2+w/378;i++){
   const x=at+378*i-189*cycle-137
   rect('#102040',x,398,274,148);rect('#54e4e4',x,398,274,7);rect('#88a8bb',x,406,274,5)
   for(let k=0;k<6;k++)rect(k===3?'#f89a55':'#29527b',x+16+42*k,424,32,46)
   for(let k=0;k<3;k++)rect('#edbc5b',x+246+8*k,412,5,8)
  }
  runner(at,394-air*106-4*Math.abs(Math.sin(6*Math.PI*t)),48,t,air)
  if(!still)requestAnimationFrame(draw)
 }
 draw(origin)
})()
