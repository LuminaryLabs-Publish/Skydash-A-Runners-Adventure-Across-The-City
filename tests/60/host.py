"""Actual staged iframe through real Chromium input with an explicitly stepped animation clock."""
from pathlib import Path
import os,sys,json,hashlib,threading
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from preview import browser,sync_playwright
from functools import partial
def hashfile(p):return hashlib.sha256(p.read_bytes()).hexdigest()
root=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2] if len(sys.argv)>2 else 'proof/v4')
out.mkdir(parents=True,exist_ok=True)
src=Path('index.html')
cfg={'standalone':hashfile(src),'stage':{p.name:hashfile(p) for p in root.glob('*')},'automated':True,'clock':'controlled performance.now and animation frame, real browser events','views':[],'errors':[]}
class Static(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path!='/play':
   super().do_GET();return
  data=b"""<!doctype html><body style="margin:0"><script>window.ready=0;addEventListener('message',e=>{if(e.data?.type==='nimble-loaded')window.ready++})</script><iframe title="Skydash" allow="autoplay; fullscreen" style="border:0;display:block;width:100vw;height:100vh" src="./index.html"></iframe>"""
  self.send_response(200);self.send_header("Content-Type","text/html");self.end_headers();self.wfile.write(data)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Static,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin='http://127.0.0.1:'+str(server.server_port)
statejs="""({page:document.body.dataset.page,position:view.dataset.position,ward:ink.dataset.ward,safe:ink.dataset.safe,home:ink.dataset.residents,arriving:ink.dataset.arriving,systems:ink.dataset.services,track:document.documentElement.dataset.track,ready:document.body.dataset.ready})"""
def run(b,mobile):
 size=(390,844) if mobile else (1152,648)
 report={'size':size,'touch':mobile,'steps':[]}
 p=b.new_page(viewport=dict(width=size[0],height=size[1]),has_touch=mobile)
 p.set_default_timeout(120000)
 p.add_init_script("""if(window!==top){let time=0,queue=[],n=0;performance.now=()=>time
 requestAnimationFrame=f=>{queue.push(f);return ++n}
 window.step=t=>{time+=t;const q=queue;queue=[];q.forEach(f=>f(time))}}""")
 p.on('pageerror',lambda e:cfg['errors'].append(str(e)))
 p.on('console',lambda m:cfg['errors'].append(m.text[:240]) if m.type=='error' and 'favicon' not in m.text else None)
 d=p.context.new_cdp_session(p)
 def boot():
  nonlocal f
  p.goto(origin+'/play')
  p.wait_for_function('window.ready===1',polling=100)
  f=p.frames[-1]
  assert f.evaluate('document.body.dataset.ready')=='true'
  f.evaluate('document.fonts.ready');tick(1200);finish()
 def tick(dt):f.evaluate('t=>step(t)',dt)
 def finish():f.evaluate("document.getAnimations().forEach(a=>a.finish());step(0)")
 def state():return f.evaluate(statejs)
 def snap(id,save=True):
  s=state();report['steps'].append(dict(id=id,**s));print(size[0],id,s,flush=True)
  if save:p.screenshot(path=str(out/(('touch-' if mobile else 'web-')+id+'.jpg')),type='jpeg',quality=94)
  return s
 def coord(sel,x=.5,y=.5,k=1):
  el=f.locator(sel).first
  el.evaluate("a=>a.scrollIntoView({block:'nearest'})")
  a=el.bounding_box()
  assert a,sel
  return dict(x=round(a['x']+x*a['width']),y=round(a['y']+y*a['height']),id=k)
 def tap(sel):
  q=coord(sel);(p.touchscreen.tap if mobile else p.mouse.click)(q['x'],q['y'])
  tick(190);finish()
 def act(a):tap('[data-action="'+a+'"]')
 def touch(op,pts=[]):d.send('Input.dispatchTouchEvent',{'type':'touch'+op,'touchPoints':pts})
 def walk(start):
  if mobile:
   if start:touch('Start',[coord('#pad',y=.19)])
   else:touch('End')
  elif start:p.keyboard.down('w')
  else:p.keyboard.up('w')
 def runstart():
  if state()['page']=='arrival':tick(2360);finish()
  assert state()['page']=='play',state()
 def enter():
  act('city')
  if state()['page']=='title':act('city')
  assert state()['page']=='planner',state()
 def db():return f.evaluate("JSON.parse(localStorage.getItem('skydash.city.v4'))")
 f=None;boot();snap('title')
 enter();snap('map');act('launchCity');runstart();snap('street')
 walk(True);tick(1050)
 if mobile:touch('Start',[coord('#pad',y=.19),coord('[data-control=jump]',k=2)])
 else:p.keyboard.press('Space')
 tick(370);assert float(snap('jump')['position'].split(',')[1])>1.2
 tick(1250);walk(False);tick(454)
 assert int(snap('arrival')['arriving'])>=1
 tick(590)
 assert int(snap('bridge')['home'])==3 and int(state()['systems'])==1
 assert db()['memory']['total']==3
 act('pause');snap('pause')
 rect=f.locator('section.pause').bounding_box()
 assert rect['height']>240,rect
 assert state()['page']=='pause',state()
 paused=db()['run'];tick(135000);assert db()['run']['active']==paused['active']
 assert state()['page']=='pause'
 act('shelve');snap('suspended')
 assert state()['page']=='planner'
 boot();enter();act('continueCity');finish()
 s=snap('continued');assert s['page']=='play' and int(s['home'])==3
 assert abs(float(s['position'].split(',')[2])-paused['z'])<.15
 if mobile:
  p.set_viewport_size({'width':844,'height':390});f.evaluate("dispatchEvent(new Event('resize'));step(0)");snap('landscape')
  act('pause');act('travel1');assert snap('connection')['ward']=='1'
  assert db()['memory']['seen']==[0,1]
  f.evaluate("dispatchEvent(new Event('blur'));step(0)")
  assert state()['page']=='pause';act('resume')
 else:
  walk(True);tick(4300);walk(False);finish()
  assert snap('loss')['page']=='loss'
  assert db()['run']==None and db()['memory']['total']==3
  act('play');runstart();assert snap('again')['home']=='3'
  assert state()['safe']=='0'
  walk(True);tick(1050);p.keyboard.press('Space');tick(1530);walk(False);tick(1100)
  assert state()['arriving']=='0' and state()['home']=='3'
  snap('return');act('pause');act('shelve');act('place2');act('task');act('launchCity')
  assert state()['page']=='planner'
  act('launchCity');runstart()
  act('powers');act('equip1');tick(67)
  assert snap('airport')['ward']=='2'
  data=db()['run'];assert data['kit']==1 and data['town']['goal']==1 and data['town']['plan']==3
 report['loadEventCount']=p.evaluate('window.ready')
 assert not cfg['errors'],cfg['errors']
 cfg['views'].append(report);p.close()
 Path('proof/v60/web.json').write_text(json.dumps(cfg,indent=2))
with sync_playwright() as pw:
 b=browser(pw)
 for flag in ([True] if 'mobile' in sys.argv else [False,True]):run(b,flag)
 b.close()
server.shutdown();print('PASS',len(cfg['views']),flush=True)
