"""Touch-only boarding in Endless at two mobile aspect ratios."""
from preview import *
import hashlib,json
dst=Path('proof/v31')
report=dict(build=hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),method='Chromium touch emulation at DPR 1 with controlled RAF.',runs=[],errors=[])
def point(selector,id=1,dx=0,dy=0):
 r=p.locator(selector).bounding_box()
 return {'id':id,'x':round(r['x']+r['width']*(.5+.3*dx)),'y':round(r['y']+r['height']*(.5+.3*dy))}
def tap(selector):
 q=point(selector);p.touchscreen.tap(q['x'],q['y'])
def touch(kind,ps=[]):d.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=ps))
def settle():p.evaluate('document.getAnimations().forEach(a=>a.finish());step(0)')

with sync_playwright() as pw:
 b=browser(pw)
 for width,height,name,side,release in [(390,844,'car',-1,277),(844,390,'heli',1,326)]:
  p=openpage(b,True,width,height,touch=True)
  p.on('pageerror',lambda e:report['errors'].append(str(e)))
  d=p.context.new_cdp_session(p)
  p.evaluate('step(1150)');settle()
  p.evaluate('window.rand=Math.random;Math.random=()=>1234/4294967296')
  tap('.s-play');p.evaluate('step(200)');tap('.s-play');settle()
  p.evaluate('Math.random=rand')
  if p.locator('#arrive').is_visible():tap('#arrive button');settle()
  assert p.locator('#pad').is_visible() and p.evaluate("ink.dataset.course==='endless'")
  def t(n):p.evaluate('n=>step(n*1000/60)',n)
  def move(x,y,n,jump=False):
   pts=[point('#pad',1,x,y)]
   if jump:pts.append(point('[data-control=jump]',2))
   touch('Start',pts);t(n);touch('End')
  def snap(kind):
   data=p.evaluate("({surface:view.dataset.surface,ride:view.dataset.riding,position:view.dataset.position,followers:ink.dataset.line,mode:ink.dataset.mode})")
   print(name,kind,data,flush=True)
   report['runs'].append(dict(name=name,kind=kind,width=width,height=height,**data))
   p.screenshot(path=str(dst/('touch-'+name+'-'+kind+'.jpg')),type='jpeg',quality=94)
   assert data['mode']=='play'
   return data
  move(side,0,85);move(side,-1,4);move(0,-1,31)
  move(0,-1,39,True);t(release-159)
  data=snap('ride')
  assert data['surface']==name and int(data['followers'])>=1
  move(0,-1,110 if name=='heli' else 70,True)
  assert snap('roof')['surface']=='roof'
  p.close()
 b.close()
assert not report['errors']
(dst/'touch-city.json').write_text(json.dumps(report,indent=2)+'\n')
