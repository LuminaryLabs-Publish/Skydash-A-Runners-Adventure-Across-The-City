"""Chromium touch emulation. Inputs use the real buttons and canvas. No save or simulation edits."""
from preview import *
from record import act,digest
import json
checks=[];errors=[];insets=False
Path('proof/mobile').mkdir(exist_ok=True)
def check(ok,label):
 assert ok,label
 checks.append(label)
 print('PASS',label,flush=True)
def tick(ms=0):p.evaluate('ms=>step(ms)',ms)
def click(k):act(p,k)
def on(k):return p.locator(k).is_visible()
def box(sel):return p.locator(sel).bounding_box()
def at(sel,i,y=.5):
 q=box(sel);return dict(x=round(q['x']+q['width']*.5),y=round(q['y']+q['height']*y),id=i)
def touch(event,*ps):
 d.send('Input.dispatchTouchEvent',dict(type='touch'+event,touchPoints=list(ps)))
def finger(direction):
 touch('Start',dict(x=190,y=380,id=3))
 touch('Move',dict(x=190,y=380+direction*103,id=3))
 touch('End');tick(114)
def pose():return p.evaluate('view.dataset.pose')
def saved():return p.evaluate('JSON.parse(localStorage.getItem("skydash.v1"))')
def resize(w,h):
 p.set_viewport_size(dict(width=w,height=h))
 p.evaluate("dispatchEvent(new Event('resize'));step(0)")
def safe(top,bottom,left=0,right=0):
 global insets
 try:d.send('Emulation.setSafeAreaInsetsOverride',dict(insets=dict(top=top,bottom=bottom,left=left,right=right)))
 except Exception as ex:
  if "wasn't found" not in str(ex):raise
  print('Safe area emulation unavailable in this Chromium')
  return False
 p.evaluate("dispatchEvent(new Event('resize'));step(0)")
 insets=True;return True
def resetRun():
 click('pause');click('play');tick()
with sync_playwright() as pw:
 b=browser(pw)
 p=openpage(b,True,390,844,touch=True)
 p.on('pageerror',lambda e:errors.append(str(e)))
 d=p.context.new_cdp_session(p)
 tick(1400)
 if safe(47,34):
  check(box('.home .track')['y']>=47,'Home badges clear the simulated notch')
 click('play');tick()
 check(p.evaluate("navigator.maxTouchPoints>0 && view.dataset.tier==='1' && Number(view.dataset.pieces)>0"),'Auto opens with visible batched runners on the touch viewport')
 if insets:
  check(box('#pause')['y']>=47 and box('#pad')['y']+box('#pad')['height']<=810,'Pause and stick clear top and bottom safe areas')
 stick=at('#pad',1,.12)
 touch('Start',stick);tick(675)
 check(int(p.evaluate("ink.dataset.line"))>0,'Touch steering recruits a follower')
 jump=at('[data-control=jump]',2)
 touch('Start',stick,jump);tick(107)
 check(pose()=='jump' and p.evaluate("pad.firstChild.style.transform.length>0"),'Two fingers steer and jump together')
 shot(p,'mobile/controls')
 touch('Cancel');tick()
 check(not p.evaluate("pad.firstChild.style.transform"),'Cancelling the touch resets the stick')
 resetRun()
 finger(1);check(pose()=='slide','Downward swipe slides')
 tick(934);finger(-1);check(pose()=='jump','Upward swipe jumps')
 p.touchscreen.tap(*list(at('[data-control=act]',1).values())[:2]);tick(62)
 check(float(p.evaluate('view.dataset.impact'))>.1,'Skill button activates the dash impulse')
 resetRun()
 for _ in range(24):tick(270)
 size=p.evaluate("[view.width,view.height,ink.width,ink.height,+view.dataset.target,+view.dataset.scale]")
 check(size==[267,578,390,844,60,69],f'Three measured 10.5 point downshifts retain a full-size HUD {size}')
 for _ in range(10):tick(270)
 size=p.evaluate("[view.width,view.height,ink.width,ink.height,+view.dataset.target,+view.dataset.scale]")
 check(size==[257,557,390,844,60,66],f'World reaches the 66 percent floor independently of sharp captions {size}')
 shot(p,'mobile/adaptive')
 touch('Start',at('#pad',1,.1));tick(90)
 resize(844,390)
 check(not p.evaluate("pad.firstChild.style.transform"),'Rotating the phone clears captured steering')
 touch('Cancel')
 if safe(0,21,47,47):
  check(box('#pad')['x']>=47 and box('#pause')['x']+box('#pause')['width']<=797,'Landscape controls avoid the side insets')
 p.evaluate("dispatchEvent(new Event('pagehide'))");tick()
 check(on('.pause'),'Leaving gameplay pauses the run')
 click('settings');click('detail')
 check(saved()['detail']==1,'Low preset survives an in-run preferences change')
 click('detail');check(saved()['detail']==2,'Medium preset is selectable')
 click('detail');check(saved()['detail']==3 and saved()['shadows'],'High keeps dynamic shadows available')
 click('back');click('resume');tick()
 for _ in range(14):tick(290)
 check(p.evaluate("view.width===844&&+view.dataset.tier===2&&+view.dataset.scale===100&&+view.dataset.pieces===0"),'High holds full resolution and original runner geometry')
 p.reload();p.wait_for_function('document.body.dataset.ready',polling=40);tick(900)
 check(saved()['detail']==3 and p.evaluate('+view.dataset.tier')==2,'Selected graphics mode reloads')
 click('settings');click('reset');click('back');click('play');tick()
 check(p.evaluate("+view.dataset.tier===1&&+view.dataset.scale===100"),'Defaults restore Auto')
 safe(0,0)
 d.send('Emulation.setDeviceMetricsOverride',dict(width=360,height=720,deviceScaleFactor=3,mobile=True))
 p.evaluate("dispatchEvent(new Event('resize'));step(0)")
 check(p.evaluate("devicePixelRatio===3&&ink.width===720&&view.width===360"),'DPR 3 phone keeps a 2x HUD independent of world resolution')
 for w,h in [(320,568),(568,320),(390,844),(844,390),(1024,768)]:
  d.send('Emulation.setDeviceMetricsOverride',dict(width=w,height=h,deviceScaleFactor=1,mobile=True))
  p.evaluate("dispatchEvent(new Event('resize'));step(0)")
  check(p.evaluate("""()=>{let a=[...document.querySelectorAll('#pad,#touch button,#pause')].map(b=>b.getBoundingClientRect());return a.every((b,i)=>b.width>=44&&b.height>=44&&b.top>=0&&b.left>=0&&b.bottom<=innerHeight+1&&b.right<=innerWidth+1&&a.slice(0,i).every(a=>a.right<=b.left||a.left>=b.right||a.top>=b.bottom||a.bottom<=b.top))}"""),f'Separate 44px or larger touch targets at {w} × {h}')
 check(not errors,'Mobile suite completed without script exceptions')
 b.close()
Path('proof/mobile/checks.json').write_text(json.dumps(dict(build=digest,checks=checks,insets=insets,automated=True,environment='Chromium touch emulation',errors=errors),indent=2))
