"""Unmodified RAF and fixed High quality. Count presented-to-WebGL submissions, not timer callbacks or readback."""
from preview import *
import math,hashlib,statistics,json
out=dict(method='Fresh, isolated Chromium pages in sequence. Living City, High with no adaptation, 640 × 360 at 100%, shadows and sound off. Normal game clock. No clock changes or WebGL instrumentation. Wait for ten submitted frames on the first roof. Sample actual changes of the renderer frame counter for 60 more intervals on each build. This measures live submissions on the software renderer, not physical display or GPU scanout.',errors=[],runs=[])
with sync_playwright() as pw:
 for f in sys.argv[1:]:
  b=browser(pw)
  p=b.new_page(viewport=dict(width=640,height=360));p.set_default_timeout(150000)
  p.on('pageerror',lambda e:out['errors'].append(str(e)))
  p.on('console',lambda e:out['errors'].append(e.text[:370]) if e.type=='error' else None)
  p.add_init_script('localStorage.setItem("skydash.v1",JSON.stringify({arrival:false,detail:3,scale:100,sound:false,shadows:false}))')
  p.goto(Path(f).resolve().as_uri());p.wait_for_function('document.body.dataset.ready==="true"')
  p.evaluate("""()=>{for(const a of ['city','launchCity'])document.querySelector('[data-action='+a+']').click()}""")
  p.wait_for_function('view.dataset.frames>2&&ink.dataset.mode==="play"')
  samples=p.evaluate("""async()=>{let rows=[],last=+view.dataset.frames,start=performance.now()
  while(rows.length<71 && performance.now()-start<125000){
    await new Promise(requestAnimationFrame)
    const n=+view.dataset.frames
    if(n!==last){
     rows.push([performance.now(),n,view.width,view.height,+view.dataset.tier,view.dataset.position,ink.dataset.mode])
     last=n
    }
  }
  return rows.slice(10)}""")
  assert not out['errors'] and len(samples)==61,(out['errors'],len(samples))
  assert all(r[2:5]==[640,360,2] and r[6]=='play' for r in samples),samples[:3]
  assert all(t[1]-s[1]==1 for s,t in zip(samples,samples[1:]))
  dt=[r[0]-l[0] for l,r in zip(samples,samples[1:])]
  run=dict(build=hashlib.sha256(Path(f).read_bytes()).hexdigest(),medianMs=round(statistics.median(dt),2),meanMs=round(statistics.mean(dt),2),p95Ms=round(sorted(dt)[math.ceil(.95*len(dt))-1],2),p99Ms=round(max(dt),2),elapsedMs=round(sum(dt),2),over250ms=[i for i,v in enumerate(dt) if v>250],frames=samples)
  print(f,run['medianMs'],run['meanMs'],run['p95Ms'],run['elapsedMs'],flush=True)
  out['runs'].append(run)
  b.close()
  Path('proof/perf/realtime.json').write_text(json.dumps(out,indent=1))
