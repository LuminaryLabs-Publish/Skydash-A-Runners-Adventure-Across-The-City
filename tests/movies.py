"""Encode only frames and sound generated from the pinned candidate."""
import json,sys,hashlib,subprocess,wave,os
from pathlib import Path
import numpy as np
from PIL import Image
from io import BytesIO
root=Path('media')
def load(name):return json.loads(Path('proof/'+name+'.json').read_text())
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
candidate=load('candidate')['game']
assert candidate==sha('index.html')==load('audio')['candidate']
def call(*args):subprocess.run(['ffmpeg','-loglevel','error','-y',*args],check=True)
def encode(source,sound,out,filters='',length=300):
 args=['-framerate','12','-i',source,'-i',sound,'-map','0:v:0','-map','1:a:0','-t',str(length),'-fps_mode','cfr','-vf',filters+'fps=24,format=yuv420p','-threads','4','-c:v','libx264','-preset','veryfast','-crf','20' if length==60 else '21','-c:a','aac','-ar','48000','-b:a','128k','-af','volume=1.13,alimiter=limit=0.94:level=false:latency=true','-movflags','+faststart',out]
 call(*args)
def validate(out,length,label):
 meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=index,codec_name,duration,nb_frames,width,height,channels,sample_rate:format=duration,size','-of','json',out]))
 v,a=meta['streams']
 assert v['codec_name']=='h264' and a['codec_name']=='aac' and int(a['channels'])==2
 assert abs(float(v['duration'])-length)<.01 and abs(float(a['duration'])-length)<.03 and int(v['nb_frames'])==length*24
 samples=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',out,'-vn','-ac','2','-ar','12000','-f','f32le','pipe:1']),dtype=np.float32).reshape(-1,2)
 peak=float(np.max(np.abs(samples)));rms=float(np.sqrt(np.mean(samples*samples)))
 assert .03<peak<1 and rms>.002 and np.any(samples[:,0]!=samples[:,1])
 # Decode the whole movie and take a frame from each section.
 times=([1,3.5,8,12.5,17,21,28,34,40,45.1,53,58] if length==60 else [1,7,13,39,66,106,133,148,166,207,267,296])
 select='+'.join('eq(n\\,%d)'%round(t*24) for t in times)
 call('-i',out,'-an','-vf','select='+select+',scale=368:207,tile=3x4','-frames:v','1','-q:v','2','proof/'+label+'-frames.jpg')
 meta.update(build=candidate,digest=sha(out),audioPeak=peak,audioRMS=rms,sampleTimes=times)
 Path('proof/'+label+'.json').write_text(json.dumps(meta,indent=2))
 print('Verified',out,meta['format'],peak,rms,flush=True)
def full():
 assert load('play-0')['sha256']==candidate and load('play-0')['samples']==3600
 assert len(list(Path('media/0').glob('*.jpg')))==3600
 out='Skydash-Full-Run.mp4'
 encode('media/0/%04d.jpg','media/sound0.wav',out)
 validate(out,300,'uncut')
def reel():
 # Source, start in original shift, duration in seconds, editorial caption.
 seq=[
  ('intro',0,2,''),('entry',0,2,''),(0,0,5,'WALL RUN   /   KICK'),(0,9,5,'WATCH YOUR TAIL'),
  (0,15,5,'01    AIR DASH'),(1,16,6,'02    DOUBLE JUMP'),
  (2,27,6,'03    SLOW MOTION'),(3,25.5,6,'04    GRAPPLE'),(4,24.5,6,'05    SHOCKWAVE'),
  (0,125,7,'LEAD THE LINE'),(0,284,7,'FINAL MINUTE   /   2X POINTS'),('result-0',0,3,'')]
 assert sum(r[2] for r in seq)==60
 assert load("menus")["build"]==candidate
 for j in range(5):assert load('play-'+str(j))['sha256']==candidate
 start=[0,15,26,24,24];rate=32000
 # The numeric sequence and its matching wave come from the same game clock.
 audio=[];pos=0;labels=[];folder=root/'reel';folder.mkdir(exist_ok=True)
 for k,t,d,text in seq:
  if isinstance(k,int):
   with wave.open('media/sound'+str(k)+'.wav','rb') as w:
    w.setpos(round((t-start[k])*rate))
    pcm=np.frombuffer(w.readframes(d*rate),dtype='<i2').reshape(-1,2).copy()
   assert len(pcm)==d*rate
   f=np.linspace(0,1,192)[:,None]
   pcm[:192]=pcm[:192]*f;pcm[-192:]=pcm[-192:]*f[::-1]
  elif k=='entry':
   with wave.open('media/entry.wav','rb') as w:pcm=np.frombuffer(w.readframes(d*rate),dtype='<i2').reshape(-1,2)
  else:pcm=np.zeros((d*rate,2),dtype='<i2')
  audio.append(pcm.tobytes())
  for j in range(12*d):
   source=(root/str(k)/('%04d.jpg'%(int(t*12)+j)) if isinstance(k,int) or k=='entry' else Path('proof/'+k+'.jpg'))
   assert source.exists() and Image.open(source).size==(800,450),source
   target=folder/('%04d.jpg'%(pos*12+j))
   target.write_bytes(source.read_bytes())
  if text:
   enable="enable='gte(t,"+str(pos)+")*lt(t,"+str(pos+d)+")'"
   width=min(550,72+int(len(text)*16.3))
   labels+=['drawbox=x=28:y=628:w='+str(width)+':h=62:color=0x0b1834@0.92:t=fill:'+enable,'drawbox=x=28:y=628:w=6:h=62:color=0xcaff45:t=fill:'+enable,
            "drawtext=fontfile=fonts/display.ttf:text='"+text+"':fontcolor=0xf8fefa:fontsize=32:x=50:y=643:"+enable]
  pos+=d
 with wave.open('media/reel.wav','wb') as w:
  w.setnchannels(2);w.setsampwidth(2);w.setframerate(rate);w.writeframes(b''.join(audio))
 Path('proof/edits.json').write_text(json.dumps(seq,indent=2))
 out='Skydash-Showcase.mp4'
 encode('media/reel/%04d.jpg','media/reel.wav',out,'scale=1280:720:flags=lanczos,'+','.join(labels)+',',60)
 validate(out,60,'showcase')
if __name__=='__main__':
 if 'full' in sys.argv:full()
 if 'reel' in sys.argv:reel()


