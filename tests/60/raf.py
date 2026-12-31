"""Real RAF on the initial roof, no clock overrides. Software GPU diagnostic."""
from preview import *
import statistics as stats,json,hashlib
report=[]
with sync_playwright() as pw:
 b=browser(pw)
 for target in sys.argv[1:]:
  p=b.new_page(viewport=dict(width=640,height=360))
  p.set_default_timeout(95000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda e:errors.append(e.text[:120]) if e.type=='error' else None)
  p.add_init_script('localStorage.setItem("skydash.v1",JSON.stringify({arrival:false,detail:2,scale:80,sound:false,shadows:false}))')
  p.goto(Path(target).resolve().as_uri());p.wait_for_function('document.body.dataset.ready==="true"')
  p.evaluate("""()=>{for(const a of ['city','launchCity'])document.querySelector('[data-action='+a+']').click()}""")
  p.wait_for_function('view.dataset.frames>1 && ink.dataset.mode==="play"')
  frames=p.evaluate("""async()=>{let v=[];for(let i=0;i<43;i++){
   await new Promise(requestAnimationFrame)
   v.push([performance.now(),+view.dataset.frames,view.width,view.height])
  }return v}""")[6:]
  assert not errors and frames[-1][1]>frames[0][1],errors
  dt=[r[0]-l[0] for l,r in zip(frames,frames[1:])]
  report.append(dict(build=hashlib.sha256(Path(target).read_bytes()).hexdigest(),samples=len(dt),medianMs=round(stats.median(dt),2),p95Ms=round(sorted(dt)[int(.95*len(dt))],2),draws=frames[-1][1]-frames[0][1],buffer=frames[-1][2:],observations=frames))
  print(target,report[-1]['medianMs'],report[-1]['p95Ms'],report[-1]['draws'],flush=True);p.close()
 b.close()
Path('proof/v60/raf.json').write_text(json.dumps(dict(method='Unstepped Chromium SwiftShader in shared sandbox. Static first roof, 640x360, medium 80%, 6 warmup frames. Diagnostic only. No physical GPU measurement.',results=report),indent=2))
