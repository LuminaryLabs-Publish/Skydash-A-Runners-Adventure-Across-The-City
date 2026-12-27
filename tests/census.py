"""Inspect actual world submissions and time identical, stationary frames with a GPU drain.
Pass selection is diagnostic only. Gameplay capture always renders the complete scene.
"""
from preview import *
import hashlib, json, statistics
tag=sys.argv[1]
path=Path(sys.argv[2] if len(sys.argv)>2 else 'index.html')
dst=Path('proof/v22')
dst.mkdir(exist_ok=True)
report=dict(build=hashlib.sha256(path.read_bytes()).hexdigest(),viewport=[844,390],method='Stationary warmed touch frame. Wall milliseconds include readPixels. JS submission can include driver stalls. Isolated omissions are diagnostic only.')
observe="""window.nativeNow=performance.now.bind(performance)
let clock=0,jobs=[]
performance.now=()=>clock
window.requestAnimationFrame=f=>jobs.push(f)
window.step=ms=>{clock+=ms;let q=jobs;jobs=[];q.forEach(f=>f(clock))}
window.__THREE_DEVTOOLS__=new EventTarget()
__THREE_DEVTOOLS__.addEventListener('observe',({detail:s})=>{
 if(!s.isScene)return
 s.onAfterRender=function(r,s,c){if(c.isPerspectiveCamera){window.gpu=r;window.eye=c;window.stage=s}}
})"""
with sync_playwright() as pw:
 b=browser(pw);p=b.new_page(viewport={'width':844,'height':390},has_touch=True,device_scale_factor=1)
 p.add_init_script(observe)
 p.goto(path.resolve().as_uri(),timeout=120000)
 p.wait_for_function("document.body.dataset.ready&&document.body.dataset.ready!=='error'",polling=50,timeout=120000)
 p.evaluate("""()=>{step(600);document.querySelector('[data-action=play]').click()
 if(!arrive.hidden)document.querySelector('[data-action=skip]').click()
 step(0);step(0)}""")
 p.keyboard.down('w')
 p.evaluate("step(330);step(320);step(0)")
 d=p.context.new_cdp_session(p)
 report['heap']=d.send('Runtime.getHeapUsage')
 report.update(p.evaluate("""()=>{
  const gl=gpu.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),draw=gpu.renderBufferDirect,px=new Uint8Array(4)
  const totals={},models={}
  let pass='census'
  gpu.renderBufferDirect=function(c,s,g,m,o,...rest){
    const group=m.name||m.type,tag=o.parent?.name+' '+o.name+' '+group
    if(pass==='census'){
      const old=gpu.info.render.triangles
      draw.call(this,c,s,g,m,o,...rest)
      const n=gpu.info.render.triangles-old
      const t=totals[group]??={triangles:0,draws:0}
      t.triangles+=n;t.draws++
      models[tag]=(models[tag]||0)+n
      return
    }
    if(pass==='noParticles'&&g.attributes.tint&&g.attributes.origin||
       pass==='noBanks'&&m.uniforms?.origin&&m.uniforms?.time||
       pass==='noPbr'&&m.isMeshStandardMaterial||
       pass==='noInk'&&o.userData.ink||pass==='noAlpha'&&m.transparent||pass==='noWorld')return
    return draw.call(this,c,s,g,m,o,...rest)
  }
  const times={},drain=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
  gpu.render(stage,eye);drain()
  for(const k of ['full','noInk','noParticles','noBanks','noPbr','noAlpha','noWorld','full','noWorld','noAlpha','noPbr','noBanks','noParticles','noInk','full']){
    pass=k
    const t=nativeNow();gpu.render(stage,eye);const submit=nativeNow()-t;drain()
    ;(times[k]??=[]).push([submit,nativeNow()-t])
  }
  gpu.renderBufferDirect=draw
  return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'masked',gpuTimer:!!gl.getExtension('EXT_disjoint_timer_query_webgl2'),totals,models,times}
 }"""))
 b.close()
print(report['renderer'],report['gpuTimer'],report['totals'],report['times'],flush=True)
(dst/(tag+'-census.json')).write_text(json.dumps(report,indent=2)+'\n')
