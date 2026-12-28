from PIL import Image,ImageDraw,ImageFont
from pathlib import Path as P
import json,statistics
vs=['44','47','48']
def folder(m,v):return P('..',m+v)
def data(m,v):
 d,e=json.loads((folder(m,v)/'data.json').read_text());assert not e
 return {r['tick']//4:r for r in next(iter(d.values()))}
report={}
for m in ['heli','airport','escape']:
 a=[data(m,v) for v in vs]
 ix=sorted(set.intersection(*map(set,a)))
 diff={k:[i for i in ix if any(b[i][k]!=a[0][i][k] for b in a[1:])] for k in 'tick mode ward safe home line loc base pose ride district terrain cam'.split()}
 report[m]=dict(samples=len(ix),differences={k:j for k,j in diff.items() if j},medians={v:[statistics.median(b[i][k] for i in ix) for k in ['calls','tris']] for v,b in zip(vs,a)})
print(str(report)[:700])
P('proof/v48/replays.json').write_text(json.dumps(report,indent=2))
font=ImageFont.truetype('fonts/body.ttf',22)
def grid(name,rows):
 w,h=512,288
 out=Image.new('RGB',(3*(w+4)+4,48+(h+4)*len(rows)), '#0c1728');d=ImageDraw.Draw(out)
 for c,label in enumerate(['4.4   /   Open city','4.7   /   Full towers','4.8   /   Restored skyline']):
  x=4+(w+4)*c;d.text((x+10,9),label,'#bbff57' if c==2 else 'white',font)
  for r,(m,i) in enumerate(rows):
   y=48+r*(h+4);src=folder(m,vs[c])/f'{i:04}.jpg'
   if not src.exists():src=folder('focus',vs[c])/src.name
   im=Image.open(src);im.thumbnail((w,h));out.paste(im,(x+(w-im.width)//2,y))
   if c==0:
    t=f'{m.title()}   {i/15:.2f}s';d.rectangle((x,y+h-34,x+int(d.textlength(t,font))+22,y+h),'#0c1728');d.text((x+10,y+h-31),t,'white',font)
 out.save('../../out/Skydash-4.8-'+name+'.jpg',quality=94,subsampling=0)
 out.thumbnail((750,1800));out.save('../'+name+'.jpg',quality=90)
for j in range(3):grid('Grid'+str(j+1),[('escape',i*30) for i in range(10*j,10*j+10)])
grid('Highlights',[('airport',0),('heli',15),('heli',29),('heli',30),('heli',103),('escape',420)])
grid('Deck',[('escape',i) for i in [535,604,666,740]])
