"""Capture the inline animation, using a controlled clock with the asset stream held at decode."""
from preview import *
import base64,json,hashlib
out=Path('../frames/boot')
out.mkdir(exist_ok=True,parents=True)
url=Path('index.html').resolve()
with sync_playwright() as pw:
 b=browser(pw)
 runs=[]
 for reduced in [False,True]:
  p=b.new_page(viewport=dict(width=800,height=450),reduced_motion='reduce' if reduced else 'no-preference')
  p.add_init_script('''let jobs=[];performance.now=()=>0;requestAnimationFrame=f=>jobs.push(f);window.step=t=>{const q=jobs;jobs=[];q.forEach(f=>f(t))};Response.prototype.text=()=>new Promise(()=>{})''')
  p.goto(url.as_uri());p.evaluate('document.fonts.ready')
  frames=[]
  for n in (range(60) if not reduced else [0,30,59]):
   p.evaluate('t=>step(t)',n*1000/30)
   data=base64.b64decode(p.evaluate('departure.toDataURL("image/jpeg",.96).split(",")[1]'))
   if not reduced:(out/('%03d.jpg'%n)).write_bytes(data)
   frames.append(hashlib.sha256(data).hexdigest())
   if n==30:p.screenshot(path=str(Path('proof/v60')/('loading-still.jpg' if reduced else 'loading.jpg')),quality=93)
  assert len(set(frames))==(1 if reduced else len(frames))
  runs.append(dict(reduced=reduced,frames=len(frames),unique=len(set(frames))))
  p.close()
 b.close()
Path('proof/v60/loading.json').write_text(json.dumps(dict(build=hashlib.sha256(url.read_bytes()).hexdigest(),runs=runs),indent=2))
print(runs)
