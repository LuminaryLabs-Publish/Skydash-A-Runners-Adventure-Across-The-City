"""Two eight-second edits using native playback cues, the game score and studio artwork."""
from preview import *
import json, subprocess as sp, math, wave, base64, hashlib
import numpy as np
from PIL import Image,ImageDraw
dest=Path('../../video53/bank')
dest.mkdir(exist_ok=True,parents=True)
root=Path('../frames')
logo=Path(os.environ.get('BULB','../../video53/bulb.png'))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(logo)=='905190b92eca0d778ee4510b9b0b7e273ceb54ac8bfaae859365f81fa51122b8'
build=sha(Path('index.html'))
width,height=1280,720
rate=48000
fps=30
cuts={
 'towers':('Central-Wall-Kick','ward-0-corner',[(440,740)],1.65,1),
 'airport':('Airport-Right-Fork','ward-2-east',[(116,416)],4.3,5)
}
def read(p):return json.loads(p.read_text())
def mix(folder,cues,duration):
 program=Path('src/sound.mjs').read_text().replace('export function','function')
 with sync_playwright() as pw:
  b=browser(pw);p=b.new_page()
  p.evaluate("()=>{"+program+";window.signal=sfx}")
  arr=p.evaluate("""async({cues,rate,duration})=>{
   const out=new OfflineAudioContext(2,duration*rate,rate)
   for(const e of cues)signal(out,{k:e.k,pan:e.pan,stage:0},e.time,e.gain,true)
   const clip=await out.startRendering(),a=clip.getChannelData(0),b=clip.getChannelData(1),ab=new Int16Array(a.length*2)
   for(let i=0;i<a.length;i++){ab[i*2]=Math.round(Math.max(-1,Math.min(1,a[i]))*32767);ab[i*2+1]=Math.round(Math.max(-1,Math.min(1,b[i]))*32767)}
   const v=new Uint8Array(ab.buffer);let parts=[]
   for(let i=0;i<v.length;i+=8190)parts.push(btoa(String.fromCharCode(...v.subarray(i,i+8190))))
   return parts
  }""",dict(cues=cues,rate=rate,duration=duration))
  b.close()
 with wave.open(str(folder/'fx.wav'),'wb') as out:
  out.setparams((2,2,rate,0,'NONE','NONE'));out.writeframes(b''.join(base64.b64decode(x) for x in arr))
def finish(g,t):
 # Gold radial bloom, converging streaks and full original transparent artwork.
 if t<0:return g
 fade=min(1,t*7);v=min(1,t*2.45)
 cx=width/2;cy=height/2
 pulse=1.12*math.exp(-4.5*t)+.42
 small=np.array([[[8,18,39]]],np.float32)+np.array([[[240,148,28]]],np.float32)*glow*pulse
 f=Image.fromarray(np.clip(small,0,255).astype('uint8')).resize((width,height),Image.Resampling.BILINEAR)
 d=ImageDraw.Draw(f)
 for i in range(57):
  ang=i*2.399963
  radius=70+(i*41%401)*(1.18-.34*math.exp(-v*4))+120*math.sqrt(v)
  size=1+(i%19==0)*3+(i%4==1)
  x=math.cos(ang);y=math.sin(ang)
  c=(250,183,41) if i%3 else (133,246,205)
  d.line([cx+x*radius,cy+y*radius,cx+x*(radius+(1-v)*145+size),cy+y*(radius+(1-v)*145+size)],fill=c,width=size)
 h=round((.42+.58*(1-(1-v)**3)+.12*math.sin(v*3.1415))*height*.64)
 badge=mark.resize((round(h*mark.width/mark.height),h),Image.Resampling.LANCZOS)
 f.paste(badge,((width-badge.width)//2,(height-h)//2),badge)
 return Image.blend(g,f,fade)
y,x=np.ogrid[-1:1:180j,-1.78:1.78:320j]
glow=np.exp(-(x*x+y*y)*3.65)[:,:,None]
mark=Image.open(logo).convert('RGBA')
def make(name):
 label,tape,ranges,seek,cue=cuts[name]
 music=Path('soundtrack')/f'{cue}.mp3'
 folder=root/name
 log=read(folder/'log.json')
 assert log['build']==build and not log['errors']
 info=read(Path('.agent/skydash-kit/reports')/(tape+'-events.json'))
 positions=info['poses']
 samples={q['tick']:q for q in log['frames']}
 files=[root/'towers'/f'intro{k:03}.jpg' for k in range(30)]
 assert read(root/'towers'/'log.json')['build']==build
 ed=[dict(source='arrival',first=0,end=30)]
 cues=[dict(time=.03,k='boost',gain=1.19,pan=.12),dict(time=.96,k='drop',gain=.78,pan=0)]
 points=[];dist=[]
 for a,b in ranges:
  now=len(files)
  for j in range(a,b,4):
   q=samples[j]
   assert q['mode']=='play'
   err=max(abs(float(c)-v) for c,v in zip(q['loc'].split(','),positions[j]))
   dist.append(err)
   p=folder/f'{j:05}.jpg'
   files.extend([p,p]);points.append(p)
  for tick,k,pan in info['events']:
   if a<=tick<b:cues.append(dict(time=now/fps+(tick-a)/60,k=k,gain=1.18,pan=pan))
  ed.append(dict(source=name,first=now,end=len(files),startTick=a,endTick=b))
 assert max(dist)<.25,(name,max(dist))
 assert len(set(sha(f) for f in points))==len(points)
 start=len(files);ed.append(dict(source='bulb',first=start,end=240))
 cues+=[dict(time=start/fps,k='spring',pan=0,gain=1.25),dict(time=start/fps+.16,k='reward',pan=0,gain=1.15)]
 mix(folder,cues,8)
 files+=[files[-1]]*(240-start)
 result=dest/('Skydash-5.3-'+label+'.mp4')
 tmp=folder/'reel.mp4'
 ff=['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y','-threads','1','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r','30','-i','pipe:0','-ss',str(seek),'-t','8','-i',str(music),'-i',str(folder/'fx.wav'),'-filter_complex','[1:a]volume=.78,afade=in:st=0:d=0.12,afade=out:st=7.31:d=.69[m];[m][2:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95:level=0:latency=1[out]'.replace('d=.69','d=0.69'),'-map','0:v','-map','[out]','-c:v','libx264','-crf','16','-preset','veryfast','-threads','2','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',str(tmp)]
 process=sp.Popen(ff,stdin=sp.PIPE);prev=None
 for i,f in enumerate(files):
  if prev!=f:
   prev=f;frame=Image.open(f).convert('RGB').resize((width,height),Image.Resampling.LANCZOS)
  pic=finish(frame,(i-start)/30)
  if i>233:pic=Image.blend(pic,Image.new('RGB',pic.size,(6,13,23)),(i-233)/7)
  process.stdin.write(pic.tobytes())
 process.stdin.close();assert process.wait()==0
 sp.run(['ffmpeg','-v','error','-xerror','-threads','2','-i',str(tmp),'-f','null','-'],check=True)
 tmp.replace(result)
 out=dict(name=result.name,build=build,sha256=sha(result),source=tape,score=sha(music),track=str(music),offset=seek,logo=sha(logo),events=len(cues),maxPoseDelta=max(dist),uniqueFrames=len(points),edit=ed)
 Path('proof/v53/'+name+'-reel.json').write_text(json.dumps(out,indent=2));print(name,out['sha256'],len(cues),max(dist),flush=True)
for name in sys.argv[1:] or cuts:make(name)
