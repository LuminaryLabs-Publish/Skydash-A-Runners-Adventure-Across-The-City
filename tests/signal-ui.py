"""Drive real keys, pointer and touch on the shipped HTML. Only the presentation clock is stepped."""
from preview import *
import json,hashlib
dst=Path('proof/v30')
dst.mkdir(exist_ok=True)
digest=hashlib.sha256(Path('index.html').read_bytes()).hexdigest()
assert digest==json.loads(Path('proof/candidate.json').read_text())['game']
checks=[];errors=[];images={}
def check(cond,name):
 assert cond,name
 checks.append(name);print('PASS',name,flush=True)
def tick(ms=0):p.evaluate('ms=>step(ms)',ms)
def act(key):p.evaluate('k=>document.querySelector("[data-action="+k+"]").click()',key)
def finish():
 p.evaluate('document.getAnimations().forEach(a=>a.finish());step(0)')
def snap(k):
 path=dst/(k+'.jpg')
 p.screenshot(path=path,type='jpeg',quality=94)
 images[k]=hashlib.sha256(path.read_bytes()).hexdigest()
def observe():
 p.on('pageerror',lambda e:errors.append(str(e)[:260]))
 p.on('console',lambda msg:errors.append(msg.text[:300]) if msg.type=='error' else None)
def state():
 return p.evaluate('({page:document.body.dataset.page,crt:view.dataset.crt,...ink.dataset})')
def over(q,f):
 r=p.locator(q).bounding_box();p.mouse.move(r['x']+r['width']*f,r['y']+r['height']*.5);tick(35)
 return p.locator(q).evaluate("b=>b.style.getPropertyValue('--mx')")
def start():
 act('endless')
 if p.locator('#arrive').is_visible():act('skip')
 finish()
def crash():
 p.keyboard.down('w');tick(1680);p.keyboard.up('w')
 print(state(),flush=True)
def check_jump(touch):
 def jump():
  if touch:p.locator('[data-control=jump]').tap()
  else:p.keyboard.press('Space')
 jump();tick(333);jump();tick(55)
 check(state()['uses']=='1','Second '+('touch' if touch else 'Space')+' triggers Double Jump')
 jump();tick(55);check(state()['uses']=='1','Third jump rejected')
 tick(1900);jump();tick(320);jump();tick(55)
 check(state()['uses']=='2','Landing restores the second jump')
 tick(2000)
with sync_playwright() as pw:
 b=browser(pw);p=openpage(b,True,960,600);observe()
 tick(1070);finish()
 check('XP' not in p.locator('#overlay').inner_text() and 'Best' not in p.locator('#overlay').inner_text(),'Title hides XP and best')
 check(p.evaluate("document.documentElement.dataset.signal==='32x48'"),'Signal atlas dimensions')
 snap('title')
 check(over('.s-play',.25)!=over('.s-play',.7),'Pointer moves the quantized highlight')
 finish();snap('hover');p.mouse.move(2,2)
 p.evaluate("""()=>{
  document.querySelector('[data-action=settings]').click()
  for(const a of [...outgoing.getAnimations(),...cut.getAnimations()]){a.pause();a.currentTime=137}
 }""")
 check(p.locator('#overlay').count()==1,'Exactly one selectable menu during the transition')
 check(p.evaluate("outgoing.inert&&getComputedStyle(outgoing).filter.includes('#split')&&document.querySelectorAll('#split feColorMatrix').length===3&&new DOMMatrix(getComputedStyle(outgoing).transform).m42>0"),'Outgoing layer splits RGB and moves down')
 tick(100);snap('sweep');finish()
 check(p.evaluate("outgoing.shadowRoot===null&&(outgoing.hidden||getComputedStyle(outgoing).opacity==='0')"),'Finished overlay cannot cover controls')
 check(p.evaluate("getComputedStyle(document.querySelector('.settings')).borderWidth==='1px'&&[...overlay.querySelectorAll('button')].every(b=>getComputedStyle(b).borderRadius==='0px')"),'Square settings and 1px border')
 snap('settings');act('back');finish()
 for n in range(1,6):
  act('cycle');check(p.locator('.load').get_attribute('data-kit')==str(n%5),'Skill selector '+str(n))
 act('cycle');start()
 check(state()['course']=='endless' and state()['clock'].endswith('m'),'Endless starts with distance HUD')
 check_jump(False)
 p.keyboard.press('p');finish();check(state()['page']=='pause','Pause endless')
 act('resume');finish();snap('play');crash()
 check(state()['crt']=='on','Crash activates the pixel postprocess')
 snap('impact')
 check(not errors,'Shader compiles and renders without console errors '+str(errors))
 tick(1200);finish()
 check(state()['page']=='loss' and 'SIGNAL' in p.locator('.loss').inner_text().upper(),'Single crash ends endless')
 snap('loss')
 saved=p.evaluate("JSON.parse(localStorage.getItem('skydash.v1'))")
 check(saved['bestMeters']>=13 and saved['xp']==saved['runs']==0 and not saved['records'],'Distance-only progress')
 act('play');act('skip');finish()
 check(state()['course']=='endless' and state()['uses']=='0' and state()['crt']=='off' and state()['line']=='0','Restart resets ability, train and effects')
 p.reload();p.wait_for_function("document.body.dataset.ready==='true'",polling=50)
 tick(800);act('records');finish()
 check(str(saved['bestMeters'])+' m' in p.locator('.records').inner_text().lower(),'Best distance survives reload')
 p.close()
 p=openpage(b,True,390,844,touch=True);observe();tick(1080);finish();snap('phone-title')
 act('settings');finish();snap('phone-settings')
 act('tab3');act('reduced');act('back');finish()
 p.locator('.load').tap();finish()
 p.locator('.s-play').tap();tick(200);p.locator('.s-play').tap();finish()
 check(state()['course']=='endless' and p.evaluate("!outgoing.getAnimations().length"),'Reduced motion bypasses arrival and CRT transitions')
 check_jump(True)
 snap('phone-play');crash()
 check(state()['crt']=='off','Reduced motion suppresses the impact shader')
 tick(1100);finish()
 check(state()['page']=='loss','Mobile defeat and results')
 check(not errors,'No browser errors '+str(errors))
 b.close()
(dst/'signal.json').write_text(json.dumps(dict(build=digest,checks=checks,images=images,errors=errors,method='Automated Chromium SwiftShader and touch emulation, stepped presentation clock'),indent=2)+'\n')
