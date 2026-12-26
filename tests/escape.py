"""Timed, unmodified game in Chromium. Real event handlers, deterministic presentation clock."""
from preview import *
from record import act, controls, digest
import json,subprocess,base64,re
target=Path('proof/v21')
target.mkdir(parents=True,exist_ok=True)
film='--film' in sys.argv
folder=Path('media/v21/film');folder.mkdir(parents=True,exist_ok=True)
errors=[];checks=[];runs={}
def note(q,text):
 assert q,text
 checks.append(text)
 print('PASS',text,flush=True)
def load():
 return p.evaluate("JSON.parse(localStorage.getItem('skydash.v1'))")
def tick(n=0):
 p.evaluate("n=>{step(n);document.getAnimations().forEach(a=>a.finish())}",n)
def touch(key):
 tick()
 b=p.locator('[data-action='+key+']')
 b.evaluate("el=>el.scrollIntoView({block:'nearest'})")
 bounds=b.bounding_box()
 p.touchscreen.tap(bounds['x']+bounds['width']/2,bounds['y']+bounds['height']/2)
 tick()
def course(name,path,capture):
 route=json.load(open(path))[0]
 actions={m[0]:m for m in route['moves']}
 checkpoints={t:[safe,n] for t,safe,n,points in route['checks']}
 marks={0:'start',95:'spin',685:'tower',915:'rail',1000:'kick',1510:'workshop',2700:'lift',3240:'market'}
 steps=set(checkpoints)|set(actions)|{0,3600}
 if name=='escape':steps|=set(marks)
 if capture:steps.update(range(0,3600,5))
 count=frames=0;weather=[];peak=0;first=time.monotonic()
 act(p,name);tick(920)
 if name=='escape':shot(p,'v21/arrival')
 tick(1180)
 note(p.evaluate("ink.dataset.clock==='01:00' && ink.dataset.course==='"+name+"'"),name+' starts at 60s after the entrance')
 controls(p)
 for t in sorted(steps):
  safe,line,clock,jpg=p.evaluate("args=>visit(args)",[t,actions.get(t),capture and t<3600])
  state=p.evaluate("view.dataset.city.split(',')")
  if state[2] not in weather:weather.append(state[2])
  peak=max(peak,int(state[0]))
  if jpg:
   data=base64.b64decode(jpg);assert len(data)>4000
   (folder/('%04d.jpg'%(t//5))).write_bytes(data);frames+=1
  if t in checkpoints:
   assert [int(safe),int(line)]==checkpoints[t],(t,safe,line,checkpoints[t])
   count+=1
  if t in marks and name=='escape':
   if jpg:(target/(marks[t]+'.jpg')).write_bytes(data)
   elif not (target/(marks[t]+'.jpg')).exists():shot(p,'v21/'+marks[t])
  if t%600==0:print(name,t,clock,'rescued',safe,'frames',frames,'elapsed',round(time.monotonic()-first,2),flush=True)
 for k in 'wasd':p.keyboard.up(k)
 shot(p,'v21/'+name+'-win')
 detail=load();rec=detail['records'][name]
 note('CITY SAFE' in p.locator('body').inner_text() and count==12 and int(safe)==route['outcome']['safe'],name+' matches all 12 checkpoints and wins')
 note(len(rec['track'])==600 and len(weather)==5 and int(state[3])>=1 and int(state[4])==1,name+' records 600 ghost samples, five districts, moving train and lift')
 if name=='escape':
  note(int(state[6])==1 and int(state[7])==1 and rec['medal']=='Gold' and detail['xp']==route['outcome']['xp']+100,'Spin, precision, gold medal and first bonus paid')
  if capture:assert frames==720
 runs[name]=dict(checkpoints=count,safe=int(safe),weather=weather,peakInstances=peak,trainRides=int(state[3]),score=rec['score'],medal=rec['medal'],frames=frames)
with sync_playwright() as pw:
 b=browser(pw);p=openpage(b,width=960,height=540)
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:errors.append(e.text[:200]) if e.type=='error' else None)
 tick(760);shot(p,'v21/home')
 act(p,'dispatch');shot(p,'v21/dispatch')
 act(p,'nextLook');act(p,'echo');note(load()['look']==1 and not load()['echo'],'Runner and ghost switch persist')
 act(p,'echo')
 course('escape','media/v21/escape.json',film)
 act(p,'play');tick(1580)
 note(p.evaluate("view.dataset.city.split(',')[1]>0&&view.dataset.city.split(',')[5]==='1'"),'Restart shows the saved ghost and runner')
 shot(p,'v21/ghost')
 tick(1400);shot(p,'v21/wave')
 tick(57100);shot(p,'v21/escape-loss')
 note('LIFT MISSED' in p.locator('body').inner_text() and load()['wins']==1,'Idle collapse and loss preserve the win')
 p.reload();p.wait_for_function('document.body.dataset.ready',polling=40);tick()
 act(p,'dispatch');note('Gold' in p.locator('.routes').text_content() and load()['look']==1,'Medal and outfit survive reload')
 act(p,'prevLook')
 day=re.search(r'\d{4}-\d\d-\d\d',p.locator('.stamp').inner_text())[0]
 subprocess.run(['node','tests/route.mjs','daily',day,'--today'],capture_output=True,check=True)
 course('daily','media/v21/today.json',False)
 note(load()['records']['daily']['day']==day,'Daily win belongs to the shown UTC date')
 act(p,'title');act(p,'play');tick(0)
 note(p.evaluate("ink.dataset.course==='shift'&&ink.dataset.clock==='05:00'&&ink.dataset.safe==='0'"),'Five-minute shift remains available')
 p.close()
 p=openpage(b,width=390,height=844,touch=True)
 p.on('pageerror',lambda e:errors.append(str(e)))
 for w,h in [(390,844),(320,568),(740,360),(844,390)]:
  p.set_viewport_size({'width':w,'height':h})
  p.evaluate("window.dispatchEvent(new Event('resize'));step(0)")
  touch('dispatch')
  note(p.evaluate("document.body.dataset.page==='dispatch'&&overlay.firstChild.scrollWidth<=overlay.firstChild.clientWidth+1"),'Touch routes fit at '+str(w)+' × '+str(h))
  if w==390:shot(p,'v21/phone')
  if w!=844:touch('title')
 touch('escape');tick(2200)
 note(p.evaluate("ink.dataset.course==='escape'&&ink.dataset.clock==='01:00'"),'Touch launches the escape')
 tick(240);touch('pause');touch('play');touch('accept');tick(2200)
 note(p.evaluate("ink.dataset.course==='escape'&&ink.dataset.clock==='01:00'&&!Number(ink.dataset.line)"),'Touch restart keeps the short mode and resets the line')
 b.close()
assert not errors,errors
(target/'browser.json').write_text(json.dumps(dict(build=digest,clock='controlled 60 Hz logic, DOM keys, Chromium',film=film,checks=checks,errors=errors,runs=runs,day=day),indent=2))
