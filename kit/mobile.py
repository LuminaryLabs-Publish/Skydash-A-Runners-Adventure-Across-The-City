"""Capture the same 20 runner recipes without their subpixel bevels for GPU instancing.
Run with Blender from the project root. The geometry, colors and pivots come from the master.
"""
import json,sys,tempfile,runpy,os
from pathlib import Path
from mathutils import Euler,Vector
kit=Path(__file__).resolve().parent
with tempfile.TemporaryDirectory() as folder:
 spec=Path(folder)/'none.json'
 spec.write_text('{"recipes":[]}')
 sys.argv.append(str(spec))
 try:
  runner=runpy.run_path(str(kit/'model.py'))['runner']
 finally:sys.argv.pop()
output={}
def node(name='body',origin=(0,0,0),bev=.014):
 global pivot,parts
 pivot=Vector(origin)
 parts=rows[name]=[]
def solid(p,s,c,rot=(0,0,0),n=4,taper=1):
 assert n==4 and taper==1
 x,y,z=Vector(p)-pivot
 q=Euler(rot).to_quaternion()
 # Blender +Z up into the same right-handed Y-up frame as the GLB importer.
 pose=[x,z,-y,s[0],s[2],s[1]]
 if any(rot):pose.extend([q.x,q.z,-q.y,q.w])
 parts.append([runner.__globals__['grade'](c)]+[round(v,6) or 0 for v in pose])
runner.__globals__.update(node=node,end=lambda:None,solid=solid)
for recipe in json.loads((kit/'factories/crew.nexus').read_text())['recipes']:
 if recipe['variant']>=20:continue
 rows=output[recipe['id']]={}
 runner(recipe)
 assert len(rows)==10
assert len(output)==20
(kit.parent/'src/runner-parts.json').write_text(json.dumps(output,separators=(',',':'))+'\n')
print(len(output),'runner profiles;',sum(len(a) for r in output.values() for a in r.values()),'colored solids')
