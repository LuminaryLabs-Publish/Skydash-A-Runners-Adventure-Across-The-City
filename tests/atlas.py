"""Crop in-play samples at projected mesh bounds using a secondary mesh ID pass through the Three.js observation interface."""
from preview import *
from record import act, routes, game, digest
import hashlib,base64,json,io
from PIL import Image,ImageFont,ImageDraw
def get(n):return json.loads(Path('proof/'+n+'.json').read_text())
meta=get('catalog')
assert len(meta)==200 and digest==get('play-4')['sha256'] and (set(meta)|set(get('expansion-catalog'))|{'gear-0'})==set(get('play-4')['drawn'])
# All five selections came from an earned loadout in the completed six-shift test.
watch="""window.__THREE_DEVTOOLS__=new EventTarget()
__THREE_DEVTOOLS__.addEventListener('observe',e=>{
 const s=e.detail
 if(!s.isScene)return
 const after=s.onAfterRender
 s.onAfterRender=function(r,s,c,...args){if(c.isPerspectiveCamera){window.stage=s;window.eye=c;window.gpu=r}return after.call(this,r,s,c,...args)}
})
let clock=0,jobs=[],counter=0
performance.now=()=>clock
requestAnimationFrame=cb=>{jobs.push(cb);return ++counter}
window.step=ms=>{clock+=ms;const q=jobs;jobs=[];q.forEach(cb=>cb(clock))}
"""
probe="""([ids])=>{
 const allowed=new Set(ids)
 let best={},last='',tick=0
 const buf=document.createElement('canvas');buf.width=154;buf.height=120
 const ctx=buf.getContext('2d',{alpha:false,willReadFrequently:true})
 window.review=([k,t,move,collect])=>{
  step((t-tick)*1000/60);tick=t
  if(move){
    const [n,now,taps]=move
    const key=(type,k)=>window.dispatchEvent(new KeyboardEvent(type,{bubbles:true,code:({w:'KeyW',s:'KeyS',d:'KeyD',a:'KeyA',j:'Space',e:'KeyE',c:'KeyC'})[k]}))
    for(const c of last)if(!now.includes(c))key('keyup',c)
    for(const c of now)if(!last.includes(c))key('keydown',c)
    last=now
    for(const c of taps){key('keydown',c);key('keyup',c)}
  }
  if(!collect)return
  const W=view.width,H=view.height
  if(!window.tap){
   let mat
   stage.traverse(m=>{if(m.material?.isMeshBasicMaterial)mat=m.material})
   const index=new Map(ids.map((n,i)=>[n,i+1]))
   const palette=[null,...ids].map((name,n)=>{
    const a=mat.clone()
    a.vertexColors=false;a.map=null;a.alphaMap=null;a.transparent=false;a.opacity=1
    a.fog=false;a.toneMapped=false;a.depthWrite=true;a.depthTest=true;a.wireframe=false
    a.color.setHex(((16+32*(n&7))<<16)|((16+32*(n>>3&7))<<8)|(16+32*(n>>6&7)))
    a.needsUpdate=true
    return a
   })
   const original=document.createElement('canvas'),mask=document.createElement('canvas')
   original.width=mask.width=W;original.height=mask.height=H
   const oc=original.getContext('2d',{willReadFrequently:true}),mc=mask.getContext('2d',{willReadFrequently:true})
   window.tap={index,palette,oc,mc,original}
  }
  const {index,palette,oc,mc,original}=tap
  oc.drawImage(view,0,0)
  // The optional diagnostic pass assigns IDs at the original depth. Restore all state immediately.
  const stash=[],hidden=[],bg=stage.background
  stage.traverseVisible(m=>{
   if(m.isSprite||m.material?.transparent){m.visible=false;hidden.push(m);return}
   if(!m.isMesh)return
   let p=m.parent
   while(p&&!index.has(p.name))p=p.parent
   stash.push([m,m.material])
   m.material=palette[p?index.get(p.name):0]
  })
  try{
    stage.background=bg.clone().setHex(0)
    gpu.render(stage,eye)
    mc.drawImage(view,0,0)
  }finally{
   for(const [m,a] of stash)m.material=a
   for(const m of hidden)m.visible=true
   stage.background=bg
  }
  const rgb=mc.getImageData(0,0,W,H).data,bounds=[]
  for(let y=0,j=0;y<H;y++){
   for(let x=0;x<W;x++,j+=4){
    const n=(rgb[j]>>5)|((rgb[j+1]>>5)<<3)|((rgb[j+2]>>5)<<6)
    if(!n||n>ids.length)continue
    const a=bounds[n]??=[x,y,x,y,0]
    if(x<a[0])a[0]=x
    if(x>a[2])a[2]=x
    a[3]=y;a[4]++
   }
  }
  bounds.forEach(([l,u,r,b,px],n)=>{
   const name=ids[n-1],w=r-l+1,h=b-u+1,fill=px/(w*h)
   if(px<4)return
   const score=Math.sqrt(px)*(fill**.5)*((l===0||u===0||r===W-1||b===H-1)?.74:1)
   if(best[name]&&score<best[name].score*1.03)return
   const tw=Math.min(W,H*154/120,Math.max(w*1.2,h*154/120*1.2,48)),th=tw*120/154
   const tx=Math.max(0,Math.min(W-tw,l+w/2-tw/2)),ty=Math.max(0,Math.min(H-th,u+h/2-th/2))
   ctx.drawImage(original,tx,ty,tw,th,0,0,154,120)
   best[name]={score,pixels:px,kit:k,tick:t,rect:[tx,ty,tw,th].map(Math.round),jpg:buf.toDataURL('image/jpeg',.94).split(',')[1]}
  })
  return Object.keys(best).length
 }
 window.samples=()=>best
}"""
images={};samples={}
with sync_playwright() as pw:
 b=browser(pw)
 for k in range(5):
  p=b.new_page(viewport={'width':800,'height':450})
  p.add_init_script(watch+'\nlocalStorage.setItem("skydash.v1",JSON.stringify('+json.dumps(dict(get('play-4')['saved'],detail=3))+'))')
  p.goto(game.resolve().as_uri());p.wait_for_function('document.body.dataset.ready',polling=40);p.evaluate('step(0)')
  act(p,'locker');act(p,'kit'+str(k));act(p,'play')
  p.evaluate(probe,[[n for n in meta if n not in samples]])
  commands={n[0]:n for n in routes[k]['moves']}
  limit=18000 if k==0 else 240
  for tick in sorted(set(range(0,limit,45 if not k else 15))|{t for t in commands if t<limit}):
   n=p.evaluate('q=>review(q)',[k,tick,commands.get(tick),tick%(45 if not k else 15)==0])
   if tick%1800==0:print('Route',k,tick,n,flush=True)
   if k==0 and tick>=17820 and n==192:break
   if k and tick>=180 and n and n>=len(meta)-len(samples):break
  for name,a in p.evaluate('samples()').items():
   images[name]=Image.open(io.BytesIO(base64.b64decode(a.pop('jpg'))))
   samples[name]=a
  p.close()
 b.close()
print(len(samples),'in play. Missing',sorted(set(meta)-samples.keys()),flush=True)
fonts='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
font=ImageFont.truetype(fonts,12)
for fam in dict.fromkeys(a['family'] for a in meta.values()):
 ids=[n for n in meta if meta[n]['family']==fam]
 cols=5 if len(ids)<=35 else (8 if fam=='roofs' else 10)
 sheet=Image.new('RGB',(cols*160,((len(ids)+cols-1)//cols)*152),'#0d1830');d=ImageDraw.Draw(sheet)
 for j,name in enumerate(ids):
  x=j%cols*160+3;y=j//cols*152+3
  if name in images:sheet.paste(images[name],(x,y))
  d.text((x+3,y+126),name.upper(),fill='#d3f76c',font=font)
  if name in samples:d.text((x+151,y+126),str(int(samples[name]['tick']/60))+'s',fill='#b2c3e3',font=font,anchor='ra')
 sheet.save('proof/inplay-'+fam+'.jpg',quality=93)
Path('proof/inplay.json').write_text(json.dumps({'game':digest,'samples':samples},indent=2))
