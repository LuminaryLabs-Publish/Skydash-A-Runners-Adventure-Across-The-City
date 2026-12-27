"""Check actual WebGL pixels before and after the first crash pass on both builds."""
from preview import *
import hashlib,json
dst=Path('proof/v31')
observe=Path('tests/profile.py').read_text().split('observe="""')[1].split('"""')[0]
info=json.loads(Path('spine.json').read_text())['v31']
errors=[]
report={'method':'RGB comparison inside the middle 56% of both axes, from the rendered source to the first impact pass. Ignore differences <= 1 code value. Excludes end-of-run collapse.'}
with sync_playwright() as pw:
 b=browser(pw)
 for tag,path in [('baseline',Path(sys.argv[1])),('candidate',Path('index.html'))]:
  digest=hashlib.sha256(path.read_bytes()).hexdigest()
  assert digest==info['baselineHtml' if tag=='baseline' else 'candidate']
  p=b.new_page(viewport={'width':768,'height':432},device_scale_factor=1)
  p.on('pageerror',lambda x:errors.append(str(x)))
  p.add_init_script(observe)
  p.goto(path.resolve().as_uri(),timeout=120000)
  p.wait_for_function('document.body.dataset.ready',polling=50,timeout=150000)
  p.evaluate("""()=>{
   step(800)
   const rand=Math.random;Math.random=()=>1234/4294967296
   document.querySelector('[data-action=endless]').click();Math.random=rand
   if(!arrive.hidden)document.querySelector('[data-action=skip]').click()
   document.getAnimations().forEach(a=>a.finish());step(0)
   const copy=gpu.copyFramebufferToTexture
   const gl=view.getContext('webgl2')
   window.read=()=>{const pixels=new Uint8Array(view.width*view.height*4)
    gl.readPixels(0,0,view.width,view.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    return pixels}
   gpu.copyFramebufferToTexture=function(...args){window.sourcePixels=read();return copy.apply(this,args)}
  }""")
  p.keyboard.down('w')
  data=p.evaluate("""()=>{
   step(1310)
   for(let n=0;n<40&&!window.sourcePixels;n++)step(1000/60)
   if(!window.sourcePixels)throw Error("No impact")
   const a=sourcePixels,b=read(),w=view.width,h=view.height
   const counts=[0,0],changed=[0,0]
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=4*(x+y*w),region=+(Math.max(Math.abs(2*(x+.5)/w-1),Math.abs(2*(y+.5)/h-1))>.56)
    counts[region]++
    if(Math.max(...[0,1,2].map(j=>Math.abs(a[i+j]-b[i+j])))>1)changed[region]++
   }
   return {w,h,counts,changed,crt:view.dataset.crt}
  }""")
  p.keyboard.up('w')
  data['build']=digest
  print(tag,data,flush=True)
  assert data['crt']=='on' and data['changed'][1]>0
  report[tag]=data
  p.screenshot(path=str(dst/('glitch-'+tag+'.jpg')),type='jpeg',quality=95)
  p.close()
 b.close()
assert not errors and report['candidate']['changed'][0]==0
(dst/'clarity.json').write_text(json.dumps(report,indent=2)+'\n')
