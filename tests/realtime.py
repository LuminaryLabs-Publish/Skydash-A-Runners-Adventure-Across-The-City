"""Five real minutes on an unstepped browser clock. Software WebGL, not a phone."""
from preview import *
import hashlib,json
dst=Path('proof/v30')
dst.mkdir(exist_ok=True)
game=Path('index.html')
digest=hashlib.sha256(game.read_bytes()).hexdigest()
assert digest==json.load(open('proof/candidate.json'))['game']
with sync_playwright() as pw:
 b=browser(pw);p=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True)
 p.set_default_timeout(180000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:errors.append(e.text[:480]) if e.type=='error' else None)
 p.goto(game.resolve().as_uri()+'?profile=shift')
 p.wait_for_function("document.body.dataset.ready==='true'",polling=150)
 def tap(q):
  box=p.locator(q).bounding_box()
  p.touchscreen.tap(box['x']+.5*box['width'],box['y']+.5*box['height'])
 before=p.evaluate("localStorage.getItem('skydash.v1')")
 tap('#performanceReport')
 p.wait_for_selector('#hud',state='visible',timeout=120000)
 start=time.monotonic()
 print('Real-time shift started',flush=True)
 for i in range(5):
  target=30+i*60
  time.sleep(max(0,start+target-time.monotonic()))
  location=p.evaluate("[ink.dataset.clock,ink.dataset.safe,document.getElementById('performanceReport').textContent]")
  print(i+1,location,flush=True)
  p.screenshot(path=str(dst/('shift-'+str(i+1)+'.jpg')),type='jpeg',quality=94)
 p.wait_for_function("document.getElementById('performanceReport').textContent.startsWith('Finished')",polling=500,timeout=120000)
 elapsed=round(time.monotonic()-start,1)
 with p.expect_download() as export:tap('#performanceReport')
 data=json.loads(Path(export.value.path()).read_text())
 p.screenshot(path=str(dst/'result.jpg'),type='jpeg',quality=94)
 assert p.evaluate("localStorage.getItem('skydash.v1')")==before
 data.update(build=digest,host='Cloud Chromium with SwiftShader. Touch viewport, real RAF, other validation work on shared CPU.',wallSeconds=elapsed,errors=errors)
 (dst/'realtime.json').write_text(json.dumps(data,indent=2)+'\n')
 print(data['total'],data['rescued'],data['result'],elapsed,errors,flush=True)
 assert 280<elapsed<360 and data['rescued']==193 and data['result']=='win'
 assert len(data['minutes'])==5 and data['activeTicks']==18000 and data['worldDraws']>5 and not errors,errors
 b.close()
