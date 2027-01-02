"""Replay real keydowns via the shipped City menu. Capture only the 3D layer for editorial clips."""
from preview import *
import base64, hashlib, json
from statistics import median
name,tape,start,end,stride=sys.argv[1:6]
width=int(sys.argv[6]) if len(sys.argv)>6 else 768
height=int(sys.argv[7]) if len(sys.argv)>7 else width*9//16
target=Path(os.getenv('TARGET','index.html')).resolve()
out=Path(os.getenv('FRAMES','../frames'))/name
out.mkdir(exist_ok=True,parents=True)
key=json.loads(Path(tape).read_text())
observe=Path('tests/profile.py').read_text().split('observe="""')[1].split('"""')[0]
setup=Path('tests/film45.py').read_text().split('setup="""')[1].split('"""')[0]
setup=setup.replace('keep?picture()','keep?picture(false)').replace('960',str(width)).replace('540',str(height))
# Optional editorial sampling. Advance every key and simulation interval, but defer
# GPU work on non-exported ticks. Pilot defaults to the full renderer.
if os.getenv('SPARSE'):
 setup=setup.replace('forward(when)', 'if(when>tick){const render=gpu.render;try{gpu.render=()=>{};forward(when)}finally{gpu.render=render}}')
errors=[];rows=[]
def save(file,data):(out/file).write_bytes(base64.b64decode(data))
def write():
 d={'build':hashlib.sha256(target.read_bytes()).hexdigest(),'tape':tape,'sparse':bool(os.getenv('SPARSE')),'frames':rows,'errors':errors}
 (out/'log.json').write_text(json.dumps(d))
with sync_playwright() as pw:
 b=browser(pw)
 p=b.new_page(viewport=dict(width=width,height=height));p.set_default_timeout(120000)
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:280]) if m.type=='error' else None)
 p.add_init_script(observe+';localStorage.setItem("skydash.v1",JSON.stringify({circuit:false,detail:3,shadows:false,distance:'+os.getenv('DIST','100')+'}))')
 p.goto(target.as_uri());p.wait_for_function('document.body.dataset.ready',polling=80);p.evaluate('document.fonts.ready')
 p.evaluate(setup,dict(node=key.get('node',0),moves=key['moves']))
 if os.getenv('ARRIVE'):
  for i in range(30):save(f'intro{i:03}.jpg',p.evaluate('arrival()'))
  p.evaluate('step(1200);step(0)')
 else:p.evaluate('step(2200);step(0)')
 marks=sorted(set(range(int(start),int(end)+1,int(stride)))|set(map(int,filter(bool,os.getenv('MARKS','').split(',')))))
 if os.getenv('DENSE'):
  marks=sorted(set(marks)|{n for row in os.environ['DENSE'].split(',') for n in range(*map(int,row.split(':')))})
 t=time.monotonic()
 for i in range(0,len(marks),5):
  vs=p.evaluate("""xs=>xs.map(k=>{const f=capture([k,true]);f.state.cam=[...eye.position.toArray(),...eye.quaternion.toArray(),eye.fov];return f})""",marks[i:i+5])
  for v in vs:
   s=v['state'];rows.append(s)
   save('%05d.jpg'%s['tick'],v['frame'])
  if i%30==0:
   write()
   print(name,len(rows),s['tick'],s['loc'],s['mode'],s['base'],round(time.monotonic()-t,1),flush=True)
 write()
 print('Complete',name,len(rows),s['loc'],s['safe'],s['ward'],s['mode'],median(q['calls'] for q in rows),median(q['tris'] for q in rows),errors,flush=True)
 b.close()
 assert not errors,errors
