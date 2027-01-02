"""Film selected real-time passages from unmodified HTML, using only menu and keyboard input."""
from preview import *
import json,base64,hashlib
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
target=Path(sys.argv[1]).resolve()
root=Path(sys.argv[2]).resolve()
root.mkdir(parents=True,exist_ok=True)
draft=target.name!='index.html'
out=root if draft else Path('proof/v45')
out.mkdir(exist_ok=True)
source=sha(target)
tape=json.loads(Path('proof/v4/crossing-inputs.json').read_bytes())
observe=Path('tests/profile.py').read_text().split('observe="""')[1].split('"""')[0]
def go(keys,jumps):
 return sorted(keys+[(t+i,'Space',i==0) for t in jumps for i in (0,1)])
run=[(0,'KeyW',1)]
# Unlocked Living City starts. A second camera distance is selected through the graphics setting.
plans={
 'downtown':(0,100,[(0,174),(770,1070),(1790,1970),(3810,3990),(4320,4800)],tape['moves']),
 'ironworks':(1,93,[(242,542)],go(run,[66,300,410,534])),
 'highrise':(3,87,[(20,260)],go(run+[(0,'KeyD',1),(96,'KeyD',0)],[30,96,197])),
 'airport':(2,100,[(10,370)],go(run+[(0,'KeyA',1),(77,'KeyA',0),(77,'KeyD',1),(127,'KeyD',0)],[34,77,127,221,290])),
 'harbour':(4,92,[],[])}
for name,key,start,end,release in [('car','KeyA',70,352,277),('heli','KeyD',108,426,326)]:
 plans[name]=(None,94,[(start,end)],go([(0,key,1),(85,'KeyW',1),(89,key,0),(159,'KeyW',0),(release,'KeyW',1)],[120,release]))
# Air Dash control tape from tests/route.mjs escape, first runner. No replay or save injection.
ev=go(run+[(845,'KeyD',1),(935,'KeyD',0),(955,'KeyA',1),(970,'KeyA',0),
 (1275,'KeyA',1),(1370,'KeyA',0),(1390,'KeyD',1),(1405,'KeyD',0)],
 [65,170,710,820,885,930,1005,1310,1365,1445,1645,2110,2205,2560,2635,3095])
for code,ts in [('KeyC',[75,125,255,1120,1720,2280,3005]),('KeyE',[175,825,1650,2210,2565,3100])]:
 ev.extend((t+i,code,i==0) for t in ts for i in (0,1))
plans['escape']=(-1,95,[(840,1020),(3100,3280)],sorted(ev))
stage={f.name:sha(f) for f in [target,*sorted(target.parent.glob('*.js'))]}
if not draft:
 assert set(stage)=={'index.html','visibility.js','score.js','models.js'}
 import zipfile
 bundle=Path('../out/Skydash-4.5-NimbleFox.zip')
 assert target==Path('../extracted/index.html').resolve() and bundle.is_file()
 digest=sha(bundle)
 with zipfile.ZipFile(bundle) as z:
  assert stage=={n:hashlib.sha256(z.read(n)).hexdigest() for n in z.namelist()},'Stage differs from ZIP'
 # Confirm the baseline inputs and cameras before the first draw call.
 with zipfile.ZipFile('../prior/Skydash-4.4-Source.zip') as z:
  paired=json.loads(z.read('game/proof/v44/passages.json'))
  paired['downtown']=json.loads(z.read('game/proof/v4/crossing.json'))
  assert z.read('game/proof/v4/crossing-inputs.json')==Path('proof/v4/crossing-inputs.json').read_bytes()
  for key,plan in plans.items():
   assert json.loads(json.dumps(plan))==[paired[key][x] for x in ('node','distance','ranges','moves')],key
 # The original eight runs can be retried individually if a capture is interrupted.
# Amortize protocol traffic, keeping all 4.4 presentation steps and sample times.
def grouped(tasks,n=5):
 for i in range(0,len(tasks),n):yield tasks[i:i+n]
setup="""({node,moves})=>{
 const select=k=>document.querySelector('[data-action="'+k+'"]').click()
 step(1000)
 if(node===-1){select('dispatch');select('escape')}
 else if(node!==null){select('city');if(+ink.dataset.ward!==node)throw Error('Load a save for the requested level before capture')}
 else{const r=Math.random; Math.random=()=>1234/4294967296;select('endless'); Math.random=r}
 document.getAnimations().forEach(a=>{if(isFinite(a.effect.getComputedTiming().endTime))a.finish()})
 const o=document.createElement('canvas');o.width=960;o.height=540
 const g=o.getContext('2d',{alpha:false,willReadFrequently:true})
 function picture(overlay=true){
  g.drawImage(view,0,0,960,540);if(overlay)g.drawImage(ink,0,0,960,540)
  return o.toDataURL('image/jpeg',.97).split(',')[1]
 }
 window.arrival=()=>{step(1000/30);return picture(false)}
 let tick=0
 const gl=view.getContext('webgl2'),graphics=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
 window.capture=([target,keep])=>{
  let advanced=false
  const forward=k=>{if(k>tick){step((k-tick)*1000/60);advanced=true;tick=k}}
  while(moves.length&&moves[0][0]<target){
   const [when,code,on]=moves.shift();forward(when)
   window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
  }
  forward(target);if(!advanced)step(0)
  const v=view.dataset,i=ink.dataset,r=gpu.info
  return {frame:keep?picture():null,state:{tick,mode:i.mode,ward:+i.ward||0,safe:+i.safe,home:+i.residents||0,line:+i.line,loc:v.position,base:v.surface,pose:v.pose,ride:v.riding,district:+i.district,terrain:v.terrain,calls:r.render.calls,tris:r.render.triangles,geoms:r.memory.geometries,tex:r.memory.textures,graphics}}
 }
}"""
def save(name,data):
 (root/(name+'.jpg')).write_bytes(base64.b64decode(data))
def film(b,name):
 node,distance,cuts,moves=plans[name]
 report=dict(source=source,files=stage,node=node,distance=distance,ranges=cuts,moves=moves,samples=[],errors=[],strideTicks=2,
  method='Stepped Chromium DOM key events on the staged build, High graphics, dynamic shadows off. 30 Hz realtime excerpts, unselected intervals advanced at most 48 ticks per frame. Vehicle seed 1234. No device performance claim.')
 p=b.new_page(viewport={'width':960,'height':540})
 p.set_default_timeout(140000)
 p.add_init_script(observe+';localStorage.setItem("skydash.v1",JSON.stringify({detail:3,shadows:false,distance:'+str(distance)+'}))')
 p.on('pageerror',lambda e:report['errors'].append(str(e)))
 p.on('console',lambda m:report['errors'].append(m.text[:210]) if m.type=='error' else None)
 p.goto(target.as_uri());p.wait_for_function('document.body.dataset.ready',polling=80)
 p.evaluate('document.fonts.ready');p.evaluate(setup,dict(node=node,moves=moves))
 if name in ['downtown','harbour']:
  for part in grouped(list(range(63))):
   frames=p.evaluate('list=>list.map(()=>arrival())',part)
   for t,image in zip(part,frames,strict=True):save(f'{name}-intro-{t:02}',image)
  p.evaluate('step(1);step(0)')
 else:p.evaluate('step(2200);step(0)')
 if cuts:
  last=cuts[-1][1]
  wall=0
  scheduled=[]
  for t in range(0,last+1,2):
   keep=any(lo<=t<hi for lo,hi in cuts)
   if keep or t==last or not t%48:scheduled.append([t,keep])
  for part in grouped(scheduled):
   values=p.evaluate('requests=>requests.map(pair=>capture(pair))',part)
   for (t,keep),take in zip(part,values,strict=True):
    s=take['state'];report['samples'].append(s)
    if keep:save(f'{name}-{t:04}',take['frame'])
    assert s['tick']==t and s['mode']=='play',(name,s)
    wall+=s['pose']=='wall'
    if t%300==0 or t==last:print(name,t,s['loc'],s['line'],s['home'],round(time.monotonic()-startTime,1),flush=True)
  if node==0:
   assert (t,s['ward'],s['safe'],s['home'])==(4800,10,60,60) and abs(float(s['loc'].split(',')[2])-tape['expected']['local'])<.05,s
   assert max(a['line'] for a in report['samples'])>=12
  if node==-1:
   assert s['safe']==41 and any(a['pose']=='wall' and a['tick']>=840 for a in report['samples']),s
  if node==None:
   assert any(a['base']==name and a['line']>0 for a in report['samples']) and s['base']=='roof',s
  if node in [2,3]:assert wall>=8,(name,wall)
 p.close()
 assert not report['errors'],report['errors']
 (root/f'{name}.json').write_text(json.dumps(report,indent=1))
 if node==0:
  f=root/'crossing.json' if draft else Path('proof/v45/crossing.json')
  f.write_text(json.dumps(report,indent=1))
if __name__=='__main__':
 startTime=time.monotonic()
 def batch(names):
  # Each worker owns its Playwright connection and private browser process.
  # Pages share neither a world nor browser storage. All routes are replayed.
  with sync_playwright() as pw:
   b=browser(pw)
   try:
    for name in names:film(b,name)
   finally:b.close()
 if not sys.argv[3:] and os.environ.get('FILM_WORKERS')=='2':
  from concurrent.futures import ThreadPoolExecutor
  groups=[['downtown','car'],['heli','escape','ironworks','highrise','airport','harbour']]
  assert sorted(sum(groups,[]))==sorted(plans)
  with ThreadPoolExecutor(max_workers=2) as pool:
   list(pool.map(batch,groups))
 else:batch(sys.argv[3:] or plans)
 if not draft:assert digest==sha(bundle)
 assert stage=={f.name:sha(f) for f in [target,*sorted(target.parent.glob('*.js'))]},'Stage changed during capture'
 if all((root/f'{name}.json').exists() for name in plans):
  records={name:json.loads((root/f'{name}.json').read_bytes()) for name in plans}
  assert all(q['files']==stage and not q['errors'] for q in records.values())
  assert all(q['moves']==json.loads(json.dumps(plans[k][3])) for k,q in records.items())
  assert len(list(root.glob('*.jpg')))==1713
  rides=[dict(name=k,pos=s['loc'],**s) for k in ['car','heli'] for s in records[k]['samples']]
  (out/'rides.json').write_text(json.dumps(dict(source=source,files=stage,errors=[],shots=rides),indent=1))
  (out/'passages.json').write_text(json.dumps({name:q for name,q in records.items() if name!='downtown'},indent=1))
 print('PASS',source,'draft' if draft else 'staged',flush=True)
