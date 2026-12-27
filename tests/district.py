"""Pilot and final build, with ordinary keyboard input and controlled RAF."""
from preview import *
import json,hashlib
dst=Path('proof/v30')
tag=sys.argv[1]
report={'sha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'frames':[]}
with sync_playwright() as pw:
 b=browser(pw)
 p=openpage(b,True,960,540)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
 def step(t=0):p.evaluate('n=>step(n)',t)
 def snap(name):
  p.screenshot(path=str(dst/(tag+'-'+name+'.jpg')),quality=92,type='jpeg')
  r=p.evaluate('({terrain:view.dataset.terrain,pose:view.dataset.pose,fov:view.dataset.fov,meters:ink.dataset.clock,followers:ink.dataset.line})')
  report['frames'].append(r);print(r,flush=True)
 step(850)
 p.evaluate("document.querySelector('[data-action=endless]').click();if(!arrive.hidden)document.querySelector('[data-action=skip]').click();document.getAnimations().forEach(a=>a.finish());step(0)")
 snap('start')
 p.keyboard.down('w');p.keyboard.down('d')
 step(500);p.keyboard.press('Space');step(510);step(330);snap('climb')
 step(230);step(210);snap('ledge')
 assert report['frames'][1]['pose']=='wall',report
 assert not errors,errors
 b.close()
 (dst/(tag+'-run.json')).write_text(json.dumps(report,indent=2))
