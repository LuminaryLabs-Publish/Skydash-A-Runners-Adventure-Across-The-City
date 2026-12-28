"""Inspect coplanar, axis-aligned, outward-facing rectangular faces in every static GLB.
Tests true rectangle intersections. Skips slanted faces and rig assemblies."""
import numpy as np,json,sys,struct,itertools,collections
from pathlib import Path
def inspect(path):
 raw=path.read_bytes();n=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+n])
 def vals(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']]
  return np.frombuffer(raw,{5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']],a['count']*(3 if a['type']=='VEC3' else 1),28+n+v.get('byteOffset',0)+a.get('byteOffset',0))
 if len(g['nodes'])!=1:return []
 planes=collections.defaultdict(list)
 for p in g['meshes'][0]['primitives']:
  a=vals(p['attributes']['POSITION']).reshape(-1,3);tri=vals(p['indices']).reshape(-1,3)
  normals=vals(p['attributes']['NORMAL']).reshape(-1,3)
  verts=(a*1e5).round().astype(int)
  normal=(normals*1e5).round().astype(int)
  face=normal[tri[:,0]];indices=np.where((np.abs(face).sum(1)==100000)&(np.abs(face).max(1)==100000)&(normal[tri[:,1]]==face).all(1)&(normal[tri[:,2]]==face).all(1))[0]
  if not len(indices):continue
  pts=verts[tri[indices]];lo=pts.min(1);hi=pts.max(1);rects=collections.defaultdict(list)
  for j,q in enumerate(indices):
   axis=int(abs(face[q]).argmax())
   if lo[j,axis]!=hi[j,axis]:continue
   i,k=(axis+1)%3,(axis+2)%3
   box=tuple(int(y) for y in (lo[j,i],lo[j,k],hi[j,i],hi[j,k]))
   if box[0]>=box[2] or box[1]>=box[3]:continue
   pts2=set((int(row[i]),int(row[k])) for row in pts[j])
   if not all(x in (box[0],box[2]) and y in (box[1],box[3])for x,y in pts2):continue
   key=(axis,int(face[q,axis]//100000),int(lo[j,axis]))
   r=rects[(key,box)]
   complete=False
   for prev in r:
    if len(pts2|prev)==4 and abs(sum(q[0] for q in pts2&prev)-box[0]-box[2])<=1 and abs(sum(q[1] for q in pts2&prev)-box[1]-box[3])<=1:
     planes[key].append((box,p['material']));r.remove(prev);complete=True;break
   if not complete:r.append(pts2)
 hits=[]
 for (axis,sign,plane),group in planes.items():
  for (a,x),(b,y) in itertools.combinations(group,2):
   dx=min(a[2],b[2])-max(a[0],b[0]);dy=min(a[3],b[3])-max(a[1],b[1])
   if dx>3 and dy>3 and dx*dy>100000:
    hits.append([round(dx*dy/1e10,6),'xyz'[axis],sign,plane/1e5,[c/1e5 for c in a],[c/1e5 for c in b],x,y])
 return sorted(hits,reverse=True)
data={}
for p in sorted(Path(sys.argv[1]).glob('*.glb')):
 data[p.stem]=inspect(p)
Path('proof/v44/geometry-'+sys.argv[2]+'.json').write_text(json.dumps(data))
totals=collections.defaultdict(list)
for k,rows in data.items():
 if rows:totals[k.rsplit('-',1)[0]].append((k,rows[0],len(rows)))
print('GLBs',len(data),'with hits',sum(bool(i) for i in data.values()))
for k,a in totals.items(): print(k,len(a),sum(v[2] for v in a),max(a,key=lambda q:q[1][0])[:2])
