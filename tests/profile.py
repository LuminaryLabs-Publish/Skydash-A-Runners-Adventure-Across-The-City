"""Profile identical inputs. Wall time includes readback. The separate perf test uses unmodified RAF."""
from preview import *
import hashlib,json,statistics,math
tag=sys.argv[1]
path=Path(sys.argv[2] if len(sys.argv)>2 else 'index.html')
dst=Path('proof/mobile');dst.mkdir(exist_ok=True)
digest=hashlib.sha256(path.read_bytes()).hexdigest()
out=dict(build=digest,method='60 Hz input clock, CPU wall time including one synchronous pixel read per rendered view frame, touch, DPR 1')
observe="""const nativeNow=performance.now.bind(performance)
let clock=0,jobs=[],num=0
performance.now=()=>clock
window.requestAnimationFrame=f=>{jobs.push(f);return ++num}
window.step=ms=>{clock+=ms;let q=jobs;jobs=[];q.forEach(f=>f(clock))}
window.__THREE_DEVTOOLS__=new EventTarget()
__THREE_DEVTOOLS__.addEventListener('observe',({detail:s})=>{
 if(!s.isScene)return
 const old=s.onAfterRender
 s.onAfterRender=function(r,s,c,...args){if(c.isPerspectiveCamera){window.gpu=r;window.eye=c;window.stage=s}return old.call(this,r,s,c,...args)}
})
window.draw=ms=>{
 const gl=view.getContext('webgl2'),px=new Uint8Array(4)
 const t=nativeNow()
 step(ms);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
 return [nativeNow()-t,gpu.info.render.calls,gpu.info.render.triangles,view.width,view.height,ink.dataset.line,ink.dataset.clock]
}"""
with sync_playwright() as pw:
 b=browser(pw);p=b.new_page(viewport={'width':390,'height':844},has_touch=True,device_scale_factor=1)
 errors=[];p.on('pageerror',lambda x:errors.append(str(x)))
 p.on('console',lambda m:errors.append(m.text[:1700]) if m.type=='error' else None)
 p.add_init_script(observe)
 p.goto(path.resolve().as_uri());p.wait_for_function('document.body.dataset.ready',polling=50,timeout=90000)
 def step(t):p.evaluate('n=>step(n)',t)
 def click(k):p.evaluate('k=>document.querySelector("[data-action="+k+"]").click()',k)
 def still(name):
  p.evaluate("document.getAnimations().forEach(a=>a.finish())")
  p.screenshot(path=str(dst/(tag+'-'+name+'.jpg')),type='jpeg',quality=94)
 def record(name,values):
  dt=[v[0] for v in values];states=[v[-2:] for v in values]
  out[name]=dict(samples=len(dt),fps=round(1000/statistics.mean(dt),2),medianMs=round(statistics.median(dt),2),p95Ms=round(sorted(dt)[math.ceil(len(dt)*.95)-1],2),calls=round(statistics.mean(v[1] for v in values),1),triangles=round(statistics.mean(v[2] for v in values)),buffers=sorted(set('%dx%d'%(v[3],v[4]) for v in values)),timeline=states)
  print(name,{k:v for k,v in out[name].items() if k!='timeline'},flush=True)
  (dst/(tag+'.json')).write_text(json.dumps(out,indent=2))
 step(600);still('title')
 for name,w,h in [('portrait',390,844),('landscape',844,390)]:
  p.set_viewport_size({'width':w,'height':h});p.evaluate("dispatchEvent(new Event('resize'));step(0)")
  click('play')
  if p.locator('#arrive').is_visible():click('skip')
  step(0);step(0);step(0);still(name)
  p.keyboard.down('w');p.keyboard.down('d')
  values=[]
  for j in range(32):
   if j==9:p.keyboard.press('Space')
   if j==25:p.keyboard.up('d');p.keyboard.press('Space')
   values.append(p.evaluate('t=>draw(t)',1000/18))
   if j==23:still(name+'-wall')
  p.keyboard.up('w');assert not errors,errors;record(name,values)
  assert int(values[-1][-2])>0 and not errors,errors
  click('pause');click('title');click('accept');step(0)
 b.close()
