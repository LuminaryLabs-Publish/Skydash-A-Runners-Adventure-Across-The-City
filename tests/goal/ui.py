"""Exercise the assembled game, including its real storage and keyboard events.
Run tests/goal/city.mjs first to record the final approach to the last shelter."""
from preview import Path,sys,os,sync_playwright,browser
import json,hashlib
out=Path(os.environ.get('EVIDENCE','proof/linear'))
out.mkdir(exist_ok=True,parents=True)
cap=Path(os.environ.get('CAPTURE','proof/goal/fixtures'))
errors=[];events=[];frames=[]
html=Path('index.html').resolve()
with sync_playwright() as pw:
 b=browser(pw)
 p=b.new_page(viewport=dict(width=1120,height=680),has_touch=True)
 p.set_default_timeout(180000)
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:errors.append(e.text[:350]) if e.type=='error' else None)
 p.add_init_script('''let now=0,queue=[];performance.now=()=>now;window.requestAnimationFrame=f=>queue.push(f)
 window.step=ms=>{now+=ms;const a=queue;queue=[];a.forEach(f=>f(now))
 document.getAnimations().forEach(a=>{if(isFinite(a.effect.getComputedTiming().endTime))a.finish()})}
 localStorage.setItem('skydash.v1', JSON.stringify({detail:2,arrival:false,sound:false,reduced:true,scale:95}))
 ''')
 def tick(ms=0):
  p.evaluate('ms=>step(ms)',ms)
  assert not errors,errors
 def live():
  p.wait_for_function('document.body.dataset.ready',polling=50)
  assert p.evaluate('document.body.dataset.ready')=='true',errors
  p.evaluate('document.fonts.ready')
  tick(700)
 def click(a,touch=False):
  el=p.locator('#overlay [data-action='+a+'],#hud [data-action='+a+']').first
  assert el.is_visible(),(a,text(),errors)
  el.scroll_into_view_if_needed()
  box=el.bounding_box()
  x=box['x']+box['width']/2;y=box['y']+box['height']/2
  assert 0<x<p.viewport_size['width'] and 0<y<p.viewport_size['height'],(a,box)
  if touch:p.touchscreen.tap(x,y)
  else:p.mouse.click(x,y)
  tick(41)
 def text():return p.locator('body').inner_text()[:800]
 def shot(label):
  p.screenshot(path=str(out/(label+'.jpg')),quality=90)
  frames.append(label)
  print(label,flush=True)
 def check(label):
  state=p.evaluate("()=>({...ink.dataset,position:view.dataset.position})")
  events.append([label,state]);print(label,[state.get(k) for k in ['position','cue','safe','sheltered','cityGoal']],flush=True)
  assert not errors,errors
  return state
 def size(w,h):
  p.set_viewport_size({'width':w,'height':h});p.evaluate("window.dispatchEvent(new Event('resize'))");tick(30);tick()
 def screen():return p.evaluate("document.body.dataset.page")
 def slot():return p.evaluate("JSON.parse(localStorage.getItem('skydash.city.v4'))")
 def no_picker():
  assert not p.locator('.planner,.worldGrid,[data-action^=turn],[data-action^=place],[data-action^=travel],[data-action=nextWard],[data-action=launchCity]').count()
 def layout():
  return p.evaluate("""()=>[...document.querySelectorAll('.pause,.pause button,.actions')].filter(el=>el.scrollWidth>el.clientWidth+2).map(e=>e.outerHTML.slice(0,110))""")
 p.goto(html.as_uri());live()
 shot('title');click('guide')
 assert p.locator('.guide p').count()==7 and p.locator('[data-icon=undefined]').count()==0
 click('city');no_picker()
 assert screen()=='play' and check('start')['level']=='1'
 overflow=[]
 size(390,844)
 assert check('start')['cue']=='Run through a gold +'
 shot('start')
 p.keyboard.down('w');tick(1134)
 assert check('collect')['cue']=='Jump the red rail'
 p.keyboard.press('Space');tick(605)
 assert check('jump')['cue']=='Cross the green arch'
 shot('follow');tick(1050)
 arriving=check('entering')
 assert int(arriving['arriving'])>0 and int(arriving['sheltered'])==0
 tick(640);p.keyboard.up('w')
 first=check('first')
 assert int(first['sheltered'])==1 and int(first['safe'])>=1
 shot('open');click('pause',True);shot('rest')
 assert '1 / 60' in text() and 'Bonus' in text()
 for w,h in [(1120,680),(844,390),(390,844),(320,568)]:
  size(w,h);no_picker()
  shot('break-'+str(w));overflow+=layout()
  assert p.locator('[data-action=shelve]').count()==1
 size(390,844)
 prior=slot()['run']
 assert slot()['memory']['checkpoint']['roof']==0,prior['z']
 click('shelve',True);shot('suspended')
 assert screen()=='title' and 'Continue' in p.locator('.s-play').text_content()
 no_picker()
 p.reload();live();click('city',True);tick(1200)
 assert check('resumed')['level']=='1'
 click('pause')
 assert slot()['run']['z']==prior['z'] and slot()['run']['active']==prior['active']
 click('retryPad');assert screen()=='confirm';click('cancel')
 assert screen()=='play'
 p.keyboard.down('d');p.keyboard.down('w')
 for i in range(16):
  tick(530)
  if screen()=='loss': break
 p.keyboard.up('d');p.keyboard.up('w')
 assert screen()=='loss',text()
 shot('fall');no_picker()
 lost=slot()
 assert lost['run']==None and lost['memory']['total']>=1
 p.keyboard.press('Enter');tick(0)
 assert screen()=='play' and check('retry')['level']=='1'
 assert slot()['run']['z']==lost['memory']['checkpoint']['roof']*34+26
 shot('retry')
 click('pause');click('shelve');size(1120,680)
 # Last shelter, independent from the completion of the route.
 p.evaluate("d=>localStorage.setItem('skydash.city.v4',d)",(cap/'last-arrival.json').read_text())
 p.reload();live();click('city');shot('last')
 assert check('pending')['sheltered']=='59' and check('level60')['level']=='60'
 p.keyboard.down('w');tick(800);p.keyboard.up('w')
 win=check('finish')
 assert win['cityGoal']=='restored' and win['sheltered']=='60' and win['cue']=='City restored' and win['mode']=='play'
 shot('restored');click('pause');shot('done')
 assert '60 / 60' in text()
 click('shelve');shot('complete');no_picker()
 click('records');assert 'city restored' in text().lower()
 click('title')
 for name,expected in [('seam','2'),('finish','1')]:
  p.evaluate("d=>localStorage.setItem('skydash.city.v4',d)",(cap/(name+'.json')).read_text())
  p.reload();live();p.keyboard.press('Enter');tick(0)
  p.keyboard.down('w');p.keyboard.down('a');tick(200);p.keyboard.up('a');tick(1100);p.keyboard.up('w')
  observed=check('boundary-'+name)
  assert observed['level']==expected and observed['mode']=='play',observed
  assert slot()['memory']['checkpoint']['node']==int(observed['ward'])
  if name=='finish':assert observed['loops']=='1'
  shot('after-'+name);click('pause');click('shelve')
 click('endless');tick(100)
 assert check('endless').get('cityGoal') is None
 assert not overflow,overflow
 assert not errors,errors
 b.close()
(out/'ui.json').write_text(json.dumps(dict(build=hashlib.sha256(html.read_bytes()).hexdigest(),events=events,frames=frames,errors=errors,overflow=overflow),indent=2)+'\n')
