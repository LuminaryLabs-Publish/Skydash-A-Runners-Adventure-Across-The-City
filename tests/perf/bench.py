"""Direct A/B/C. Same inputs in the unchanged games, alternating browser order every four ticks."""
from preview import *
import json,statistics,math,hashlib,itertools
src=[Path(f).resolve() for f in sys.argv[1:]]
assert len(src)==3,'Supply 5.3, original 6.0 and performance 6.0 in that order'
observe=Path('tests/profile.py').read_text().split('observe="""')[1].split('"""')[0]
tape=json.loads(Path('.agent/skydash-kit/reports/ward-0-corner.json').read_bytes())
high=os.getenv('SKYDASH_HIGH')=='1'
label=os.getenv('LABEL','high-motion' if high else 'bench')
report={'method':'Chromium SwiftShader, 640x360 CSS, Medium at 80 percent, sound and shadows off. Same 60 Hz key input, 12 warmup frames then 48 measured per segment. All six page orders, four frames per turn, twice per segment. Every measured sample uses the game RAF callback and a single synchronous WebGL pixel read to finish GPU work. No omitted draws in measured frames. Includes simulation, HUD and renderer. Route seeks outside measurements use a single step per key change.','versions':['5.3','6.0','6.0 performance'],'builds':[hashlib.sha256(f.read_bytes()).hexdigest() for f in src],'errors':[],'segments':{}}
if high:
 report['method']=report['method'].replace('Medium at 80 percent','High at 100 percent').replace('48 measured','24 measured').replace('twice per','once per')
def save():
 Path('proof/perf/'+label+'.json').write_text(json.dumps(report,indent=1))
def launch(p,f):
 p.set_default_timeout(170000)
 p.on('pageerror',lambda e:report['errors'].append(str(e)))
 p.on('console',lambda e:report['errors'].append(e.text[:450]) if e.type=='error' else None)
 settings=';localStorage.setItem("skydash.v1",JSON.stringify({detail:2,scale:80,arrival:false,sound:false,shadows:false}))'
 if high:settings=settings.replace('detail:2,scale:80','detail:3,scale:100')
 p.add_init_script(observe+settings)
 p.goto(f.as_uri());p.wait_for_function('document.body.dataset.ready==="true"',polling=60)
 p.evaluate("""moves=>{
  let tick=0,i=0,tracing=false
  const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
  const press=a=>document.querySelector('[data-action='+a+']').click()
  step(600);press('city');press('launchCity');step(40);key('KeyW',1);draw(950)
  for(let n=0;n<12;n++)draw(1000/60)
  key('Space',1)
  function input(dest){
   while(i<moves.length&&moves[i][0]<dest){
    const [at,code,on]=moves[i++]
    if(at>tick){step((at-tick)*1000/60);tick=at}
    key(code,on)
   }
  }
  window.frames4=()=>Array.from({length:4},()=>{
   if(tracing)input(tick+1)
   tick++
   const v=draw(1000/60)
   return [...v,view.dataset.position,view.dataset.pose,ink.dataset.mode,+view.dataset.frames,+view.dataset.tier,eye.fov]
  })
  window.seek=target=>{
   if(!tracing){
    key('KeyW',0);key('Space',0);press('pause');press('play');press('accept')
    step(2200);step(0);tick=0;tracing=true
   }
   const next=target-12
   input(next)
   if(next>tick)step((next-tick)*1000/60)
   tick=next
   for(let n=0;n<3;n++)frames4()
   return [ink.dataset.mode,view.dataset.position,view.width,view.height]
  }
 }""",tape['moves'])
def stats(rows):
 dt=[r[0] for r in rows];ordered=sorted(dt)
 return dict(count=len(dt),totalMs=round(sum(dt),2),medianMs=round(statistics.median(dt),2),meanMs=round(statistics.mean(dt),2),
  p95=round(ordered[math.ceil(.95*len(dt))-1],2),p99=round(ordered[math.ceil(.99*len(dt))-1],2),
  longest=[dt.index(max(dt)),round(max(dt),2)],over50ms=sum(x>50 for x in dt),over250ms=[i for i,t in enumerate(dt) if t>250],
  calls=statistics.median(q[1] for q in rows),tris=statistics.median(q[2] for q in rows),sizes=sorted(set('%sx%s'%(q[3],q[4]) for q in rows)))
def run(pages,tag,target):
 data=[[],[],[]]
 if target:
  for p in pages:print(tag,p.evaluate('t=>seek(t)',target),flush=True)
 orders=list(itertools.permutations(range(3)))*(1 if high else 2)
 for order in orders:
  for k in order:data[k]+=pages[k].evaluate('frames4()')
 q=[stats(rows) for rows in data]
 result={'beginTickAfterSeek':target,'summary':q,'frames':data,
 'equalBuffers':all(x[3:5]==y[3:5]==z[3:5] for x,y,z in zip(*data)),
 'equalPositions53':all(x[7]==z[7] for x,y,z in zip(*data)),
 'equalState60':all(y[1:]==z[1:] for x,y,z in zip(*data))}
 report['segments'][tag]=result
 for v in q:print(tag,v['medianMs'],v['meanMs'],v['p95'],v['sizes'],flush=True)
 print('matched',result['equalBuffers'],result['equalPositions53'],result['equalState60'],flush=True)
 save()
 assert not report['errors'],report['errors']
 assert result['equalBuffers'] and result['equalState60']
 if high:assert all(r[3:5]==[640,360] and r[11]==2 for q in data for r in q)
 assert all(r[9]=='play' for q in data for r in q)
 assert all(b[10]-a[10]==1 for q in data for a,b in zip(q,q[1:]))
with sync_playwright() as pw:
 b=browser(pw);pages=[]
 report['chromium']=b.version
 for f in src:
  p=b.new_page(viewport=dict(width=640,height=360));launch(p,f)
  print('Ready',f,flush=True)
  pages.append(p)
 report['renderer']=pages[-1].evaluate("""()=>{const gl=gpu.getContext();return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}""")
 run(pages,'jump',0)
 run(pages,'wall',588)
 run(pages,'rooftops',800)
 report['combined']=[stats(sum([s['frames'][k] for s in report['segments'].values()],[])) for k in range(3)]
 save()
 b.close()
