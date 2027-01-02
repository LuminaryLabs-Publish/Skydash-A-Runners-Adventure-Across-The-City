"""Exercise the assembled game, including its real storage and keyboard events.
Run tests/goal/city.mjs first to record the final approach to the last shelter."""
from preview import Path,sys,os,sync_playwright,browser
import json,hashlib
out=Path('proof/goal')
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
  p.set_viewport_size({'width':w,'height':h});tick(30);tick()
 def layout():
  counts=p.evaluate("""()=>[document.querySelectorAll('.windows i').length,document.querySelectorAll('.windows i.on').length,...[...document.querySelectorAll('.planner,.planner button')].filter(el=>el.scrollWidth>el.clientWidth+2).map(e=>e.outerHTML.slice(0,120))]""")
  print(counts,flush=True)
  assert counts[:2]==[60,0],counts
  assert p.locator('.pick.fixed').count()==1 and not p.locator('[data-action=nextWard]').count()
  return counts[2:]
 p.goto(html.as_uri());live()
 shot('title');click('guide')
 assert p.locator('.guide p').count()==7 and p.locator('[data-icon=undefined]').count()==0
 click('city')
 overflow=[]
 for w,h in [(1120,680),(844,390),(390,844),(320,568)]:
  size(w,h)
  action=p.locator('#overlay [data-action=launchCity]').bounding_box()
  assert 0<action['y']<h-action['height'],(w,h,action)
  shot('plan-'+str(w));overflow+=layout()
 size(390,844);click('launchCity',True);tick(17)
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
 click('turn2',True);click('shelve',True);shot('suspended')
 assert p.locator('.windows i.on').count()==1
 click('launchCity',True)
 assert p.locator('#overlay [data-action=launchCity]').text_content()=='Replace run?',text()
 click('continueCity',True);tick(50);click('pause')
 assert p.locator('[data-action=turn2]').get_attribute('aria-pressed')=='true'
 click('shelve');size(1120,680)
 p.evaluate("d=>localStorage.setItem('skydash.city.v4',d)",(cap/'last-arrival.json').read_text())
 p.reload();live();click('city');shot('last')
 assert p.locator('.windows i.on').count()==59
 click('continueCity');tick(17)
 assert check('pending')['sheltered']=='59'
 tick(800)
 win=check('finish')
 assert win['cityGoal']=='restored' and win['sheltered']=='60' and win['cue']=='City restored' and win['mode']=='play'
 shot('restored');click('pause');shot('done')
 assert '60 / 60' in text()
 click('shelve');shot('complete')
 assert p.locator('.windows i.on').count()==60
 assert 'shelters open' in p.locator('.goalBar b').text_content()
 start=p.locator('[data-action=nextWard]').text_content()
 click('nextWard')
 assert p.locator('[data-action=nextWard]').text_content()!=start
 click('title');shot('victory')
 assert 'city restored' in text().lower()
 click('records');assert 'city restored' in text().lower()
 click('title');click('endless');tick(100)
 assert check('endless').get('cityGoal') is None
 assert not overflow,overflow
 assert not errors,errors
 b.close()
(out/'ui.json').write_text(json.dumps(dict(build=hashlib.sha256(html.read_bytes()).hexdigest(),events=events,frames=frames,errors=errors,overflow=overflow),indent=2)+'\n')
