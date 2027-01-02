from preview import Path,sync_playwright,browser
import os,json,hashlib
out=Path(os.getenv('EVIDENCE','proof/lanes'))
cap=Path(os.getenv('CAPTURE','proof/lanes/fixtures'))
out.mkdir(parents=True,exist_ok=True)
html=Path('index.html').resolve()
results=[]
with sync_playwright() as pw:
 b=browser(pw)
 for lane,w,h in [(1,1120,680),(-1,390,844),(0,844,390)]:
  tag={1:'right',-1:'left',0:'center'}[lane]
  save=(cap/('gate'+str(lane)+'.json')).read_text()
  state=json.loads(save)['run']
  z=state['z']//34*34+32
  p=b.new_page(viewport={'width':w,'height':h},has_touch=True)
  p.set_default_timeout(140000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda e:errors.append(e.text[:300]) if e.type=='error' else None)
  p.add_init_script("""let now=0,q=[];performance.now=()=>now;window.requestAnimationFrame=f=>q.push(f)
  window.step=ms=>{now+=ms;const old=q;q=[];old.forEach(f=>f(now));document.getAnimations().forEach(a=>{if(isFinite(a.effect.getComputedTiming().endTime))a.finish()})}
  localStorage.setItem('skydash.v1',JSON.stringify({detail:2,arrival:false,sound:false,scale:95,reduced:true}))
  localStorage.setItem('skydash.city.v4',"""+json.dumps(save)+")")
  def tick(ms):
   p.evaluate("ms=>step(ms)",ms)
   assert not errors,errors
  def pos():return [float(k) for k in p.locator('#view').get_attribute('data-position').split(',')]
  def shot(phase):
   p.screenshot(path=str(out/(tag+'-'+phase+'.jpg')),quality=91)
   print(tag,phase,pos(),p.locator('#ink').get_attribute('data-lane'),flush=True)
  p.goto(html.as_uri())
  p.wait_for_function('document.body.dataset.ready',polling=100)
  assert p.evaluate("document.body.dataset.ready==='true'"),errors
  tick(800)
  a=p.locator('.home [data-action=city]').first.bounding_box()
  p.touchscreen.tap(a['x']+a['width']/2,a['y']+a['height']/2);tick(80)
  shot('approach')
  assert tag.upper() in p.locator('#ink').get_attribute('data-lane')
  renderer=p.evaluate("""()=>{const g=view.getContext('webgl2'),d=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(d.UNMASKED_RENDERER_WEBGL)}""")
  pad=p.locator('#pad').bounding_box();cdp=p.context.new_cdp_session(p)
  def stick(kind,x=0,y=0):
   pt={'x':int(pad['x']+pad['width']*(.5+.39*x)),'y':int(pad['y']+pad['height']*(.5-.39*y)),'id':7}
   cdp.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[] if kind=='End' else [pt]))
  if lane<0:stick('Start',0,1)
  else:p.keyboard.down('w')
  tick(530);shot('turn')
  if lane:
   tick(1360);tick(100);shot('stopped')
   assert abs(pos()[2]-(z-.76))<.02
   if lane<0:stick('Move',-1,.86)
   else:p.keyboard.down('d')
   tick(640)
   if lane<0:stick('Move',0,1)
   else:p.keyboard.up('d')
   tick(100)
  else:
   for _ in range(17):
    if pos()[2]>z+.9:break
    tick(100)
  shot('through')
  tick(290);shot('exit')
  assert pos()[2]>z+1 and not p.locator('#ink').get_attribute('data-lane')
  if lane<0:stick('End')
  else:p.keyboard.up('w')
  assert not errors,errors
  results.append({'lane':tag,'viewport':[w,h],'touchSteering':lane<0,'renderer':renderer,'line':z,'after':pos(),'errors':errors})
  p.close()
 b.close()
(out/'browser.json').write_text(json.dumps({'build':hashlib.sha256(html.read_bytes()).hexdigest(),'cases':results},indent=2)+'\n')
