"""Real gameplay snapshots, replayed through v4 Continue in the built client."""
from preview import *
import json
from PIL import Image,ImageDraw
out=Path('proof/v61')
screens=out/'screens'
screens.mkdir(parents=True,exist_ok=True)
profiles=json.loads(Path('src/runbook.json').read_text())['Circuit']['legs']
captures=Path(os.environ['CAPTURE'])
errors=[]
report=[]
with sync_playwright() as pw:
 b=browser(pw)
 p=b.new_page(viewport=dict(width=760,height=428))
 p.set_default_timeout(125000)
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:errors.append(e.text[:350]) if e.type=='error' else None)
 p.add_init_script("""let clock=0,queue=[];performance.now=()=>clock;window.requestAnimationFrame=f=>queue.push(f);
 window.step=ms=>{clock+=ms;const next=queue;queue=[];next.forEach(f=>f(clock))}
 window.action=a=>document.querySelector('#overlay [data-action='+a+'], #hud [data-action='+a+']').click()
 localStorage.setItem('skydash.v1',JSON.stringify({detail:2,arrival:false,sound:false,scale:95}))
 """)
 p.goto(Path('index.html').resolve().as_uri())
 p.wait_for_function('document.body.dataset.ready',polling=50)
 assert not errors,errors
 for i,item in enumerate(profiles):
  key=item['id']
  data=(captures/(key+'.json')).read_text()
  p.evaluate("d=>localStorage.setItem('skydash.city.v4',d)",data)
  p.reload()
  p.wait_for_function('document.body.dataset.ready',polling=50)
  p.evaluate("document.fonts.ready")
  state=p.evaluate("""()=>{step(700);action('city');action('continueCity');step(17);step(17);
   return [ink.dataset.section,ink.dataset.lap,view.dataset.position,ink.dataset.mode,view.dataset.pieces]}""")
  assert not errors and state[0]==key and state[3]=='play',(key,state,errors)
  p.evaluate("document.getAnimations().forEach(a=>{if(isFinite(a.effect.getComputedTiming().endTime))a.finish()})")
  p.wait_for_function("document.getElementById('outgoing').hidden",polling=40)
  p.screenshot(path=str(screens/(key+'.jpg')),quality=89)
  report.append([key,state])
  print(i+1,key,state,flush=True)
 # Enter with a real fallback slot. A new run must be confirmed when a
 # suspended trip exists, even when it was recovered from the backup.
 p.evaluate("d=>{localStorage.setItem('skydash.city.v4.old',d);localStorage.removeItem('skydash.city.v4')}",(captures/'homecoming.json').read_text())
 p.reload();p.wait_for_function('document.body.dataset.ready',polling=50)
 p.evaluate("step(700);action('endless');step(50)")
 assert p.evaluate('ink.dataset.section')=='downtown',errors
 p.keyboard.down('w')
 p.evaluate('step(450)')
 p.keyboard.up('w')
 assert p.evaluate('ink.dataset.mode')=='play'
 p.evaluate("action('pause');action('settings');action('tab3');action('circuit');action('back');action('title');action('accept');step(100)")
 assert p.evaluate("JSON.parse(localStorage.getItem('skydash.v1')).circuit") is False
 p.evaluate("action('city');action('launchCity');step(120)")
 confirm=p.locator('#overlay [data-action=launchCity]').inner_text(timeout=5000)
 print('Recovery',confirm,flush=True)
 assert 'replace run?' in confirm.casefold()
 p.evaluate("action('launchCity');step(120)")
 state=p.evaluate("""()=>[ink.dataset.course,ink.dataset.mode,ink.dataset.section||'',JSON.parse(localStorage.getItem('skydash.city.v4')).run.circuit]""")
 print('Classic launch',state,flush=True)
 assert state==['city','play','',False],(state,errors)
 b.close()
assert not errors,errors
(out/'render.json').write_text(json.dumps(dict(frames=report,errors=errors,endless=True,classic=True,recoveredPrompt=confirm,classicState=state),indent=2))
grid=Image.new('RGB',(4*380,5*240),'#0b1733')
d=ImageDraw.Draw(grid)
for i,item in enumerate(profiles):
 x=i%4*380;y=i//4*240
 grid.paste(Image.open(screens/(item['id']+'.jpg')).resize((380,214)),(x,y))
 d.text((x+8,y+219),f"{i+1:02}   {item['name']}   /   {500*i:,} m",fill='#bcfffa')
grid.save(out/'circuit.jpg',quality=92)
