"""Measure matched timed frames before and after Signal. Pass the original 2.2 HTML path."""
from preview import *
import hashlib,json,statistics
digest=lambda path:hashlib.sha256(path.read_bytes()).hexdigest()
paths=[Path(sys.argv[1]),Path('index.html')]
assert digest(paths[0])==json.loads(Path('spine.json').read_text())['v22']['candidate']
assert digest(paths[1])==json.loads(Path('proof/candidate.json').read_text())['game']
dst=Path('proof/v23')
dst.mkdir(exist_ok=True)
method='Shared software browser, DPR 1, 390x844 touch viewport. Paired timed-route steps at 24 Hz with alternating first submission. Elapsed wall time includes synchronous readback. Impact samples include the first shader draw.'
report=dict(before=digest(paths[0]),build=digest(paths[1]),method=method)
observe=Path('tests/profile.py').read_text().split('observe="""')[1].split('"""')[0]
observe+="""
localStorage.setItem('skydash.v1',JSON.stringify({sound:false,detail:3}))
const proto=WebGL2RenderingContext.prototype,originalCopy=proto.copyTexSubImage2D
let copies=0
proto.copyTexSubImage2D=function(...args){
 if(this.canvas.id==='view')copies++
 return originalCopy.apply(this,args)
}
window.take=ms=>{
 const last=Number(view.dataset.frames)
 copies=0
 const [wall,calls,triangles,w,h,line,time]=draw(ms)
 if(Number(view.dataset.frames)!==last+1)throw Error('Skipped draw')
 return {wall,calls,triangles,w,h,line,time,copies}
}
"""
with sync_playwright() as pw:
 b=browser(pw);report['browser']=b.version
 errors=[];pages=[]
 for path in paths:
  p=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' else None)
  p.add_init_script(observe)
  p.goto(path.resolve().as_uri(),timeout=180000)
  p.wait_for_function("document.body.dataset.ready==='true'",polling=50,timeout=180000)
  p.evaluate("""step(600);document.querySelector('[data-action=play]').click()
  if(!arrive.hidden)document.querySelector('[data-action=skip]').click()
  document.getAnimations().forEach(a=>a.finish());step(0);step(0)""")
  p.keyboard.down('w');p.evaluate('take(900)')
  pages.append(p)
 def measure(label,steps,expected):
  samples=[[],[]]
  for i,ms in enumerate(steps):
   for j in (i%2,1-i%2):samples[j].append(pages[j].evaluate('dt=>take(dt)',ms))
   a,c=[v[-1] for v in samples]
   assert all(a[k]==c[k] for k in ['w','h','line','time']),(a,c)
   assert c['copies']==expected and a['copies']==0,(label,a,c)
   assert c['calls']==a['calls']+expected and c['triangles']==a['triangles']+2*expected,(label,a,c)
  result={}
  for key,values in zip(['before','after'],samples):
   times=[r['wall'] for r in values]
   result[key]=dict(fps=round(1000/statistics.mean(times),2),medianMs=round(statistics.median(times),2),frames=values)
  report[label]=result
  print('PASS',label,[v['fps'] for v in result.values()],'additional draws and copies per frame',expected,flush=True)
 measure('running',[1000/24]*12,0)
 measure('impact',[241]+[1000/24]*8,1)
 for p in pages:p.keyboard.up('w')
 measure('recovered',[940]+[1000/24]*3,0)
 assert not errors,errors
 b.close()
(dst/'cost.json').write_text(json.dumps(report,indent=2)+'\n')
