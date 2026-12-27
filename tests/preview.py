from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,time,os
def browser(pw):
 import shutil,hashlib
 exe=os.environ.get('CHROMIUM') or shutil.which('chromium') or pw.chromium.executable_path
 # A fixed headless package can be staged by the isolated recording environment.
 staged=Path('/tmp/chromium')
 if not os.environ.get('CHROMIUM') and staged.is_file() and hashlib.sha256(staged.read_bytes()).hexdigest()=='59bcdf9126d2aa9598d1904da665558547f1d843d4dba933ca1fe3ebf840f2e6':
  exe=str(staged)
 return pw.chromium.launch(executable_path=exe,headless=True,args=['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist'])
def openpage(b,step=True,width=1280,height=720,touch=False):
 p=b.new_page(viewport={'width':width,'height':height},device_scale_factor=1,has_touch=touch)
 # Asset decompression and shader compilation can take longer on software WebGL.
 p.set_default_timeout(150000)
 p.on("pageerror",lambda e:print('PAGE ERROR',str(e)[:420],flush=True))
 p.on("console",lambda msg: print(msg.type,msg.text[:200],flush=True) if msg.type=='error' else None)
 if step:
  p.add_init_script("""let clock=0,queue=[],count=0;performance.now=()=>clock;
  window.requestAnimationFrame=cb=>{queue.push(cb);return ++count};
  window.step=ms=>{clock+=ms;let q=queue;queue=[];for(const cb of q)cb(clock);return queue.length}""")
 p.goto(Path('index.html').resolve().as_uri(),wait_until='load')
 p.wait_for_function('document.body.dataset.ready',polling=40);p.evaluate('document.fonts.ready')
 if step:p.evaluate("step(0)")
 return p
def shot(p,name):
 p.evaluate("document.getAnimations().forEach(a=>a.finish());if(window.step)step(0)");p.screenshot(path='proof/'+name+'.jpg',type='jpeg',quality=91)
 print(name,p.locator('body').inner_text()[:175].replace('\n',' '),flush=True)
if __name__=='__main__':
 with sync_playwright() as pw:
  b=browser(pw);p=openpage(b);p.evaluate("step(990)");shot(p,'title')
  def act(k):p.evaluate('k=>document.querySelector("[data-action="+k+"]").click()',k)
  act('settings');shot(p,'settings')
  act('tab2');shot(p,'bindings');act('back')
  act('play');p.evaluate("step(390)");shot(p,'landing')
  p.evaluate("step(850)");shot(p,'arrive')
  p.evaluate("step(860)");shot(p,'start')
  p.keyboard.press('p');act('title');p.set_viewport_size({'width':390,'height':844});p.evaluate("window.dispatchEvent(new Event('resize'));step(0)");shot(p,'phone-title')
  act('settings');act('tab2');shot(p,'phone-options')
  b.close()
