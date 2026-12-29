"""Contact sheet of actual WebGL captures with route and time outside the picture."""
from pathlib import Path as P
from PIL import Image,ImageDraw,ImageFont
import os,sys,math,json
def font(sz,bold=False):
 return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if bold else '')+'.ttf',sz)
def grid(file,title,choices,n=3,w=360):
 h=w*9//16;pad=10;gap=9;top=52
 canvas=Image.new('RGB',(2*pad+n*w+(n-1)*gap,top+math.ceil(len(choices)/n)*(h+34)+5),'#101e32')
 pen=ImageDraw.Draw(canvas)
 pen.text((pad+4,12),'SKYDASH   /   '+title,fill='#d8ff45',font=font(20,True))
 for i,(source,mark) in enumerate(choices):
  folder=P('../frames')/source
  rows=json.loads((folder/'log.json').read_text())['frames']
  hit=min(rows,key=lambda q:abs(q['tick']-mark))
  frame=Image.open(folder/('%05d.jpg'%hit['tick']))
  x=pad+(i%n)*(w+gap);y=top+(i//n)*(h+34)
  frame.thumbnail((w,h),Image.Resampling.LANCZOS)
  canvas.paste(frame,(x+(w-frame.width)//2,y+(h-frame.height)//2))
  t=hit['tick']/60
  pos=float(hit['loc'].split(',')[2])
  label=hit['pose'] if hit['pose'] in ['wall','jump'] else hit['base'] or 'start'
  source={'towers':'5.3','airport':'AIR','original':'5.2'}.get(source,source.upper())
  label={'stepRoof':'rise','slim':'roof','escape':'stairs'}.get(label,label)
  pen.text((x+4,y+h+5),f'{source}    {t:.2f}s   /   {pos:.1f}m   /   {label}',fill='#c9eeff',font=font(13,True))
 canvas.save(file,quality=92)
if __name__=='__main__':
 file,title,n,w=sys.argv[1:5]
 choices=[]
 for arg in sys.argv[5:]:
  name,marks=arg.split(':')
  choices.extend((name,int(x)) for x in marks.split(','))
 grid(file,title,choices,int(n),int(w))
