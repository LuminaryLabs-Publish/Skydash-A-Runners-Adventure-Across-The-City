"""Sixty seconds of the shipped game, including the whole match on a controlled clock.
Capture menu and entry as browser frames. Composite game, HUD and the pause glyph during the run.
"""
from preview import *
from record import routes,digest
import base64,json,subprocess,time,wave
from pathlib import Path
FPS=12
folder=Path('media/showcase')
folder.mkdir(exist_ok=True,parents=True)
n=0
route=routes[0]
cues=[]
started=time.time()
def tick(dt=1000/FPS):p.evaluate('n=>step(n)',dt)
def finish():p.evaluate('document.getAnimations().forEach(a=>a.finish());step(0)')
def frame(data=None):
 global n
 if data is None:data=p.screenshot(type='jpeg',quality=92)
 (folder/('%04d.jpg'%n)).write_bytes(data)
 n+=1
 if n%12==0:print('Captured',n//12,'s',round(time.time()-started,1),'elapsed',flush=True)
def hold(count):
 for _ in range(count):tick();frame()
def hover(css,count):
 p.evaluate('s=>document.querySelector(s).scrollIntoView({block:"nearest"})',css)
 finish();box=p.locator(css).first.bounding_box()
 p.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
 hold(count)
def click(k):
 cues.append([n/FPS,'select',0,0])
 p.evaluate('k=>document.querySelector("[data-action="+k+"]").click()',k)
 p.mouse.move(2,2);finish()
def entrance():
 cues.append([n/FPS+1.1,'drop',0,0])
 hold(25);tick(2100-25*1000/FPS+.01)
 assert p.evaluate("document.body.dataset.page")=='play'
with sync_playwright() as pw:
 b=browser(pw);p=openpage(b,True,896,504);errs=[]
 p.on('pageerror',lambda e:errs.append(str(e)))
 tick(680);finish();hold(9)
 hover('.s-guide',18);hover('.s-records',15);hover('.s-locker',14);click('locker')
 hover('[data-action=kit2]',19);click('title')
 hover('.s-settings',14);click('settings');hover('[data-action=shadows]',15);click('back')
 hover('.s-play',15);click('play');entrance()
 assert n==144,n
 p.evaluate("""()=>{const can=document.createElement('canvas');can.width=view.width;can.height=view.height;
 const ctx=can.getContext('2d',{alpha:false,willReadFrequently:true})
 const hud=document.createElement('canvas')
 hud.width=can.width;hud.height=can.height
 const plate=hud.getContext('2d'),button=document.querySelector('#pause')
 window.dispatchEvent(new Event('resize'));step(0)
 const icon=floating.getBoundingClientRect(),r=button.getBoundingClientRect(),css=getComputedStyle(button)
 plate.fillStyle=css.backgroundColor;plate.beginPath();plate.roundRect(r.left,r.top,r.width,r.height,parseFloat(css.borderRadius));plate.fill()
 plate.drawImage(floating,icon.left,icon.top,icon.width,icon.height)
 let last='',tick=0
 window.visit=([n,move,cap])=>{
   step((n-tick)*1000/60);tick=n
   if(move){
    const [t,now,taps]=move
    const key=(type,k)=>window.dispatchEvent(new KeyboardEvent(type,{bubbles:true,code:({w:'KeyW',s:'KeyS',d:'KeyD',a:'KeyA',j:'Space',e:'KeyE',c:'KeyC'})[k]}))
    for(const k of last)if(!now.includes(k))key('keyup',k)
    for(const k of now)if(!last.includes(k))key('keydown',k)
    last=now
    for(const k of taps){key('keydown',k);key('keyup',k)}
   }
   let jpg=''
   if(cap){ctx.drawImage(view,0,0,can.width,can.height);ctx.drawImage(ink,0,0,can.width,can.height);ctx.drawImage(hud,0,0);jpg=can.toDataURL('image/jpeg',.917).split(',')[1]}
   return [ink.dataset.safe,ink.dataset.line,ink.dataset.clock,jpg]
 }
}""")

 cmds={c[0]:c for c in route['moves']}
 checks={t:(count,crew) for t,count,crew,score in route['checks']}
 frames=set(range(0,240,5))|{round(240+i*(18000-240)/480) for i in range(480)}
 assert len(frames)==528
 for t in sorted(frames|set(cmds)|set(checks)|{18000}):
  safe,crew,clock,jpg=p.evaluate('a=>visit(a)',[t,cmds.get(t),t in frames])
  if t in checks:assert checks[t]==(int(safe),int(crew)),(t,safe,crew)
  if t in frames:frame(base64.b64decode(jpg))
 for k in 'wasd':p.keyboard.up(k)
 assert n==672 and 'CITY SAFE' in p.locator('body').inner_text() and int(safe)==route['outcome']['safe']
 finish();hold(22);click('play');entrance();frame()
 assert n==720 and not errs and p.evaluate("ink.dataset.clock==='05:00' && ink.dataset.safe==='0'")
 for ev in route['events']:
  at=ev['at']
  if at>4 and ev['k'] not in ['crash','bank','ability0','warning','win']:continue
  cues.append([12+at if at<=4 else 16+(at-4)/7.4,ev['k'],ev['stage'],ev['pan']])
 # Re-render the game's own isolated action effects against the time-compressed timeline.
 signal=Path('src/sound.mjs').read_text().replace('export function','function')
 p.evaluate('()=>{'+signal+';window.signal=sfx}')
 p.evaluate("""async cues=>{
  const ctx=new OfflineAudioContext(2,60*32000,32000)
  for(const [at,k,stage,pan] of cues)signal(ctx,{k,stage,pan},at,.87,true)
  const mix=await ctx.startRendering(),a=mix.getChannelData(0),b=mix.getChannelData(1)
  let peak=.36
  for(let i=0;i<a.length;i++)peak=Math.max(peak,Math.abs(a[i]),Math.abs(b[i]))
  const pcm=new Int16Array(a.length*2)
  for(let i=0;i<a.length;i++){pcm[i*2]=a[i]*28000/peak;pcm[i*2+1]=b[i]*28000/peak}
  window.bytes=new Uint8Array(pcm.buffer)
 }""",cues)
 with wave.open('media/showcase.wav','wb') as w:
  w.setnchannels(2);w.setsampwidth(2);w.setframerate(32000)
  for i in range(0,60*32000*4,262144):
   data=p.evaluate("""i=>{let s='';for(let j=i;j<i+262144;j+=8192)s+=String.fromCharCode(...bytes.subarray(j,j+8192));return btoa(s)}""",i)
   w.writeframesraw(base64.b64decode(data))
 b.close()
video='Skydash-UI-Playthrough.mp4'
subprocess.run(['ffmpeg','-v','error','-y','-framerate','12','-i',str(folder/'%04d.jpg'),'-i','media/showcase.wav','-c:v','libx264','-threads','4','-vf','fps=24,format=yuv420p','-crf','18','-c:a','aac','-b:a','144k','-movflags','+faststart','-t','60',video],check=True)
meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json','-show_entries','stream=codec_name,width,height,channels,nb_frames,duration',video]))['streams']
assert len(meta)==2 and all(abs(float(stream['duration'])-60)<.02 for stream in meta)
Path('proof/showcase.json').write_text(json.dumps(dict(build=digest,sourceFrames=n,frameRate=12,seconds=60,checks=len(checks),result=route['outcome'],restart=True,cues=len(cues),streams=meta,timeline=['0–12 menu and entrance','12–16 first four seconds','16–56 rest of shift at 7.4x','56–60 results and restart']),indent=2))
print(meta)

