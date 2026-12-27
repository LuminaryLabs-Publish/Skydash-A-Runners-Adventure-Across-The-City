"""Use standard keys through the opening side bridges. Drive only input time."""
from preview import *
import hashlib,json
root=Path('proof/v31')
tag=sys.argv[1] if len(sys.argv)>1 else 'rides'
build=hashlib.sha256(Path('index.html').read_bytes()).hexdigest()
out=dict(build=build,shots=[],errors=[])
with sync_playwright() as pw:
 b=browser(pw)
 for name,key,release in [('car','a',277),('heli','d',326)]:
  p=openpage(b,True,960,540)
  p.on('pageerror',lambda e:out['errors'].append(str(e)))
  p.evaluate("""()=>{
   step(700);const f=Math.random;Math.random=()=>1234/4294967296
   document.querySelector('[data-action=endless]').click();Math.random=f
   if(!arrive.hidden)document.querySelector('[data-action=skip]').click()
   document.getAnimations().forEach(a=>a.finish());step(0)
  }""")
  def t(n):p.evaluate('n=>step(n*1000/60)',n)
  def snap(stage):
   row=p.evaluate("({surface:view.dataset.surface,ride:view.dataset.riding,point:view.dataset.position,followers:ink.dataset.line,state:ink.dataset.mode})")
   out['shots'].append(dict(name=name,stage=stage,**row))
   print(name,stage,row,flush=True)
   p.screenshot(path=str(root/(tag+'-'+name+'-'+stage+'.jpg')),quality=93,type='jpeg')
   assert row['state']=='play'
   return row
  p.keyboard.down(key);t(85);p.keyboard.down('w');t(4);p.keyboard.up(key);t(31)
  p.keyboard.press('Space');t(39);p.keyboard.up('w');t(55)
  ride=snap('board')
  assert ride['surface']==name and int(ride['followers'])>=1
  t(release-214)
  high=snap('carry')
  assert high['ride']==ride['ride'] and int(high['followers'])>=1
  p.keyboard.down('w');p.keyboard.press('Space');t(19)
  assert not snap('jump')['ride']
  t(91 if name=='heli' else 51);p.keyboard.up('w')
  assert snap('exit')['surface']=='roof'
  p.close()
 # The right upper roof requires a timed edge catch from this takeoff.
 p=openpage(b,True,960,540)
 p.on('pageerror',lambda e:out['errors'].append(str(e)))
 p.evaluate('''()=>{step(700);const rand=Math.random;Math.random=()=>1234/4294967296
 document.querySelector('[data-action=endless]').click();Math.random=rand
 if(!arrive.hidden)document.querySelector('[data-action=skip]').click()
 document.getAnimations().forEach(a=>a.finish());step(0)}''')
 name='tower'
 p.keyboard.down('d');t(78);p.keyboard.press('Space');t(68)
 p.keyboard.up('d');t(40)
 assert snap('high')['surface']=='tower'
 p.keyboard.down('w');t(74);p.keyboard.press('Space');t(75)
 p.keyboard.up('w');assert snap('across')['surface']=='tower'
 p.close()
 b.close()
assert not out['errors']
(root/(tag+'.json')).write_text(json.dumps(out,indent=2)+'\n')
