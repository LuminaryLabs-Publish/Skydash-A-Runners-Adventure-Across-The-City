from pathlib import Path as P
import hashlib,json,subprocess as sp,re
from PIL import Image,ImageDraw,ImageFont
bank=P('../../video53/bank')
dest=P('proof/v53')
frames=Image.new('RGB',(960,326),'#0f1e32')
report=[]
def execute(args):return sp.check_output(args,stderr=sp.STDOUT)
for row,name in enumerate(['towers','airport']):
 record=json.loads((dest/(name+'-reel.json')).read_text())
 p=bank/record['name']
 assert hashlib.sha256(p.read_bytes()).hexdigest()==record['sha256']
 streams=json.loads(execute(['ffprobe','-v','error','-show_streams','-of','json',str(p)]))['streams']
 video,audio=streams
 assert video['codec_name']=='h264' and audio['codec_name']=='aac' and audio['channels']==2 and int(video['nb_frames'])==240
 assert float(video['duration'])==8 and abs(float(audio['duration'])-8)<.05
 log=execute(['ffmpeg','-threads','1','-i',str(p),'-af','volumedetect','-f','null','-']).decode()
 levels={k:float(re.search(k+r'_volume: (-?[0-9.]+) dB',log)[1]) for k in ['mean','max']}
 assert -44<levels['mean']<0
 report.append(dict(file=p.name,width=video['width'],height=video['height'],duration=8,frames=240,levels=levels,hash=record['sha256'],track=record['track']))
 for k,sec in enumerate([.4,2.2,4.1,6.8]):
  pic=execute(['ffmpeg','-v','error','-threads','1','-ss',str(sec),'-i',str(p),'-frames:v','1','-vf','scale=240:135','-pix_fmt','rgb24','-f','rawvideo','-'])
  frames.paste(Image.frombytes('RGB',(240,135),pic),(240*k,163*row+25))
 ImageDraw.Draw(frames).text((10,163*row+4),p.stem.replace('-',' '),font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14),fill='#cdff44')
print(report)
frames.save(dest/'clips.jpg',quality=91)
(dest/'media.json').write_text(json.dumps(report,indent=2))
