"""Unstepped measurement on an isolated local browser tab. Recording cadence is measured separately."""
from preview import *
import json,statistics,hashlib
data={}
with sync_playwright() as pw:
 b=browser(pw)
 for mode in [True,False]:
  p=openpage(b,False,800,450)
  d=p.context.new_cdp_session(p)
  d.send('Performance.enable')
  def heap():
   point={m['name']:m['value'] for m in d.send('Performance.getMetrics')['metrics']}
   return round(point['JSHeapUsedSize']/1048576,2)
  if mode:p.evaluate("""document.querySelector('[data-action=settings]').click();document.querySelector('[data-action=shadows]').click();document.querySelector('[data-action=back]').click()""")
  p.evaluate("document.querySelector('[data-action=play]').click()")
  p.keyboard.press('Space');p.keyboard.down('w')
  assert p.evaluate("ink.dataset.course==='shift'")
  initial=heap()
  times=p.evaluate("""()=>new Promise(resolve=>{
   const ticks=[]
   function measure(t){ticks.push([t,Number(view.dataset.frames||0),view.width,view.height,view.dataset.tier]);if(ticks.length<92)requestAnimationFrame(measure);else resolve(ticks)}
   requestAnimationFrame(measure)
  })""")
  p.keyboard.up('w')
  delta=[a[0]-b[0] for a,b in zip(times[2:],times[1:-1])]
  draws=times[-1][1]-times[1][1]
  assert p.evaluate("ink.dataset.clock")!='05:00' and min(delta)>0
  end=heap()
  d.send('HeapProfiler.collectGarbage')
  record={'samples':len(delta),'fps':round(1000/statistics.mean(delta),2),'medianMs':round(statistics.median(delta),2),'p95Ms':round(sorted(delta)[int(len(delta)*.95)],2),'heapAtStartMiB':initial,'heapBeforeGCMiB':end,'heapAfterGCMiB':heap(),'resolution':'800x450','buffers':sorted(set('%sx%s'%(f[2],f[3]) for f in times)),'worldFrames':draws,'worldFps':round(draws*1000/sum(delta),2),'finalTier':times[-1][4]}
  data['shadow' if mode else 'lightweight']=record
  print(record,flush=True);p.close()
 b.close()
Path('proof/perf.json').write_text(json.dumps({'game':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'environment':'Chromium / software SwiftShader. Real animation frames. No physical GPU or phone.',**data},indent=2))
