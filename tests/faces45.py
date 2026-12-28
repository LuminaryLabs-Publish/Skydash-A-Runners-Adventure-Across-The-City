"""Second pass for exact repeated triangles, including sloped faces and multi-node GLBs.
Compare triangles inside the same mesh/node in local space at 10 micrometre precision.
Opposite-winding faces can be intentional (two-sided decals). No inter-node test here.
"""
import numpy as np,json,hashlib,struct,collections
from pathlib import Path
from collections import Counter
def inspect(path):
 raw=path.read_bytes();n=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+n])
 def vals(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']]
  assert 'byteStride' not in v
  return np.frombuffer(raw,{5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']],a['count']*(3 if a['type']=='VEC3' else 1),28+n+v.get('byteOffset',0)+a.get('byteOffset',0))
 result=Counter();hits=[]
 for node in g['nodes']:
  result['nodes']+=1
  seen={}
  for p in g['meshes'][node['mesh']]['primitives']:
   pts=np.rint(vals(p['attributes']['POSITION']).reshape(-1,3).astype(float)*1e5).astype(np.int64)
   coords=list(map(tuple,pts.tolist()))
   ix=vals(p['indices']).reshape(-1,3).tolist()
   result['triangles']+=len(ix)
   for a,b,c in ix:
    x,y,z=coords[a],coords[b],coords[c]
    if x==y or y==z or z==x:
     result['degenerate']+=1;continue
    key=min((x,y,z),(y,z,x),(z,x,y))
    if key in seen:
     result['sameWinding']+=1
     if seen[key]!=p.get('material'):result['differentMaterial']+=1
     if len(hits)<3:hits.append(dict(node=node.get('name'),quantized=key,materials=[seen[key],p.get('material')]))
    elif (key[0],key[2],key[1]) in seen:result['backToBack']+=1
    seen[key]=p.get('material')
 return result,hits
report=dict(build=hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),models=0,totals=Counter(),repeated={})
for path in sorted(Path('kit/models').glob('*.glb')):
 out,hits=inspect(path);report['models']+=1;report['totals'].update(out)
 if hits:report['repeated'][path.stem]=dict(counts=out,samples=hits)
assert report['models']==2670 and report['totals']['nodes']==2871 and report['totals']['triangles']==json.loads(Path('kit/mobile-receipt.json').read_bytes())['counts']['triangles']
assert not report['repeated'],report['repeated'].keys()
Path('proof/v45/faces.json').write_text(json.dumps(report))
print(report['totals'],Counter(k.rsplit('-',1)[0] for k in report['repeated']))
