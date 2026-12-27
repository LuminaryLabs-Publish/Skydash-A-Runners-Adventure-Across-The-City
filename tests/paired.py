"""Paired, alternating software WebGL runs. A and B take turns on each input.
Run after npm run build. Supply the baseline index.html as the first argument.
"""
from preview import *
from PIL import Image,ImageChops,ImageStat
import hashlib,json,math,statistics
version='v31' if '--v31' in sys.argv else 'v30'
upgrade='--'+version in sys.argv
dst=Path('proof/'+version if upgrade else 'proof/v22');dst.mkdir(exist_ok=True)
city='--city' in sys.argv
if city:
 assert upgrade and version=='v31'
 dst=dst/'city'
 dst.mkdir(exist_ok=True)
digest=lambda path:hashlib.sha256(path.read_bytes()).hexdigest()
paths=[Path(sys.argv[1]),Path('index.html')]
assert digest(paths[0])==(json.load(open('spine.json'))[version]['baselineHtml'] if upgrade else '10990d3d702d647dec4d4d969b1a8a2ef994ba93678ec251e6ea92e1deb3072d')
assert digest(paths[1])==json.load(open('proof/candidate.json'))['game']
report=dict(before=digest(paths[0]),after=digest(paths[1]),method='Alternating first draw per input. 32 samples per build per orientation. Identical touch viewport, DPR 1, 18 Hz input delivery, 60 Hz fixed simulation, readPixels wall time, forced SwiftShader, audio disabled on both builds. No phone data.',runs={},images={})
report['mode']='Endless district one, seed 1234' if city else 'Five-minute shift'
observe=Path('tests/profile.py').read_text().split('observe="""')[1].split('"""')[0]
observe+="""
localStorage.setItem("skydash.v1",JSON.stringify({sound:false}))
window.keys=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
window.sample=i=>{
 if(i===0){keys('KeyW',true);keys('KeyD',true)}
 if(i===25)keys('KeyD',false)
 if(i===9||i===25){keys('Space',true);keys('Space',false)}
 const last=Number(view.dataset.frames)
 const d=draw(1000/18)
 if(+view.dataset.frames!==last+1)throw Error('Skipped world submission')
 return d
}
"""
def stats(rows):
 dt=[r[0] for r in rows]
 return dict(fps=round(1000/statistics.mean(dt),2),p50ms=round(statistics.median(dt),2),p95ms=round(sorted(dt)[math.ceil(.95*len(dt))-1],2),draws=round(statistics.mean(r[1] for r in rows),1),triangles=round(statistics.mean(r[2] for r in rows)),rawMs=[round(t,2) for t in dt])
def save(name):
 for tag,page in zip(['a','b'],pages):
  page.evaluate("document.getAnimations().forEach(a=>a.finish())")
  page.screenshot(path=str(dst/(tag+'-'+name+'.png')),timeout=120000)
 a,b=[Image.open(dst/(p+'-'+name+'.png')).convert('RGB') for p in ['a','b']]
 delta=ImageChops.difference(a,b)
 stat=ImageStat.Stat(delta)
 mae=sum(stat.mean)/3
 red,green,blue=delta.split()
 large=sum(ImageChops.lighter(ImageChops.lighter(red,green),blue).histogram()[9:])
 frac=large/(a.width*a.height)
 report['images'][name]=dict(size=a.size,meanAbsoluteChannelError=round(mae,6),fractionWithErrorAbove8=round(frac,7),peak=max(q[1] for q in stat.extrema))
 print(name,report['images'][name],flush=True)
 if upgrade:
  # The upgraded art, course camera and layout intentionally differ. Check rendered content and input parity.
  for frame in (a,b):assert min(ImageStat.Stat(frame).stddev)>16
 else:assert mae<.2 and frac<.002,(name,mae,frac)
with sync_playwright() as pw:
 b=browser(pw);report['browser']=b.version
 pages=[];errors=[]
 for path in paths:
  p=b.new_page(viewport={'width':390,'height':844},has_touch=True,device_scale_factor=1)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text[:550]) if m.type=='error' else None)
  p.add_init_script(observe);p.goto(path.resolve().as_uri(),timeout=120000)
  p.wait_for_function("document.body.dataset.ready",polling=50,timeout=180000)
  assert not errors,errors
  p.evaluate('active=>{window.useCity=active;step(600)}',city);pages.append(p)
 save('title')
 for name,w,h in [('portrait',390,844),('landscape',844,390)]:
  for p in pages:
   p.set_viewport_size({'width':w,'height':h})
   p.evaluate("""dispatchEvent(new Event('resize'));step(0)
    const rand=Math.random
    const action=window.useCity?'endless':'play'
    if(window.useCity)Math.random=()=>1234/4294967296
    try{document.querySelector('[data-action='+action+']').click()}finally{Math.random=rand}
    if(!arrive.hidden)document.querySelector('[data-action=skip]').click()
    step(0);step(0);step(0)""")
  save(name)
  rows=[[],[]]
  for i in range(32):
   for j in [i%2,1-i%2]:
    rows[j].append(pages[j].evaluate('i=>sample(i)',i))
   assert all(r[-1][3:5]==[w,h] for r in rows)
   if city:assert all(r[-1][-1].endswith('m') for r in rows)
   else:assert rows[0][-1][5:]==rows[1][-1][5:]
   # Compare identical inputs. Changes in the course layout can change the point of contact.
   if i==23:save(name+'-wall')
  assert all(int(r[-1][-2])>0 for r in rows) and not errors,errors
  a,c=map(stats,rows)
  report['runs'][name]=dict(before=a,after=c,triangleReductionPct=round(100*(1-c['triangles']/a['triangles']),1),drawReductionPct=round(100*(1-c['draws']/a['draws']),1))
  if not upgrade:assert c['triangles']<a['triangles']*.8 and c['draws']<a['draws']
  print(name,a['fps'],c['fps'],a['triangles'],c['triangles'],flush=True)
  (dst/'paired.json').write_text(json.dumps(report,indent=2)+'\n')
  for p in pages:
   p.evaluate("""keys('KeyW',false);for(const k of ['pause','title','accept'])document.querySelector('[data-action='+k+']').click();step(0)""")
 b.close()
