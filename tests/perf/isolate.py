"""One-change controls on the frozen origin. Never build or ship diagnostic materials."""
from profile import launch
from preview import *
import hashlib,json,statistics as stats
original=Path(sys.argv[1]);opt=Path(sys.argv[2])
test="""()=>{
 const now=Performance.prototype.now.bind(performance),gl=gpu.getContext(),bytes=new Uint8Array(4)
 const fence=()=>{gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,bytes);return now()}
 const main=stage.children.find(m=>m.visible&&m.material?.fragmentShader?.includes('nearDetail'))
 if(!main)throw Error('No architecture group')
 const model=main.material
 const packed=!!model.uniforms.boxRecords
 const shade={original:model}
 if(!packed){
  const compact=stage.children.find(m=>m.material?.name==='enamel compact'&&!m.material.fragmentShader.includes('nearDetail')&&!m.material.fragmentShader.includes('clearance')).material
  const far=compact.clone()
  far.uniforms=compact.uniforms;far.defines={...far.defines,FAR_TILE:1}
  shade.compact=compact;shade.distant=far
 }
 let hit
 const f=gpu.renderBufferDirect
 gpu.renderBufferDirect=function(...args){
  if(args[4]!==main)return f.apply(this,args)
  const t=fence()
  f.apply(this,args)
  hit=fence()-t
 }
 window.measureBox=function(name){
  main.material=shade[name]
  hit=null;gpu.render(stage,eye);fence()
  if(hit===null)throw Error('Architecture draw missing')
  return hit
 }
 return {variants:Object.keys(shade),instances:packed?null:main.count,location:view.dataset.position,buffer:[view.width,view.height],projection:eye.projectionMatrix.toArray()}
}"""
report=dict(method='Frozen first-jump scene. Flush GPU immediately before and after the actual architectural draw. All other draws stay in place. Indirect cost estimates only. The source switches surface shading in memory and keeps the same geometry, visibility, texture settings and preceding depth. Distant uses the 5.3 vertex-lit branch on the 6.0 geometry. Compact is the 6.0 base shader without the glass and hazard additions. Neither diagnostic material ships.',errors=[],results=[])
with sync_playwright() as pw:
 b=browser(pw);pages=[]
 for path in (original,opt):
  p=launch(b,path,errors=report['errors'])
  d=p.evaluate(test)
  d.update(hash=hashlib.sha256(path.read_bytes()).hexdigest(),samples={k:[] for k in d['variants']})
  print(path,d['location'],d['variants'],flush=True)
  report['results'].append(d);pages.append(p)
 assert all(report['results'][0][k]==report['results'][1][k] for k in ('projection','location','buffer'))
 order=[(i,k) for i,d in enumerate(report['results']) for k in d['variants']]
 for j in range(18):
  keys=order[j%4:]+order[:j%4]
  if j%8>=4:keys=keys[::-1]
  for i,k in keys:
   ms=pages[i].evaluate('key=>measureBox(key)',k)
   if j>=2:report['results'][i]['samples'][k].append(ms)
 b.close()
assert not report['errors'],report['errors']
for d in report['results']:
 d['medianMs']={k:round(stats.median(v),2) for k,v in d['samples'].items()}
 print(d['medianMs'])
Path('proof/perf/isolate.json').write_text(json.dumps(report,indent=1))
