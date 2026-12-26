"""Render the game's exact per-event Web Audio sample, then place stereo cues at simulation timestamps."""
from preview import *
import wave,base64,json,hashlib,math
import numpy as np
express='--escape' in sys.argv
routes=json.load(open('media/v21/escape.json' if express else 'proof/routes.json'))
program=Path('src/sound.mjs').read_text().replace('export function','function')
results={};rate=32000;cache={}
with sync_playwright() as pw:
 browser1=browser(pw);p=browser1.new_page()
 p.evaluate("()=>{"+program+";window.signal=sfx}")
 print('Audio context ready',flush=True)
 def sample(name,stage):
  if (name,stage) not in cache:
   block=p.evaluate("""async([rate,k,stage])=>{
    let context=new OfflineAudioContext(2,rate,rate)
    signal(context,{k,pan:0,stage},0,.75,true)
    let audio=await context.startRendering()
    const a=audio.getChannelData(0),u=new Uint8Array(a.buffer)
    let s=''
    for(let j=0;j<u.length;j+=8192)s+=String.fromCharCode(...u.subarray(j,j+8192))
    return btoa(s)
   }""",[rate,name,stage])
   cache[name,stage]=np.frombuffer(base64.b64decode(block),dtype='<f4')*math.sqrt(2)
  return cache[name,stage]
 for k,(start,end) in enumerate([(0,60)] if express else [(0,300),(15,24),(26,35),(24,33),(24,33)]):
  cues=[a for a in routes[k]['events'] if start<=a['at']<end]
  duration=end-start
  a=np.zeros((rate*duration,2),np.float32)
  for i,e in enumerate(cues):
   if i%120==0:print('Mix',k,i,len(cues),flush=True)
   stereo=(e['pan']*.81+1)*math.pi/4
   voice=sample(e['k'],e['stage']);offset=round((e['at']-start)*rate)
   n=min(len(a)-offset,len(voice))
   a[offset:offset+n,0]+=math.cos(stereo)*voice[:n]
   a[offset:offset+n,1]+=math.sin(stereo)*voice[:n]
  a*=min(2.55,.88/np.max(np.abs(a)))
  raw=(a*32767).astype('<i2').tobytes()
  assert len(a)==duration*rate and np.max(abs(a))<1 and np.any(a[:,0]!=a[:,1])
  with wave.open(('media/v21/sound%d.wav' if express else 'media/sound%d.wav')%k,'wb') as w:
   w.setnchannels(2);w.setsampwidth(2);w.setframerate(rate);w.writeframes(raw)
  hit=sum(np.max(abs(a[int((c['at']-start)*rate):int((c['at']-start+.024)*rate)]))>.001 for c in cues)
  result=dict(firstSecond=start,duration=duration,eventCount=len(cues),onset24ms=int(hit),peak=float(np.max(abs(a))),rms=float(np.sqrt(np.mean(a*a))),panned=int(sum(1 for c in cues if abs(c['pan'])>.12)))
  print(k,result,flush=True);results[k]=result
 # The first fixed sample after the 52% impact point of the 2.1-second camera entry.
 entry=np.zeros((rate*2,2),dtype='<f4')
 j=round(math.ceil(.52*2.1*12)*rate/12)
 drop=sample('drop',0)[:len(entry)-j,None]
 entry[j:j+len(drop)]=drop*1.8
 with wave.open('media/v21/entry.wav' if express else 'media/entry.wav','wb') as w:
  w.setnchannels(2);w.setsampwidth(2);w.setframerate(rate);w.writeframes((entry*32767).astype('<i2').tobytes())
 browser1.close()
Path('proof/v21/escape-audio.json' if express else 'proof/audio.json').write_text(json.dumps(dict(candidate=json.load(open('proof/candidate.json'))['game'],sfxSource=hashlib.sha256(Path('src/sound.mjs').read_bytes()).hexdigest(),rate=rate,results=results),indent=2))
