"""Verify the rooftop controls after each expansion in portrait and landscape."""
from preview import *
import json,hashlib
out=dict(build=hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),checks=[],errors=[])
with sync_playwright() as pw:
 b=browser(pw)
 p=openpage(b,True,960,540)
 p.on('pageerror',lambda e:out['errors'].append(str(e)))
 for w,h in [(320,568),(390,844),(568,320),(740,360),(844,390),(960,540),(1280,720),(768,1024)]:
  p.set_viewport_size({'width':w,'height':h})
  p.evaluate("dispatchEvent(new Event('resize'));step(600);document.getAnimations().forEach(a=>a.finish());step(0)")
  for name in ('play','records','settings','locker','guide'):
   sel='.s-'+name
   q=p.locator(sel).bounding_box()
   p.mouse.move(q['x']+.5*q['width'],q['y']+.5*q['height'])
   problems=p.evaluate("""selector=>{
    for(let k=0;k<4;k++)step(85);
    document.getAnimations().forEach(a=>a.finish());step(0);
    const errors=[],rects=[];
    if(!document.querySelector(selector).classList.contains('lit')||!tooltip.hidden)errors.push('focus');
    for (const e of document.querySelectorAll('.station,.station .tag,.home .track,.home .load,.home .express')){
     const a=e.getBoundingClientRect(),b=e.closest('button'),k=b.dataset.action;
     if(document.elementFromPoint(a.x+a.width*.5,a.y+a.height*.5)?.closest('button')!==b)errors.push(k+' center blocked');
     if(!e.classList.contains('station')){
      if(a.left<-.5||a.top<-.5||a.right>innerWidth+.5||a.bottom>innerHeight+.5)errors.push(k+' clipped');
      for(const [other,r] of rects)if(a.left<r.right&&r.left<a.right&&a.top<r.bottom&&r.top<a.bottom)errors.push(k+' crosses '+other);
      rects.push([k,a]);
     }
    }
    return errors
   }""",sel)
   if problems:out['errors'].append([w,h,name,problems])
   out['checks'].append([w,h,name])
   p.mouse.move(1,1)
   p.evaluate("step(100);step(100);step(100)")
  print(w,h,len(out['errors']),flush=True)
 b.close()
assert not out['errors'],out['errors'][:10]
Path('proof/v31/wedge.json').write_text(json.dumps(out,indent=2)+'\n')
print('PASS',len(out['checks']),'focused layouts')
