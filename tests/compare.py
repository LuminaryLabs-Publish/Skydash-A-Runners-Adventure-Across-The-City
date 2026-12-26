"""Compare repeated full-buffer profiles and their unmodified in-game captures."""
import json,statistics,hashlib
import numpy as np
from PIL import Image
from pathlib import Path
folder=Path('proof/mobile')
build=hashlib.sha256(Path('index.html').read_bytes()).hexdigest()
assert build==json.load(open('proof/candidate.json'))['game']
read=lambda name:json.loads((folder/(name+'.json')).read_text())
tests={tag:[read(tag+i) for i in ['', '2', '3']] for tag in ('before','after')}
for tag,runs in tests.items():
 assert all(x['build']==runs[0]['build'] for x in runs)
assert tests['after'][0]['build']==build
report=dict(build=build,baseline=tests['before'][0]['build'],sample='Median of three separate 32-frame trials, same touch viewport and 60 Hz simulation route. Wall time includes readback. Software SwiftShader.')
for name in ['portrait','landscape']:
 timeline=tests['before'][0][name]['timeline']
 item={}
 for tag,runs in tests.items():
  values=[trial[name] for trial in runs]
  assert all(d['timeline']==timeline and d['samples']==32 and d['buffers']==tests['before'][0][name]['buffers'] for d in values)
  item[tag]={k:statistics.median(d[k] for d in values) for k in ['fps','medianMs','p95Ms','calls','triangles']}
  item[tag]['fpsByTrial']=[d['fps'] for d in values]
 for key in ['fps','calls','triangles']:item[key+'ChangePercent']=round((item['after'][key]/item['before'][key]-1)*100,1)
 def pixels(tag):return np.array(Image.open(folder/(tag+'-'+name+'-wall.jpg')).convert('RGB'),dtype=np.float32)
 item['meanAbsoluteWallRGBDifferenceOf255']=round(float(np.abs(pixels('after')-pixels('before')).mean()),3)
 item['hudTimelineMatched']=True
 report[name]=item
 print(name,item,flush=True)
(folder/'comparison.json').write_text(json.dumps(report,indent=2))
