"""Regress camera-depth sensitivity. Each comparison redraws one frozen WebGL scene."""
from preview import browser,sync_playwright
from pathlib import Path
import hashlib,json,sys
observe=Path('tests/profile.py').read_text().split('observe="""')[1].split('"""')[0]
def probe(b,source,city=False):
 p=b.new_page(viewport={'width':768,'height':432});p.set_default_timeout(140000)
 p.add_init_script(observe)
 p.on('pageerror',lambda e:print('ERROR',str(e)[:160],flush=True))
 p.goto(source.resolve().as_uri())
 p.wait_for_function('document.body.dataset.ready',polling=60)
 p.evaluate("""city=>{
  step(900);const rand=Math.random;Math.random=()=>1234/4294967296
  const click=a=>document.querySelector('[data-action="'+a+'"]').click()
  if(city){click('city');step(520);click('launchCity')}else click('endless')
  Math.random=rand
  if(!arrive.hidden)click('skip')
  step(0);document.getAnimations().forEach(a=>a.finish())
  window.checkDepth=ms=>{
   step(ms);step(0)
   const gl=view.getContext('webgl2')
   const c=eye,r=gpu,g=stage,n=c.near,f=c.far
   const read=m=>{
    c.near=n*m;c.updateProjectionMatrix();r.render(g,c)
    const out=new Uint8Array(view.width*view.height*4)
    gl.readPixels(0,0,view.width,view.height,gl.RGBA,gl.UNSIGNED_BYTE,out);return out
   }
   const base=read(1),same=read(1),alt=read(1.03125)
   c.near=n;c.updateProjectionMatrix()
   const diff=(a,b)=>{let changed=0,small=0,centre=0
    for(let i=0;i<a.length;i+=4){
     const v=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
     if(v>8)small++
     if(v>36){changed++;const x=(i>>2)%view.width
      if(x>view.width*.23&&x<view.width*.77)centre++}
    }
    return {changed,small,centre}
   }
   return {position:view.dataset.position,near:n,far:f,w:view.width,h:view.height,repeat:diff(base,same),sensitive:diff(base,alt),draws:r.info.render.calls,triangles:r.info.render.triangles}
  }
 }""",city)
 p.keyboard.down('w');samples=[]
 for k,ms in enumerate([0,290,320,410,160,170,200,230,185,230,205,200]):
  if k==4:p.keyboard.press('Space')
  samples.append(p.evaluate('ms=>checkDepth(ms)',ms))
 assert len({x['position'] for x in samples})>=10
 sums=lambda part,key:sum(x[part][key] for x in samples)
 data={'build':hashlib.sha256(source.read_bytes()).hexdigest(),'route':'living' if city else 'endless','repeated':sums('repeat','changed'),'changed':sums('sensitive','changed'),'mild':sums('sensitive','small'),'center':sums('sensitive','centre'),'samples':samples}
 print({k:v for k,v in data.items() if k!='samples'},flush=True);p.close();return data
if __name__=='__main__':
 with sync_playwright() as pw:
  b=browser(pw)
  for path in sys.argv[1:]:
   key='baseline' if 'before' in path else 'city' if path=='city' else 'candidate'
   report=probe(b,Path(path if key!='city' else 'index.html'),key=='city')
   Path('proof/v4/depth-'+key+'.json').write_text(json.dumps(report,indent=2))
  b.close()
