from preview import *
import json
out=Path(os.getenv('EVIDENCE','proof/linear'))/'interaction'
out.mkdir(exist_ok=True,parents=True)
url=Path(sys.argv[1] if len(sys.argv)>1 else 'index.html').resolve().as_uri()
tag=sys.argv[2] if len(sys.argv)>2 else 'local'
result=[]
with sync_playwright() as pw:
 for w,h,touch in [(390,844,True),(844,390,True),(1120,680,False)]:
  b=browser(pw);p=b.new_page(viewport=dict(width=w,height=h),has_touch=touch)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda e:errors.append(e.text[:300]) if e.type=='error' else None)
  p.set_default_timeout(165000)
  p.add_init_script('''let now=0,queue=[];performance.now=()=>now;window.requestAnimationFrame=f=>queue.push(f);window.step=ms=>{now+=ms;const a=queue;queue=[];a.forEach(f=>f(now))}''')
  p.goto(url);p.wait_for_function('document.body.dataset.ready',polling=100)
  assert p.evaluate('document.body.dataset.ready')=='true',errors
  def tick(n=0):
   p.evaluate('n=>{step(n);document.getAnimations().forEach(a=>{if(isFinite(a.effect.getComputedTiming().endTime))a.finish()})}',n)
  def click(a):
   el=p.locator('[data-action='+a+']').first
   assert el.is_visible(),(a,p.locator('body').inner_text()[:400],errors)
   el.scroll_into_view_if_needed()
   box=el.bounding_box()
   assert 0<box['x']+box['width']/2<w and 0<box['y']+box['height']/2<h,(a,box)
   x,y=box['x']+box['width']/2,box['y']+box['height']/2
   if touch:p.touchscreen.tap(x,y)
   else:p.mouse.click(x,y)
   tick(44)
  def shot(k):
   p.screenshot(path=str(out/(tag+'-'+str(w)+'-'+k+'.jpg')),quality=90)
  tick(1000);shot('home')
  assert p.locator('[data-action=cycle]').count()==0
  click('city');shot('start');tick(0)
  assert p.evaluate("ink.dataset.level==='1'&&document.body.dataset.page==='play'")
  assert not p.locator('.planner,[data-action=launchCity]').count()
  assert p.locator('#hud').is_visible(),errors
  click('powers');click('equip4');tick(34)
  assert p.locator('[data-control=act]').get_attribute('data-kit')=='4',errors
  if touch:
   el=p.locator('[data-control=jump]').bounding_box()
   p.touchscreen.tap(el['x']+el['width']/2,el['y']+el['height']/2)
  else:p.keyboard.press('Space')
  tick(218);assert p.locator('#view').get_attribute('data-pose')=='jump'
  p.keyboard.press('KeyC');tick(235);tick(400);tick(163);p.keyboard.press('KeyC');tick(147)
  shot('run');click('pause');shot('rest');click('shelve');click('city');tick(25)
  assert p.locator('[data-control=act]').get_attribute('data-kit')=='4'
  click('pause');assert not p.locator('[data-action^=turn],[data-action^=travel]').count()
  assert 'Level 1 / 60' in p.locator('.pause').text_content()
  click('resume');tick(20);assert p.locator('#hud').is_visible()
  assert not errors,errors
  result.append(dict(size=[w,h],touch=touch,swap=4,level=1,errors=errors));b.close()
  print('PASS',tag,w,h,flush=True)
(out/(tag+'-input.json')).write_text(json.dumps(result,indent=2))
