import json,sys,datetime
from pathlib import Path
p=Path('spine.json')
data=json.loads(p.read_text())
phase,batch,result,next_step=sys.argv[1:]
data['evidence'].append(dict(phase=phase,batch=batch,outcome=result,next=next_step,utc=datetime.datetime.now(datetime.timezone.utc).isoformat()))
p.write_text(json.dumps(data,indent=2,ensure_ascii=False))
print(len(data['evidence']),batch)
