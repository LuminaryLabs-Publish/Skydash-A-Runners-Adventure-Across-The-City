"""Compare settled High performance with real, uninterrupted browser RAF callbacks."""
from preview import *
import hashlib,json,statistics as stats,math
files=[Path(k).resolve() for k in sys.argv[1:]]
assert len(files)==2
out={'method':'Alternating live High on the first roof. Both builds use 640x360 at native scale with audio, intro and shadows off. Normal RAF, no game clock override or instrumented draws. Keep the other page on the actual pause menu. Eight warmups per block and 24 measured frames. Flush once at each block boundary to distinguish submission time from queue completion. Alternate ABBA / BAAB with the updated build first.','builds':[hashlib.sha256(k.read_bytes()).hexdigest() for k in files],'errors':[],'samples':[]}
def persist(): Path('proof/perf/live-pairs.json').write_text(json.dumps(out,indent=1))
ready="""async()=>{
 const wait=()=>new Promise(requestAnimationFrame)
 const gl=view.getContext('webgl2')
 const bytes=new Uint8Array(4)
 const flush=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
 const press=a=>document.querySelector('[data-action='+a+']').click()
 const clock=()=>performance.now()
 const collect=async count=>{
  let n=+view.dataset.frames,start=clock(),r=[]
  for(let i=0;i<count;){
   await wait()
   if(clock()-start>120000)throw Error('Game stopped: '+document.body.dataset.page)
   const f=+view.dataset.frames
   if(f===n)continue
   r.push([clock(),f,view.width,view.height,+view.dataset.tier,view.dataset.position,ink.dataset.mode])
   n=f;i++
  }
  return r
 }
 window.sampleBlock=async()=>{
  press('resume')
  await collect(8)
  flush()
  const start=clock()
  const rows=await collect(24)
  const submit=clock()-start
  flush()
  const done=clock()-start
  press('pause')
  await wait();await wait()
  flush()
  return {rows,start,submit,done}
 }
 press('city');press('launchCity')
 await collect(12)
 press('pause')
 await wait();await wait();flush()
 return document.body.dataset.page
}"""
with sync_playwright() as pw:
 b=browser(pw);pages=[]
 for k,f in enumerate(files):
  p=b.new_page(viewport=dict(width=640,height=360));p.set_default_timeout(135000)
  p.on('pageerror',lambda e:out['errors'].append(str(e)))
  p.on('console',lambda m:out['errors'].append(m.text[:300]) if m.type=='error' else None)
  p.add_init_script('localStorage.setItem("skydash.v1",JSON.stringify({arrival:false,detail:3,scale:100,sound:false,shadows:false}))')
  p.goto(f.as_uri());p.wait_for_function('document.body.dataset.ready==="true"')
  assert p.evaluate(ready)=='pause'
  print('Warm',k,flush=True);pages.append(p)
 for k in [0,1,1,0,1,0,0,1]:
  p=pages[k];other=pages[1-k]
  p.bring_to_front()
  before=other.evaluate('view.dataset.frames')
  q=p.evaluate('sampleBlock()')
  assert other.evaluate('view.dataset.frames')==before
  assert all(r[2:5]==[640,360,2] and r[6]=='play' and r[5]=='0.00,0.00,1.55' for r in q['rows']),q['rows'][:3]
  assert all(y[1]==x[1]+1 for x,y in zip(q['rows'],q['rows'][1:]))
  q['page']=k
  print(k,round(q['submit']/24,1),round(q['done']/24,1),flush=True)
  out['samples'].append(q);persist()
 b.close()
assert not out['errors'],out['errors']
out['summary']=[]
for k in [0,1]:
 rows=[r for r in out['samples'] if r['page']==k]
 dt=[b[0]-a[0] for r in rows for a,b in zip([[r['start']]]+r['rows'][:-1],r['rows'])]
 m=dict(count=len(dt),medianMs=round(stats.median(dt),2),meanMs=round(stats.mean(dt),2),p95Ms=round(sorted(dt)[math.ceil(.95*len(dt))-1],2),p99Ms=round(max(dt),2),endToEndPerFrameMs=round(sum(r['done'] for r in rows)/len(dt),2))
 out['summary'].append(m)
 print(m,flush=True)
persist()
