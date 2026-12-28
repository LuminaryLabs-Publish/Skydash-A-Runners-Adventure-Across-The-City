"""Open every production sheet and match each named object to its shipped GLB."""
import bpy, json, hashlib, struct
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
root=Path(__file__).resolve().parent
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def read(path):return json.loads(path.read_text())
report={}
state=read(root/'outposts-receipt.json')['outputs']['state']
for name in 'Roofyards Highrises Frontages Foundries Monuments Stations Vignettes'.split():
 doc=read(root/(name+'.nexus'))
 family=doc['id'][5:]
 sheet=root.parent.parent/'editable'/(name+'.blend')
 preview=root.parent.parent/'media'/(name+'.png')
 bpy.ops.wm.open_mainfile(filepath=str(sheet),load_ui=False)
 scene=bpy.context.scene
 obs={o.name:o for o in scene.objects if o.type=='MESH'}
 assert set(obs)==set(state[family]['files'])
 assert struct.unpack('>II',preview.read_bytes()[16:24])==(scene.render.resolution_x,scene.render.resolution_y)
 records=read(root.parent/'proof'/'v43'/(family+'.json'))
 for row in doc['recipes']:
  key=row['id'];obj=obs[key]
  assert obj['sha256']==sha(root/'models'/(key+'.glb'))==state[family]['files'][key]
  assert obj['borough']==row['borough'] and obj['design']==row['design']
  assert len(obj.data.polygons)==records[key]['triangles']
  for p in obj.bound_box:
   x,y,z=world_to_camera_view(scene,scene.camera,obj.matrix_world@Vector(p))
   assert 0<x<1 and 0<y<1 and scene.camera.data.clip_start<z<scene.camera.data.clip_end,(key,x,y,z)
 report[name]=dict(objects=len(obs),sheet=sha(sheet),preview=sha(preview))
assert sum(r['objects'] for r in report.values())==250
(root.parent/'proof'/'v43'/'outposts-sheets.json').write_text(json.dumps(report,indent=2)+'\n')
print('Verified seven editable sheets, 250 named, camera-framed assets.')
