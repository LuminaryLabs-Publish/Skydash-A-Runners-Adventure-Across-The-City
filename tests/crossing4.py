"""Record a deterministic 680 m run by replaying actual keys through the release HTML."""
from preview import *
import json,subprocess,hashlib,base64
target=Path(sys.argv[1]).resolve()
frames=Path(sys.argv[2]).resolve()
frames.mkdir(exist_ok=True,parents=True)
tape=json.loads(Path('proof/v4/crossing-inputs.json').read_text())
stride=int(sys.argv[3]) if len(sys.argv)>3 else 8
assert 4800%stride==0
observe=Path('tests/profile.py').read_text().split('observe="""')[1].split('"""')[0]
report={'source':hashlib.sha256(target.read_bytes()).hexdigest(),'method':'Chromium with controlled animation frames. Input edge events on DOM. Frames sampled from view and ink before presentation. No physical FPS claim.','samples':[],'strideTicks':stride,'errors':[]}
with sync_playwright() as pw:
 b=browser(pw);p=b.new_page(viewport={'width':864,'height':486})
 p.set_default_timeout(130000);p.add_init_script(observe)
 p.on('pageerror',lambda e:report['errors'].append(str(e)))
 p.on('console',lambda m:report['errors'].append(m.text[:200]) if m.type=='error' else None)
 p.goto(target.as_uri());p.wait_for_function('document.body.dataset.ready',polling=80);p.evaluate('document.fonts.ready')
 p.evaluate("""moves=>{
 step(1000);const select=k=>document.querySelector('[data-action="'+k+'"]').click()
 select('city');step(600);select('launchCity');step(2200)
 document.getAnimations().forEach(a=>a.finish());step(0)
 let tick=0
 const output=document.createElement('canvas')
 output.width=864;output.height=486;const g=output.getContext('2d',{alpha:false})
 window.capture=target=>{
  let advanced=false
  const forward=k=>{if(k>tick){step((k-tick)*1000/60);advanced=true;tick=k}}
  while(moves.length&&moves[0][0]<target){
   const [when,code,on]=moves.shift()
   forward(when);window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
  }
  forward(target)
  if(!advanced)step(0)
  g.drawImage(view,0,0,864,486);g.drawImage(ink,0,0,864,486)
  const gl=view.getContext('webgl2')
  return {frame:output.toDataURL('image/jpeg',.925).split(',')[1],state:{tick,mode:ink.dataset.mode,ward:+ink.dataset.ward,safe:+ink.dataset.safe,home:+ink.dataset.residents,line:+ink.dataset.line,loc:view.dataset.position,calls:gpu.info.render.calls,tris:gpu.info.render.triangles,geoms:gpu.info.memory.geometries,tex:gpu.info.memory.textures,graphics:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}}
 }
 }""",tape['moves'])
 for n in range(0,4801,stride):
  tick=p.evaluate('t=>capture(t)',n)
  state=tick['state'];report['samples'].append(state)
  (frames/('%04d.jpg'%(n//stride))).write_bytes(base64.b64decode(tick['frame']))
  assert state['mode']=='play',state
  if n%360==0:print(n,state['ward'],state['loc'],state['safe'],state['calls'],state['tris'],flush=True)
 expected=tape['expected'];assert state['ward']==expected['ward'] and state['safe']==expected['safe'] and abs(float(state['loc'].split(',')[2])-expected['local'])<.05,(expected,state)
 assert not report['errors'],report['errors']
 print('PASS crossing',state,flush=True)
 Path('proof/v4/crossing.json').write_text(json.dumps(report,indent=1))
 b.close()
