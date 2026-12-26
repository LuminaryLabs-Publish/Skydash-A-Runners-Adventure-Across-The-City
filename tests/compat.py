"""Mobile compatibility with WEBGL_multi_draw unavailable. No gameplay state or renderer edits."""
from preview import *
from record import digest
import json
result={'build':digest,'engine':'Chromium touch emulation, WebGL multi-draw withheld','checks':[],'errors':[]}
with sync_playwright() as pw:
 b=browser(pw)
 p=b.new_page(viewport={'width':740,'height':360},has_touch=True,device_scale_factor=1)
 p.on('pageerror',lambda e:result['errors'].append(str(e)[:245]))
 p.add_init_script("""const fn=WebGL2RenderingContext.prototype.getExtension
 WebGL2RenderingContext.prototype.getExtension=function(n){
  return n==='WEBGL_multi_draw'?null:fn.call(this,n)
 }
 let t=0,frames=[]
 performance.now=()=>t
 window.requestAnimationFrame=cb=>frames.push(cb)
 window.step=ms=>{t+=ms;const batch=frames;frames=[];for(const cb of batch)cb(t)}
 """)
 p.goto(Path('index.html').resolve().as_uri(),wait_until='load',timeout=90000)
 p.wait_for_function('document.body.dataset.ready',polling=40,timeout=90000)
 def tick(ms=0):p.evaluate('ms=>{step(ms);document.getAnimations().forEach(a=>a.finish())}',ms)
 def check(ok,name):
  assert ok,name
  print('PASS',name,flush=True)
  result['checks'].append(name)
 def tap(name):
  tick()
  box=p.locator('[data-action='+name+']').bounding_box()
  x=box['x']+box['width']/2;y=box['y']+box['height']/2
  assert 0<=x<740 and 0<=y<360,(name,x,y)
  p.touchscreen.tap(x,y);tick()
 tick(620)
 check(p.evaluate("view.dataset.multidraw==='false'"),'WebGL fallback initialized')
 tap('dispatch')
 check(p.evaluate("document.body.dataset.page==='dispatch'"),'Centered launch target accepts first tap')
 cd=p.context.new_cdp_session(p)
 def event(phase,y):
  pts=[] if phase=='End' else [dict(x=340,y=y,id=4)]
  cd.send('Input.dispatchTouchEvent',dict(type='touch'+phase,touchPoints=pts))
 def swipe(start,end):
  event('Start',start)
  for i in range(1,9):event('Move',round(start+(end-start)*i/8))
  event('End',end);tick()
 for i in range(2):swipe(301,63)
 tick()
 check(p.evaluate('''()=>{let b=document.querySelector('[data-action=echo]').getBoundingClientRect();return document.querySelector('.dispatch').scrollTop>0&&b.bottom<=innerHeight+1}'''),'Finger scroll reaches lower controls in compact landscape')
 tap('echo');check(p.evaluate("!JSON.parse(localStorage.getItem('skydash.v1')).echo"),'Ghost toggle responds to touch after scroll')
 shot(p,'v21/compact')
 for i in range(2):swipe(51,316)
 tap('escape');tick(2200)
 check(p.evaluate("ink.dataset.clock==='01:00'&&ink.dataset.course==='escape'"),'Scroll back and launch a full escape')
 pad=p.locator('#pad').bounding_box()
 cd.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=round(pad['x']+pad['width']*.5),y=round(pad['y']+pad['height']*.2),id=5)]))
 tick(830)
 cd.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
 check(p.evaluate("Number(ink.dataset.line)>0&&Number(view.dataset.frames)>0"),'Fallback renderer draws and the touch stick recruits')
 shot(p,'v21/fallback')
 assert not result['errors'],result['errors']
 b.close()
Path('proof/v21/fallback.json').write_text(json.dumps(result,indent=2))
