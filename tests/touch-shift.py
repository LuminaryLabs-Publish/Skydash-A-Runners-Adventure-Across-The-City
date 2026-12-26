"""Play all five minutes from the actual touch menu and tap restart. No keyboard or save edits."""
from preview import *
from record import routes,digest
import json
route=routes[0];out=route['outcome']
dst=Path('proof/mobile');dst.mkdir(exist_ok=True)
commands={frame:(movement,tap) for frame,movement,tap in route['moves']}
checks={frame:[safe,n] for frame,safe,n,_ in route['checks']}
def point(selector,id=1,dx=0,dy=0):
 r=p.locator(selector).bounding_box()
 return {'id':id,'x':round(r['x']+r['width']*(.5+.3*dx)),'y':round(r['y']+r['height']*(.5+.3*dy))}
def tap(selector):
 q=point(selector);p.touchscreen.tap(q['x'],q['y'])
def touch(kind,ps=[]):d.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=ps))
def settle():p.evaluate('document.getAnimations().forEach(a=>a.finish());step(0)')
def heap():
 d.send('HeapProfiler.collectGarbage')
 return round(next(t['value'] for t in d.send('Performance.getMetrics')['metrics'] if t['name']=='JSHeapUsedSize')/1048576,2)
with sync_playwright() as pw:
 b=browser(pw);p=openpage(b,True,360,640,touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 d=p.context.new_cdp_session(p);d.send('Performance.enable')
 p.evaluate('step(1150)');settle()
 tap('.s-play');p.evaluate('step(130)');tap('.s-play');p.evaluate('step(360)');settle()
 assert p.locator('#arrive').is_visible()
 tap('#arrive button');settle()
 assert p.evaluate('ink.dataset.clock')=='05:00'
 sticks={s:point('#pad',1,('d' in s)-('a' in s),('s' in s)-('w' in s)) for s in ['w','s','wa','wd']}
 buttons={key:point('[data-control='+name+']',2) for key,name in [('e','act'),('j','jump'),('c','slide')]}
 last=0;holding=False;count=0;memory=[]
 for frame in sorted(set(commands)|set(checks)|{0,18000}):
  seen=p.evaluate("n=>{step(n);return [+ink.dataset.safe,+ink.dataset.line]}",(frame-last)*1000/60)
  last=frame
  if frame in checks:
   assert seen==checks[frame],(frame,seen,checks[frame])
   count+=1
  if frame%3600==0:
   memory.append(heap());print('Touch shift',frame//60,'seconds',seen,'MiB',memory[-1],flush=True)
   shot(p,'mobile/touch-'+str(frame//60))
  if frame not in commands:continue
  if holding:touch('End')
  move,action=commands[frame]
  points=([sticks[move]] if move else [])+[buttons[k] for k in action]
  if points:touch('Start',points)
  holding=bool(points)
 if holding:touch('End')
 body=p.locator('body').inner_text()
 saved=p.evaluate("JSON.parse(localStorage.getItem('skydash.v1'))")
 for r in saved.get('records',{}).values():
  r['samples']=len(r.pop('track',[]))
 assert count==60 and 'CITY SAFE' in body and saved['xp']==out['xp'] and saved['evacuated']==out['safe'] and saved['best']==out['score'],(count,body,saved)
 settle();tap('[data-action=play]');p.evaluate('step(2200)');settle()
 assert p.evaluate("ink.dataset.clock==='05:00'&&ink.dataset.line==='0'&&ink.dataset.safe==='0'") and not errors,errors
 (dst/'touch-shift.json').write_text(json.dumps(dict(build=digest,environment='Chromium touch emulation, controlled presentation clock, 360x640',commands=len(commands),checks=count,saved=saved,afterGcMiBPerMinute=memory,touchRestart=True,errors=errors),indent=2))
 b.close()
 print('All touch checkpoints, victory, XP save and fresh restart passed')
