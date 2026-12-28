from preview import *
from record import act
import json,hashlib,statistics
candidate=json.load(open('proof/candidate.json'))['game']
assert hashlib.sha256(Path('index.html').read_bytes()).hexdigest()==candidate
checks=[];errors=[];stats={}
def ok(value,label):
 if not value:raise AssertionError(label)
 checks.append(label);print('PASS',label,flush=True)
def data(k):return p.evaluate('k=>ink.dataset[k]',k)
def wait(n):p.evaluate('n=>step(n*1000)',n)
def press(k):p.keyboard.press(k)
def read(id='overlay'):return p.locator('#'+id).inner_text()
def resize(w,h):p.set_viewport_size({'width':w,'height':h});p.evaluate("window.dispatchEvent(new Event('resize'));step(0)")
def context(page):
 d=page.context.new_cdp_session(page);d.send('Performance.enable');return d
def heap(d):
 met={item['name']:item['value'] for item in d.send('Performance.getMetrics')['metrics']}
 return dict(heapMB=round(met['JSHeapUsedSize']/1048576,2),totalMB=round(met['JSHeapTotalSize']/1048576,2),nodes=met['Nodes'])
with sync_playwright() as pw:
 b=browser(pw);p=openpage(b)
 p.on("pageerror",lambda e:errors.append(str(e)))
 cd=context(p)
 stats['version']=b.version
 stats['graphics']=p.evaluate("""()=>{let gl=view.getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}""")
 ok('SKYDASH' in read() and p.evaluate("[...document.fonts].every(f=>f.status==='loaded')"),'Clean load and both fonts')
 stats['initial']=heap(cd)
 shot(p,'title')
 act(p,'guide');ok('LEAD THE LINE' in read(),'Move list and instructions');act(p,'title')
 act(p,'locker');ok(p.locator('button.wide:disabled').count()==4,'Four locked abilities on a new save')
 shot(p,'locker');act(p,'title')
 act(p,'settings');act(p,'shadows');act(p,'tab3');act(p,'reduced');act(p,'tab1');act(p,'sound');act(p,'back');p.reload();p.wait_for_function('document.body.dataset.ready',polling=40);wait(0)
 prefs=p.evaluate("JSON.parse(localStorage.getItem('skydash.v1'))")
 ok(prefs['reduced'] and not prefs['sound'] and prefs['shadows'],'Settings restored after reload')
 act(p,'settings');act(p,'reset');act(p,'back')
 act(p,'play');wait(0);shot(p,'start')
 p.keyboard.down('w');p.keyboard.down('d');wait(.50);press('Space');wait(.91)
 shot(p,'wall')
 p.keyboard.up('d');press('Space');wait(.4);shot(p,'kick')
 ok(data('clock')=='04:59' and int(data('line'))>=1,'Keyboard wall run and kick with a follower')
 press('e');wait(.04);shot(p,'dash')
 p.keyboard.up('w');press('p');wait(28)
 ok(read('lease')=='01:32' and data('clock')=='04:59','Pause freezes active timer')
 act(p,'settings');wait(4);ok('01:28' in read(),'Pause settings share lease')
 act(p,'back');act(p,'resume');wait(.16);p.evaluate("window.dispatchEvent(new Event('blur'))");wait(79)
 ok('RESUMING' in read('lease').upper() and '00:09' in read('lease'),'Focus loss clears input and lease warns')
 shot(p,'pause');wait(9);ok(p.locator('#overlay').is_hidden(),'Automatic resume')
 press('p');wait(.3);ok(p.locator('#overlay').is_hidden(),'Pause limit survives another toggle')
 wait(300);ok('SHORTFALL' in read(),'Failure at zero')
 shot(p,'loss');act(p,'play');wait(0)
 ok(data('line')=='0' and data('safe')=='0' and data('clock')=='05:00','Clean restart from defeat')
 act(p,'pause');act(p,'play');wait(0);ok(data('safe')=='0','Restart from pause')
 p.keyboard.down('ArrowUp');wait(1.54);p.keyboard.up('ArrowUp')
 ok(data('line')=='0','Uncleared rail scatters the train');shot(p,'miss')
 wait(1.4);p.keyboard.down('w');wait(.89);p.keyboard.up('w');p.keyboard.down('s');wait(.52);p.keyboard.up('s')
 ok(data('line')=='0','Train reversal drops unbanked followers');shot(p,'collision')
 act(p,'pause');act(p,'title');ok('SKYDASH' in read(),'Return to title')
 resize(390,844);shot(p,'phone-title');act(p,'locker');shot(p,'phone-kit');act(p,'play');wait(0)
 box=p.locator('#pad').bounding_box();p.mouse.move(box['x']+box['width']*.5,box['y']+box['height']*.12);p.mouse.down();wait(.71)
 ok(int(data('line'))>=1,'Portrait stick advances and recruits')
 p.evaluate("document.querySelector('[data-control=jump]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");wait(.32)
 p.evaluate("document.querySelector('[data-control=act]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");wait(.06)
 shot(p,'phone-play');p.mouse.up()
 ok(p.evaluate('view.width===390&&ink.width===390&&document.getElementById("touch").offsetHeight>0'),'Portrait play with touch controls')
 resize(740,360);shot(p,'resize');ok(p.evaluate('view.width===740&&ink.height===360'),'Landscape resize on active run')
 act(p,'pause');act(p,'title')
 for k in range(5):
  act(p,'play');wait(.32);act(p,'pause');act(p,'title');wait(0)
 cd.send('HeapProfiler.collectGarbage')
 stats['afterRestarts']=heap(cd)
 Path('proof/browser-core.json').write_text(json.dumps({'build':candidate,'checks':checks,'metrics':stats,'browserErrors':errors},indent=2))
 ok(not errors,'No browser exceptions on playable route')
 p.close()
 path=Path('index.html').resolve().as_uri()
 for hook,expected,label in [
  ("Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})",'SESSION ONLY','Denied storage uses session only'),
  ("const get=document.getElementById.bind(document);document.getElementById=(id)=>id==='assets'?{textContent:'{}'}:get(id)",'Incomplete model pack','Corrupt model pack shows a reload action'),
  ("const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...rest){return k==='2d'?orig.call(this,k,...rest):null}",'COURSE UNAVAILABLE','Missing WebGL recovery message')]:
  p=b.new_page(viewport={'width':854,'height':620})
  p.add_init_script(hook);p.goto(path);p.wait_for_function("document.body.dataset.ready",polling=40,timeout=150000);p.evaluate('document.fonts.ready')
  ok(expected in p.locator('body').inner_text(),label);p.close()
 p=b.new_page(viewport={'width':854,'height':480});p.goto(path);p.wait_for_function("document.body.dataset.ready",polling=40,timeout=150000)
 p.evaluate("view.dispatchEvent(new Event('webglcontextlost',{cancelable:true}))")
 ok('Graphics context lost' in read(),'Context loss offers reload');p.close()
 Path('proof/browser.json').write_text(json.dumps({'build':candidate,'checks':checks,'metrics':stats,'browserErrors':errors},indent=2))
 b.close()

