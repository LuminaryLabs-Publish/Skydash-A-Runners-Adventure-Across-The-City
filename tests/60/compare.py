import hashlib,sys,json
from PIL import Image,ImageChops
from pathlib import Path
left,right=map(Path,sys.argv[1:3])
frames=[]
for a in sorted(left.glob('[0-9]*.jpg')):
 b=right/a.name
 diff=ImageChops.difference(Image.open(a),Image.open(b))
 frames.append(dict(frame=a.stem,peak=max(mx for mn,mx in diff.getextrema()),bbox=diff.getbbox()))
assert len(frames)>0
Path('proof/v60/pixels.json').write_text(json.dumps(frames,indent=2))
print('Frames',len(frames),'peak',max(r['peak'] for r in frames))
assert all(r['bbox'] is None for r in frames)
