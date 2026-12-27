"""Verify the opt-in device benchmark, export and save isolation. This is a controlled clock."""
from preview import *
import json,hashlib
with sync_playwright() as pw:
 b=browser(pw)
 for gpu in [True,False]:
  p=b.new_page(viewport={'width':390,'height':844},has_touch=True,accept_downloads=True)
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda e:errors.append(e.text[:240]) if e.type=='error' else None)
  p.add_init_script("""let clock=0,queue=[];performance.now=()=>clock
   window.requestAnimationFrame=f=>queue.push(f)
   window.step=ms=>{clock+=ms;let q=queue;queue=[];q.forEach(f=>f(clock))}
   localStorage.setItem('skydash.v1','{"xp":7321,"look":5}')""")
  if not gpu:p.add_init_script("""const get=WebGL2RenderingContext.prototype.getExtension
   WebGL2RenderingContext.prototype.getExtension=function(k){return k.includes('disjoint_timer')?null:get.call(this,k)}""")
  p.goto(Path('index.html').resolve().as_uri()+'?profile=shift',timeout=180000)
  p.wait_for_function('document.body.dataset.ready',polling=40,timeout=180000)
  p.evaluate("step(600);for(const k of ['settings','tab1','sound','back'])document.querySelector('[data-action='+k+']').click();document.getElementById('performanceReport').click();step(2300);step(0)")
  for i in range(10):
   p.evaluate('step(30000)')
   if gpu and i%2==0:
    p.screenshot(path='proof/v22/minute-'+str(i//2+1)+'.jpg',type='jpeg',quality=92,timeout=180000)
    print('District',i//2+1,p.evaluate("[ink.dataset.clock,ink.dataset.safe]"),flush=True)
  assert not errors,errors
  with p.expect_download(timeout=120000) as task:p.evaluate("document.getElementById('performanceReport').click()")
  result=json.loads(Path(task.value.path()).read_text())
  assert result['activeTicks']==18000 and result['result']=='win' and result['rescued']==193,result
  assert len(result['minutes'])==5 and result['worldDraws']>=10,result
  if not gpu:assert not result['gpuTimers']
  assert p.evaluate("JSON.parse(localStorage.getItem('skydash.v1')).xp===7321")
  print('PASS benchmark, 193 rescues, five reports, save protected, timer API',result['gpuTimers'],flush=True)
  assert not errors,errors
  p.close()
 b.close()
Path('proof/v22/trace.json').write_text(json.dumps(dict(build=hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),controlledClock=True,audioDisabledForThirtySecondSteps=True,shiftTicks=18000,rescued=193,reportDownloaded=True,minutes=5,extensionWithheldTest=True,saveUnchanged=True),indent=2)+'\n')
