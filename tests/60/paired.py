"""Paired draw cost with the same simulation ticks, buffer size and completed GPU work."""
from preview import *
import hashlib,json,statistics as stats
observe=Path('tests/profile.py').read_text().split('observe="""')[1].split('"""')[0]
paths=[Path(v).resolve() for v in sys.argv[1:]]
assert len(paths)==2
log=dict(method='Paired medium graphics, same 60 Hz input, one forced pixel read per frame, alternating order, 12 warmup and 48 measured frames each. City first jump, Chromium SwiftShader.',builds=[hashlib.sha256(f.read_bytes()).hexdigest() for f in paths],errors=[])
with sync_playwright() as pw:
 b=browser(pw)
 pages=[];results=[[],[]]
 for f in paths:
  p=b.new_page(viewport=dict(width=640,height=360))
  p.set_default_timeout(95000)
  p.on('pageerror',lambda e:log['errors'].append(str(e)))
  p.on('console',lambda e:log['errors'].append(e.text[:210]) if e.type=='error' else None)
  p.add_init_script(observe+';localStorage.setItem("skydash.v1",JSON.stringify({detail:2,scale:80,arrival:false,sound:false,shadows:false}))')
  p.goto(f.as_uri());p.wait_for_function('document.body.dataset.ready==="true"',polling=60)
  p.evaluate("""()=>{step(600);for(const a of ['city','launchCity'])document.querySelector('[data-action='+a+']').click();step(40);window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));draw(950);for(let i=0;i<12;i++)draw(1000/60);window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))}""")
  pages.append(p)
 for n in range(12):
  for i in (0,1) if n%2==0 else (1,0):
   results[i]+=pages[i].evaluate("""()=>Array.from({length:4},()=>[...draw(1000/60),view.dataset.position])""")
  if n%4==3:print(n+1,flush=True)
 b.close()
assert not log['errors'],log['errors']
assert all(a[3:]==b[3:] for a,b in zip(*results))
log['runs']=[]
for r in results:
 dt=sorted(k[0] for k in r)
 q=dict(medianMs=round(stats.median(dt),2),meanMs=round(stats.mean(dt),2),p95Ms=round(dt[45],2),medianCalls=stats.median(k[1] for k in r),medianTriangles=stats.median(k[2]for k in r))
 print(q,flush=True);log['runs'].append(dict(**q,frames=r))
Path(os.environ.get('PAIR_FILE','proof/v60/paired.json')).write_text(json.dumps(log,indent=1))
