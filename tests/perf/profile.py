"""Diagnose a real jump frame. Disabled draws are for counterfactual cost measurement only."""
from preview import *
import hashlib,json,statistics as stats
observe=Path('tests/profile.py').read_text().split('observe="""')[1].split('"""')[0]
def launch(b,f,detail=2,width=640,errors=None):
 p=b.new_page(viewport=dict(width=width,height=round(width*9/16)))
 p.set_default_timeout(140000)
 if errors is None:errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:errors.append(e.text[:500]) if e.type=='error' else None)
 p.add_init_script(observe+f';localStorage.setItem("skydash.v1",JSON.stringify({{detail:{detail},scale:80,arrival:false,sound:false,shadows:false}}))')
 p.goto(Path(f).resolve().as_uri());p.wait_for_function('document.body.dataset.ready==="true"',polling=60)
 p.evaluate("""()=>{step(600);for(const a of ['city','launchCity'])document.querySelector('[data-action='+a+']').click();step(40);window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));draw(950);for(let i=0;i<12;i++)draw(1000/60);window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}));draw(180)}""")
 return p
probe="""()=>{
 const nativeNow=Performance.prototype.now.bind(performance),gl=gpu.getContext(), px=new Uint8Array(4)
 function fence(){gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return nativeNow()}
 const proto=gpu.renderBufferDirect
 let times=[],exclude='',record=false
 gpu.renderBufferDirect=function(...args){
  const [cam,s,g,m,o]=args
  let family=m.fragmentShader?.includes('clearance')?'shield':m.fragmentShader?.includes('nearDetail')?'architecture':m.isMeshStandardMaterial?'pbr':o.isBatchedMesh?'multi':m.fragmentShader?.includes('FAR_TILE')?(m.defines?.FAR_TILE?'far':m.defines?.STONE?'stone':'compact'):m.type
  if(exclude==='all'||exclude===family||(exclude==='tex'&&['compact','shield','architecture','stone','pbr'].includes(family)))return
  if(record){
   const a=fence()
   proto.apply(this,args)
   const b=fence()
   times.push([family,m.name||'',o.name||o.parent?.name||'',m.id,o.id,g.index?.count??g.attributes.position.count,o.count??1,b-a])
  }else proto.apply(this,args)
 }
 window.testScene=(ex='',profile=false)=>{
  times=[];exclude=ex;record=profile
  const t=fence()
  gpu.render(stage,eye)
  const now=nativeNow(),end=fence()
  return [end-t,now-t,times]
 }
 return [view.width,view.height,view.dataset.position,Array.from(gpu.getContext().getSupportedExtensions())]
}"""
if __name__=='__main__':
 for f in sys.argv[1:]:
  r={'file':f,'build':hashlib.sha256(Path(f).read_bytes()).hexdigest(),'errors':[]}
  with sync_playwright() as pw:
   b=browser(pw);p=launch(b,f,errors=r['errors'])
   r['setup']=p.evaluate(probe);print(f,r['setup'][:3],r['errors'],flush=True)
   r['byDraw']=[p.evaluate("testScene('',true)") for _ in range(4)]
   from collections import defaultdict
   sums=defaultdict(float)
   for frame in r['byDraw']:
    for a in frame[2]:sums[a[0]]+=a[-1]/4
   print('draws with fences',dict(sorted(((k,round(v,2)) for k,v in sums.items()),key=lambda a:-a[1])),flush=True)
   cases=['','all','tex']+[k for k,v in sums.items() if v>=12]
   r['cases']={k:[] for k in cases}
   for i in range(6):
    for x in cases if i%2==0 else cases[::-1]:
     r['cases'][x].append(p.evaluate("x=>testScene(x)",x)[:2])
   for k,v in r['cases'].items():
    print('skip',k or 'none','ms',round(stats.median(q[0] for q in v),1),'submit',round(stats.median(q[1] for q in v),1),flush=True)
   b.close()
  Path('proof/perf/profile-'+r['build'][:8]+'.json').write_text(json.dumps(r))
