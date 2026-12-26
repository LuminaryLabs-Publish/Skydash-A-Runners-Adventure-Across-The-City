"""Check that benchmark inputs, outputs and render-buffer dimensions match for both games."""
import json,hashlib
from pathlib import Path
p=Path('proof/mobile')
read=lambda name:json.loads((p/(name+'.json')).read_text())
before=read('currentBefore')
after=read('currentAfter')
assert before['build']=='175d367c016b747d5cc4982f80eeb138c39e1f185794fd68d677f2321805f1cd'
assert after['build']==hashlib.sha256(Path('index.html').read_bytes()).hexdigest()
report=dict(build=after['build'],baseline=before['build'],method=before['method'],environment='Chromium 143 with SwiftShader in the cloud. Sequential matched views. No concurrent browser captures. No physical phone or GPU.')
for name in ['portrait','landscape']:
 a,b=before[name],after[name]
 assert a['samples']==b['samples']==32 and a['timeline']==b['timeline'] and a['buffers']==b['buffers']
 stats={k:{'before':a[k],'after':b[k],'changePercent':round((b[k]/a[k]-1)*100,1)} for k in ['fps','medianMs','p95Ms','calls','triangles']}
 report[name]=dict(samples=32,buffers=b['buffers'],metrics=stats)
 print(name,stats)
Path('proof/v21/performance.json').write_text(json.dumps(report,indent=2))
