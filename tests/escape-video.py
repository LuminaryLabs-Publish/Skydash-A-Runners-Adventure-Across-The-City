"""Encode a continuous 60s browser capture. Presentation time is separate from hardware timing."""
from pathlib import Path
from PIL import Image,ImageStat
import hashlib,json,subprocess
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def read(p):return json.loads(Path(p).read_text())
dst=Path('proof/v21')
candidate=read('proof/candidate.json')['game']
assert sha('index.html')==candidate==read(dst/'escape-audio.json')['candidate']
assert sha('src/sound.mjs')==read(dst/'escape-audio.json')['sfxSource']
frames=Path('media/v21/film')
source=sorted(frames.glob('*.jpg'))
assert len(source)==720
sizes=set();hashes=[]
for i,p in enumerate(source):
 assert p.name==f'{i:04d}.jpg'
 with Image.open(p) as im:
  sizes.add(im.size)
  if i%12==0:
   im.thumbnail((96,54));assert ImageStat.Stat(im.convert('L')).stddev[0]>15,(i,'empty frame')
 hashes.append(sha(p))
assert sizes=={(960,540)} and len(set(hashes))>710
path='Skydash-Sky-Escape.mp4'
subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate','12','-i',str(frames/'%04d.jpg'),'-i','media/v21/sound0.wav','-c:v','libx264','-threads','3','-preset','veryfast','-crf','19','-vf','fps=24,format=yuv420p','-c:a','aac','-b:a','128k','-t','60','-movflags','+faststart',path],check=True)
probe=json.loads(subprocess.check_output(['ffprobe','-loglevel','error','-show_streams','-show_format','-of','json',path]))
v,a=probe['streams']
assert v['codec_name']=='h264' and a['codec_name']=='aac' and a['channels']==2
assert int(v['nb_frames'])==1440 and float(probe['format']['duration'])==60.0
subprocess.run(['ffmpeg','-v','error','-xerror','-threads','2','-i',path,'-f','null','-'],check=True)
data=dict(build=candidate,digest=sha(path),sourceFrames=720,seconds=60,captureFps=12,playbackFps=24,unique=len(set(hashes)),width=v['width'],height=v['height'],audio=a['codec_name'],channels=a['channels'],capture='Full uninterrupted Sky Escape. DOM commands, stepped browser time, game effects placed using their simulation times, two displayed frames per sample.')
print(data)
(dst/'video.json').write_text(json.dumps(data,indent=2))
