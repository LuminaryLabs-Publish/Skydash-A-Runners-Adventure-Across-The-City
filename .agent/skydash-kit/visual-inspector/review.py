"""Validate a recording against the native tape. Store a contact sheet and metrics."""
from pathlib import Path as P
import json,hashlib,statistics as st,sys,math
from PIL import Image,ImageStat
from grid52 import grid
reports=P('.agent/skydash-kit/reports')
read=lambda p:json.loads(p.read_bytes())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def review(name,end):
 f=P('../frames')/name
 v=read(f/'log.json')
 assert v['build']==sha(P('index.html')) and not v['errors']
 tape=P(v['tape'])
 coords=read(tape.with_name(tape.stem+'-events.json'))['poses']
 frames=v['frames']
 assert frames[-1]['tick']>=end
 peaks=[]; hashes=set()
 for x in frames:
  tick=x['tick']
  assert x['mode']=='play' and x['calls']>0 and x['tris']>0 and all(map(math.isfinite,x['cam']))
  if tick<len(coords):peaks.append(max(abs(a-b)for a,b in zip(map(float,x['loc'].split(',')),coords[tick])))
  shot=f/('%05d.jpg'%tick);hashes.add(sha(shot))
  with Image.open(shot) as g:
   assert min(ImageStat.Stat(g.resize((64,36))).stddev)>9
 assert len(hashes)==len(frames) and max(peaks)<.25,(len(hashes),len(frames),max(peaks))
 meta=dict(build=v['build'],name=name,inputs=sha(tape),frames=len(frames),maxPositionError=max(peaks),renderer=frames[0]['graphics'],
           costs={k:{'median':st.median(x[k]for x in frames),'max':max(x[k]for x in frames)}for k in ('tris','calls','geoms','tex')})
 (reports/(name+'-capture.json')).write_text(json.dumps(v,indent=1))
 (reports/(name+'-costs.json')).write_text(json.dumps(meta,indent=2))
 print(meta)
 return frames
if __name__=='__main__':
 name=sys.argv[1]
 frames=review(name,int(sys.argv[2]))
 picks=[x['tick']for x in frames if x['tick']%120==0]
 if name=='central':
  assert any(x['pose']=='wall'for x in frames)
  picks=[0,120,240,360,480,594,600,612,630,720,840,960]
 grid(reports/(name+'.jpg'),'6.0   /   '+name.upper(),[(name,t)for t in picks],3,336)
