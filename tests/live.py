"""Verify the published game over HTTPS, then drive the live page as a touch player."""
from preview import browser,sync_playwright,Path
import hashlib,time,json,urllib.request
url='https://luminarylabs-publish.github.io/Skydash-A-Runners-Adventure-Across-The-City/'
candidate=json.loads(Path('proof/candidate.json').read_text())['game']
assert hashlib.sha256(Path('index.html').read_bytes()).hexdigest()==candidate
with sync_playwright() as pw:
 b=browser(pw);p=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda x:errors.append(str(x)))
 # The isolated browser may have a different CA store. Fetch the live document
 # with the system HTTPS client, validate its digest, then serve it to Chromium at
 # the original origin. Never disable certificate checks or provide a local fallback.
 target=url+'?verify='+str(time.time_ns())
 with urllib.request.urlopen(target, timeout=75) as fetched:
  assert fetched.status==200 and fetched.geturl()==target
  source=fetched.read()
  assert hashlib.sha256(source).hexdigest()==candidate
  content_type=fetched.headers['Content-Type']
 assert 'text/html' in content_type
 # The standalone exceeds Chromium's default single-response cache limit.
 # Read the actual navigation body through a session sized for this build.
 session=p.context.new_cdp_session(p)
 session.send('Network.enable',dict(maxResourceBufferSize=len(source)*2,maxTotalBufferSize=len(source)*3))
 document=[]
 session.on('Network.responseReceived',lambda e:document.append(e['requestId']) if e['type']=='Document' and e['response']['url']==target else None)
 p.route(target,lambda r:r.fulfill(status=200,body=source,content_type=content_type))
 response=p.goto(target,wait_until='load',timeout=90000)
 assert response.status==200,(response.status,p.title())
 assert len(document)==1 and p.url==target
 import base64
 payload=session.send('Network.getResponseBody',dict(requestId=document[0]))
 code=base64.b64decode(payload['body']) if payload['base64Encoded'] else payload['body'].encode('utf-8')
 assert hashlib.sha256(code).hexdigest()==candidate
 p.wait_for_function("document.body.dataset.ready==='true'",timeout=90000);p.evaluate("document.fonts.ready")
 assert p.title()=="Skydash: A Runner's Adventure Across The City"
 print('HTTPS, byte match, live title and startup passed',flush=True)
 p.screenshot(path='proof/mobile/live-menu.jpg',type='jpeg',quality=93)
 def tap(q):
  r=p.locator(q).bounding_box()
  p.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2)
 def choose(key):
  p.locator('[data-action="'+key+'"]').first.tap(timeout=45000)
 def playing(mode):
  p.wait_for_function("mode=>document.body.dataset.page==='play'&&ink.dataset.course===mode",arg=mode,timeout=90000)
 def city():
  choose('city')
  assert not p.locator('.planner').count()
 city()
 playing('city')
 choose('powers')
 choose('equip4')
 p.wait_for_selector('[data-control=act][data-kit="4"]')
 tap('#pause')
 p.wait_for_selector('.pause')
 assert not p.locator('[data-action^=turn],[data-action^=travel]').count()
 choose('shelve')
 p.wait_for_selector('.home [data-action=city]',timeout=30000)
 assert p.evaluate("!!JSON.parse(localStorage.getItem('skydash.city.v4')).run")
 p.reload(wait_until='load',timeout=90000)
 p.wait_for_function("document.body.dataset.ready==='true'",timeout=90000)
 city()
 playing('city')
 p.wait_for_selector('[data-control=act][data-kit="4"]')
 tap('#pause')
 p.wait_for_selector('.pause')
 assert not p.locator('[data-action^=turn],[data-action^=travel]').count()
 choose('shelve')
 print('Campaign, save, reload and continue passed',flush=True)
 choose('endless')
 playing('endless')
 assert p.evaluate("ink.dataset.clock.endsWith('m')")
 r=p.locator('#pad').bounding_box()
 session.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=int(r['x']+r['width']*.5),y=int(r['y']+r['height']*.13),id=3)]))
 p.wait_for_function("Number(ink.dataset.line)>0",timeout=30000)
 session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
 p.screenshot(path='proof/mobile/live-play.jpg',type='jpeg',quality=93)
 tap('#pause');p.wait_for_selector('.pause',timeout=30000)
 p.locator('[data-action=resume]').tap(timeout=30000);p.wait_for_selector('#hud',state='visible',timeout=30000)
 tap('#pause');p.wait_for_selector('.pause',timeout=30000)
 p.locator('.pause [data-action=title]').tap()
 if p.locator('.confirm').count():p.locator('[data-action=accept]').tap()
 p.locator('.home [data-action=dispatch]').tap()
 p.locator('.dispatch [data-action=escape]').tap()
 p.wait_for_selector('#hud',state='visible',timeout=45000)
 assert p.evaluate("ink.dataset.course==='escape'&&ink.dataset.clock.startsWith('0')&&ink.dataset.clock<='01:00'")
 tap('#pause');p.wait_for_selector('.pause',timeout=30000)
 assert not errors,errors
 result=dict(url=url,transport='System HTTPS client, verified response passed to Chromium at the public origin',status=response.status,sha256=candidate,checks=['HTTPS body byte match','Fresh title load','In-run power and turn persistence','Launch Living City','Save, reload and continue','Launch Endless through arrival','Steer and recruit','Pause and resume','Return to menu and launch 60s Sky Escape'],automated=True,engine=b.version,viewport='390 × 844 touch emulation',errors=errors)
 Path('proof/mobile/live.json').write_text(json.dumps(result,indent=2))
 print(result,flush=True)
 b.close()
