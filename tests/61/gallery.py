"""Review correctly timed snapshots and joins in the source viewer."""
from preview import *
from PIL import Image,ImageDraw,ImageStat
import json
root=Path(os.environ['CAPTURE'])
out=Path('proof/v61')
legs=json.loads(Path('src/runbook.json').read_text())['Circuit']['legs']
gallery=out/'gallery'
gallery.mkdir(exist_ok=True)
errs=[];logs=[]
with sync_playwright() as pw:
 b=browser(pw)
 p=b.new_page(viewport={'width':748,'height':420})
 p.set_default_timeout(170000)
 p.on('pageerror',lambda e:errs.append(str(e)))
 p.on('console',lambda e:errs.append(e.text[:300]) if e.type=='error' else None)
 p.add_init_script("""let clock=0,queue=[];performance.now=()=>clock;window.requestAnimationFrame=f=>queue.push(f);
 window.step=ms=>{clock+=ms;const next=queue;queue=[];next.forEach(f=>f(clock))}
 localStorage.setItem('skydash.v1',JSON.stringify({arrival:false,detail:2,sound:false}))""")
 p.goto((root/'review.html').as_uri())
 p.wait_for_function('document.body.dataset.ready',polling=50)
 p.evaluate('step(600)')
 def show(key):
  dat=json.loads((root/(key+'.json')).read_text())
  state=p.evaluate("""file=>{let a=reviewSave(file);step(17);step(17);
   document.getAnimations().forEach(x=>{if(isFinite(x.effect.getComputedTiming().endTime))x.finish()})
   return [ink.dataset.section,view.dataset.position,view.dataset.pieces,...a]}""",dat)
  assert not errs,errs
  return state
 for i,leg in enumerate(legs):
  key=leg['id']
  row=show(key)
  assert row[0]==key
  print(key,row,flush=True)
  p.wait_for_function("document.getElementById('outgoing').hidden",polling=40)
  p.screenshot(path=str(gallery/(key+'.jpg')),quality=93)
  logs.append(row)
 grid=Image.new('RGB',(4*374,5*236),'#0b1733')
 d=ImageDraw.Draw(grid)
 for i,leg in enumerate(legs):
  x=i%4*374;y=i//4*236
  frame=Image.open(gallery/(leg['id']+'.jpg'))
  assert ImageStat.Stat(frame).stddev[0]>20
  grid.paste(frame.resize((374,210)),(x,y))
  d.text((x+8,y+216),f"{i+1:02}   {leg['name']}   /   {500*i:,} m",fill='#bcfffa')
 grid.save(out/'gallery.jpg',quality=94)
 p.set_viewport_size({'width':456,'height':256})
 joins=[];entries=[]
 for i in range(1,21):
  row=show('seam'+str(i))
  assert row[0]==legs[i-1]['id']
  entries.append(row[0])
  p.keyboard.down('KeyW')
  snapshots=p.evaluate("""()=>Array.from({length:12},()=>{step(1000/60);return [ink.dataset.section,view.dataset.frames,view.dataset.position,view.dataset.pose,ink.dataset.mode]})""")
  p.keyboard.up('KeyW')
  assert not errs and snapshots[-1][0]==legs[i%20]['id'] and all(s[-1]=='play' for s in snapshots),(i,snapshots,errs)
  points=[list(map(float,k[2].split(','))) for k in snapshots]
  assert all(abs(v[2]-u[2])<.5 for u,v in zip(points,points[1:]))
  joins.append(snapshots)
  print('Join',i,row[0],snapshots[-1][0],flush=True)
 b.close()
(out/'gallery.json').write_text(json.dumps(dict(viewer='Same source plus isolated save loader',screens=logs,entries=entries,joins=joins,errors=errs),indent=1))
