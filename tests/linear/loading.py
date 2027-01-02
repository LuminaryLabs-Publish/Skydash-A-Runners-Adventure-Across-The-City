"""Stream the actual standalone HTML over loopback and observe the boot interval.
The first response pauses before the asset tag to test the network wait.
The second uses normal delivery with Worker unavailable and reduced motion.
"""
from preview import Path,sync_playwright,browser
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from threading import Event,Thread
import json,time,os,hashlib,base64
out=Path(os.environ.get('EVIDENCE','proof/linear'));out.mkdir(exist_ok=True,parents=True)
html=Path('index.html').read_bytes()
boundary=html.index(b'<script type="application/octet-stream" id="assets">')
resume=Event()
class Serve(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
  if self.path not in ('/stream','/fallback','/normal'):
   self.send_response(204);self.end_headers();return
  self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8')
  self.send_header('Content-Length',str(len(html)));self.end_headers()
  self.wfile.write(html[:boundary]);self.wfile.flush()
  if self.path=='/stream':resume.wait(140)
  self.wfile.write(html[boundary:])
server=ThreadingHTTPServer(('127.0.0.1',0),Serve)
Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port)
results=[]
with sync_playwright() as pw:
 b=browser(pw)
 for variant,w,h in [('stream',1120,680),('normal',390,844),('fallback',844,390)]:
  page=b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce' if variant=='fallback' else 'no-preference')
  page.set_default_timeout(150000)
  errors=[];workers=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('worker',lambda v:workers.append(v.url.split(':',1)[0]))
  page.on('console',lambda c:errors.append(c.text[:220]) if c.type=='error' else None)
  if variant=='fallback':page.add_init_script('window.Worker=undefined')
  page.add_init_script("""window.watch={frames:0,start:0,last:0,gaps:[],strings:[],writes:0,decode:0}
  if(window.Worker){
   const Send=Worker.prototype.postMessage
   Worker.prototype.postMessage=function(msg,...other){
    if(Array.isArray(msg)){watch.decode++;watch.start=performance.now(); watch.frames=0;watch.last=watch.start;watch.gaps=[]}
    return Send.call(this,msg,...other)
   }
  }
  requestAnimationFrame(function sample(){
   if(!document.body?.dataset.ready){
    let n=performance.now()
    if(watch.last)watch.gaps.push(n-watch.last)
    watch.last=n;watch.frames++
    if(document.body&&document.getElementById('departure')&&!document.body.dataset.page){
     const s=document.body.innerText.trim()
     if(s)watch.strings.push(s.slice(0,100))
    }
    requestAnimationFrame(sample)
   }else watch.ready=performance.now()
  })""")
  # The page is intentionally still streaming. Capture the compositor
  # directly so waiting for fonts or document completion cannot stall it.
  session=page.context.new_cdp_session(page)
  def grab(label):
   png=session.send('Page.captureScreenshot',dict(format='jpeg',quality=86))
   (out/(label+'.jpg')).write_bytes(base64.b64decode(png['data']))
  page.goto(base+'/'+variant,wait_until='commit',timeout=45000)
  page.wait_for_selector('#departure')
  if variant=='stream':
   assert not page.evaluate("document.getElementById('assets')"),'Asset payload arrived early'
   page.wait_for_timeout(365)
   for tag in ('run','leap'):
    assert page.locator('body').inner_text().strip()==''
    grab('boot-'+tag)
    print('capture',tag,flush=True)
    page.wait_for_timeout(510)
   assert (out/'boot-run.jpg').read_bytes()!=(out/'boot-leap.jpg').read_bytes()
   resume.set()
  elif variant=='normal':
   page.wait_for_timeout(400);grab('phone-boot')
  page.wait_for_function("document.body.dataset.ready&&watch.ready",polling=80)
  print('ready',variant,workers,errors,flush=True)
  assert page.evaluate('document.body.dataset.ready')=='true',(errors,page.locator('body').inner_text()[:300])
  page.wait_for_selector('#departure',state='detached')
  assert page.evaluate("document.body.dataset.page==='title'&&!document.querySelector('#boarding,.boot,.planner')")
  assert not page.evaluate("localStorage.getItem('skydash.city.v4')")
  info=page.evaluate("()=>({frames:watch.frames,asyncMs:Math.round(watch.ready-watch.start),gapMs:Math.round(Math.max(...watch.gaps)),strings:watch.strings,decode:watch.decode})")
  assert not info['strings'] and not errors,(errors,info)
  if variant!='fallback':assert info['decode']==1 and len(workers)==2 and info['frames']>2,info
  else:assert len(workers)==0
  point=page.locator('.s-play').bounding_box()
  page.mouse.click(point['x']+point['width']/2,point['y']+point['height']/2)
  page.wait_for_function("document.body.dataset.page==='play'&&ink.dataset.level==='1'")
  assert not page.locator('.planner, [data-action=launchCity]').count()
  assert not errors,errors
  row=dict(variant=variant,viewport=[w,h],workers=len(workers),**info,errors=errors)
  results.append(row);print(row,flush=True)
  page.close()
 b.close()
server.shutdown()
(out/'loading.json').write_text(json.dumps(dict(build=hashlib.sha256(html).hexdigest(),results=results),indent=2)+'\n')
