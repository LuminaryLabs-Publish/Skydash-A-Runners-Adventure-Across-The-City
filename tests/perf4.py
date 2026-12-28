"""Unmodified requestAnimationFrame timings. This measures a fixed starting viewpoint."""
from preview import *
import hashlib,json,statistics
def measure(b,path,width,height):
 p=b.new_page(viewport={'width':width,'height':height},has_touch=True)
 p.set_default_timeout(130000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(path.resolve().as_uri())
 p.wait_for_function('document.body.dataset.ready',polling=60)
 p.evaluate("""()=>{
 const act=k=>document.querySelector('[data-action="'+k+'"]').click()
 act('city');act('launchCity');if(!arrive.hidden)act('skip')
 }""")
 p.wait_for_function("Number(view.dataset.frames)>3",polling=150)
 d=p.context.new_cdp_session(p);d.send("Performance.enable")
 def heap():
  return round(next(v['value'] for v in d.send('Performance.getMetrics')['metrics'] if v['name']=='JSHeapUsedSize')/1048576,1)
 h=heap()
 frames=p.evaluate("""()=>new Promise(resolve=>{
   const times=[]
   function sample(t){
     times.push([t,+view.dataset.frames,view.width,view.height])
     if(t-times[0][0]<10000||times.length<8)requestAnimationFrame(sample)
     else resolve(times)
   }
   requestAnimationFrame(sample)
 })""")
 data=p.evaluate("""()=>{const gl=view.getContext('webgl2')
 return {gl:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),mode:ink.dataset.mode,position:view.dataset.position}}""")
 assert data['mode']=='play' and not errors,errors
 delta=[y[0]-x[0] for x,y in zip(frames,frames[1:])]
 ms=sum(delta)
 data.update(css=[width,height],buffers=sorted(set(str(f[2])+'x'+str(f[3]) for f in frames)),seconds=round(ms/1000,2),renderedFps=round((frames[-1][1]-frames[0][1])*1000/ms,2),p95RafMs=round(sorted(delta)[int(.95*len(delta))],2),jsHeapMiB=[h,heap()])
 print(data,flush=True);p.close();return data
with sync_playwright() as pw:
 b=browser(pw);path=Path('index.html')
 data=dict(build=hashlib.sha256(path.read_bytes()).hexdigest(),description='Unstepped browser RAF, stationary Downtown starting viewpoint. Mobile viewports on the software renderer. JS heap samples include garbage collection.',views=[measure(b,path,w,h) for w,h in [(390,844),(844,390)]])
 b.close()
 Path('proof/v4/perf.json').write_text(json.dumps(data,indent=2))
