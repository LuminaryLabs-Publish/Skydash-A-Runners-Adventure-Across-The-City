"""Cross-model depth check. Test exported cap planes, excluding diagonal trusses.
The placement test independently checks the live transforms over all addresses.
"""
import numpy as np,json,struct
from pathlib import Path
def read(name):
 raw=Path('kit/models/'+name+'.glb').read_bytes()
 n=struct.unpack_from('<I',raw,12)[0];d=json.loads(raw[20:20+n])
 for p in d['meshes'][0]['primitives']:
  def vals(i):
   a=d['accessors'][i];v=d['bufferViews'][a['bufferView']]
   return np.frombuffer(raw,{5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']],a['count']*(3 if a['type']=='VEC3' else 1),28+n+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3)
  yield vals(p['attributes']['POSITION'])[vals(p['indices'])]
def planes(name):
 out=[]
 for t in read(name):
  aligned=t[np.ptp(t[:,:,2],axis=1)<1e-6]
  for f in aligned:out.append((float(f[0,2]),float(f[:,1].min()),float(f[:,1].max())))
 return sorted(set(out))
surfaces={f'{key}-{i}':planes(f'{key}-{i}') for key,n in [('links',20),('cornice',50),('terrace',10)] for i in range(n)}
# Use the real nominal cap planes from the GLBs. Check all possibly shared front
# planes in the overlap bands for every pairing, even before lateral filtering.
def probe(trim):
 hits=0;worst=10
 for tid in range(10):
  faces=surfaces[f'terrace-{tid}']
  assert any(abs(a-9)<1e-5 for a,_,_ in faces)
  for f,ps in surfaces.items():
   if f.startswith('terrace'):continue
   assert any(abs(a-2.5)<1e-5 for a,_,_ in ps)
   for z0,lo,hi in faces:
    if z0<8.65:continue
    for z1,l,h in ps:
     if z1<2.16 or min(hi,h+.044)-max(lo,l+.044)<=.0001:continue
     delta=abs(z0-9-((5.25-trim)/5*z1-2.625))
     worst=min(worst,delta)
     hits+=int(delta<.00005)
 return dict(nearPlanePairs=hits,minimumSeparation=round(worst,6))
report=dict(build=json.loads(Path('proof/candidate.json').read_bytes())['game'],pairs=700,flushControl=probe(0),recessed=probe(.024))
print(report)
assert report['flushControl']['nearPlanePairs']>0
assert report['recessed']['nearPlanePairs']==0
Path('proof/v45/seams.json').write_text(json.dumps(report,indent=2))
