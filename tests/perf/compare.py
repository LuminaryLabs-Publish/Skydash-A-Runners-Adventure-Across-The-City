"""Replay actual 6.0 keyboard input on paired builds, compare unscaled, lossless WebGL pixels."""
from preview import *
from pathlib import Path
import json,hashlib,base64,io
from PIL import Image
import numpy as np
import statistics as stats
def sha(b):return hashlib.sha256(b).hexdigest()
observe=Path('tests/profile.py').read_text().split('observe="""')[1].split('"""')[0]
setup=Path('tests/film45.py').read_text().split('setup="""')[1].split('"""')[0]
# No artificial fast-forward for measured frames. Advance every intervening key, including turn inputs.
setup=setup.replace('forward(when)', 'if(when>tick){const render=gpu.render;try{gpu.render=()=>{};forward(when)}finally{gpu.render=render}}')
tape=json.loads(Path('.agent/skydash-kit/reports/ward-0-corner.json').read_bytes())
short=[0,28,90,360,520,594,630,840]
long=[0,20,58,90,149,240,360,416,484,510,532,576,594,601,612,624,630,648,682,698,717,756,797,840,960,1072,1400,1704,2236,2664,3180,3804,4392,4674,4790,4830]
cases={'quick':(640,360,2,80,False,short),'high':(800,450,3,100,False,long),'medium':(640,360,2,80,False,long),
 'portrait':(390,844,0,100,False,short),'low':(844,390,1,85,False,short),'shadow':(640,360,3,100,True,short)}
work=Path(os.getenv('PERF_CAPTURE','../fidelity'))
def one(f,case,base):
 w,h,tier,ceiling,shadows,marks=cases[case]
 dest=work/sha(f.read_bytes())/case
 if base and (dest/'state.json').exists():return dest
 dest.mkdir(parents=True,exist_ok=True)
 errors=[];states=[]
 with sync_playwright() as pw:
  b=browser(pw);p=b.new_page(viewport=dict(width=w,height=h),has_touch=case in ('portrait','low'));p.set_default_timeout(135000)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda e:errors.append(e.text[:420]) if e.type=='error' else None)
  p.add_init_script(observe+';localStorage.setItem("skydash.v1",JSON.stringify('+json.dumps(dict(detail=tier,scale=ceiling,shadows=shadows,sound=False,distance=100))+'))')
  p.goto(f.resolve().as_uri());p.wait_for_function('document.body.dataset.ready==="true"',polling=60)
  p.evaluate('document.fonts.ready')
  p.evaluate(setup,dict(node=tape.get('node',0),moves=tape['moves']))
  p.evaluate('step(2200);step(0)')
  print(case,f,flush=True)
  for tick in marks:
   v=p.evaluate("""tick=>{const state=capture([tick,false]).state;
     return {state,frame:view.toDataURL('image/png').split(',')[1],eye:[...eye.position.toArray(),...eye.quaternion.toArray(),eye.fov],buffer:[view.width,view.height],tier:view.dataset.tier,shadow:gpu.shadowMap.enabled}}""",tick)
   (dest/(str(tick)+'.png')).write_bytes(base64.b64decode(v.pop('frame')))
   states.append(v)
   assert not errors,errors
  b.close()
 (dest/'state.json').write_text(json.dumps(states))
 return dest
def compare(a,b,case):
 l=json.loads((a/'state.json').read_bytes());r=json.loads((b/'state.json').read_bytes())
 rows=[]
 for left,right in zip(l,r,strict=True):
  tick=left['state']['tick']
  for k in ('eye','buffer','tier','shadow'):assert left[k]==right[k],(tick,k,left[k],right[k])
  keys=('mode','ward','safe','line','loc','base','pose','ride','district')
  for key in keys:assert left['state'][key]==right['state'][key],(tick,key)
  def raw(d):return np.asarray(Image.open(d/(str(tick)+'.png')).convert('RGBA'))
  x,y=raw(a),raw(b);diff=np.abs(x.astype(int)-y)
  rows.append(dict(tick=tick,buffer=left['buffer'],tier=left['tier'],shadows=left['shadow'],before=sha(x.tobytes()),after=sha(y.tobytes()),changed=int((diff.max(axis=2)>0).sum()),peak=int(diff.max()),pixels=x.shape[0]*x.shape[1],state=right['state']))
 summary=dict(frames=len(rows),changed=sum(v['changed'] for v in rows),peak=max(v['peak'] for v in rows),pixels=sum(v['pixels'] for v in rows))
 print(case,summary,flush=True)
 Path('proof/perf/pixels-'+case+'.json').write_text(json.dumps(dict(original=a.parent.name,build=b.parent.name,summary=summary,frames=rows),indent=1))
 return summary
if __name__=='__main__':
 for case in sys.argv[3:]:
  a=one(Path(sys.argv[1]),case,True)
  b=one(Path(sys.argv[2]),case,False)
  s=compare(a,b,case)
  if s['changed'] and not os.getenv('DETAIL'):raise AssertionError(s)
