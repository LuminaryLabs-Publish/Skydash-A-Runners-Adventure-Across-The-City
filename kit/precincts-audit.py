"""Open every production sheet and match each named object to its shipped GLB."""
import bpy, json, hashlib, struct
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
root=Path(__file__).resolve().parent
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def read(path):return json.loads(path.read_text())
report={}
state=read(root/'precincts-receipt.json')['outputs']['state']
for name in 'Patios Citadels Utilities Markers Gardens Carriages Havens Keepsakes'.split():
 doc=read(root/(name+'.nexus'))
 family=doc['id'][5:]
 sheet=root.parent.parent/'editable'/(name+'.blend')
 preview=root.parent.parent/'media'/(name+'.png')
 bpy.ops.wm.open_mainfile(filepath=str(sheet),load_ui=False)
 scene=bpy.context.scene
 obs={o.name:o for o in scene.objects if o.type=='MESH'}
 assert set(obs)==set(state[family]['files'])
 assert struct.unpack('>II',preview.read_bytes()[16:24])==(scene.render.resolution_x,scene.render.resolution_y)
 records=read(root.parent/'proof'/'v44'/(family+'.json'))
 for row in doc['recipes']:
  key=row['id'];obj=obs[key]
  assert obj['sha256']==sha(root/'models'/(key+'.glb'))==state[family]['files'][key]
  assert obj['borough']==row['borough'] and obj['design']==row['design']
  assert len(obj.data.polygons)==records[key]['triangles']
  for p in obj.bound_box:
   x,y,z=world_to_camera_view(scene,scene.camera,obj.matrix_world@Vector(p))
   assert 0<x<1 and 0<y<1 and scene.camera.data.clip_start<z<scene.camera.data.clip_end,(key,x,y,z)
 report[name]=dict(objects=len(obs),sheet=sha(sheet),preview=sha(preview))
assert sum(r['objects'] for r in report.values())==300
(root.parent/'proof'/'v44'/'precincts-sheets.json').write_text(json.dumps(report,indent=2)+'\n')
print('Verified eight editable sheets, 300 named, camera-framed assets.')
# Make one 20 x 15 contact print directly from the reopened editable objects.
# Interleave the two 25-item grids last to finish the final five rows.
import math
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.world=bpy.data.worlds.new('Cloud');sc.world.color=(.30,.45,.63)
sc.render.engine='CYCLES';sc.cycles.samples=2;sc.cycles.use_denoising=False
sc.view_settings.view_transform='Standard'
sc.render.resolution_percentage=100
sc.render.resolution_x=2400;sc.render.resolution_y=1800
def sun(pos,power,col):
 d=bpy.data.lights.new('Sun','SUN');d.energy=power;d.color=col
 o=bpy.data.objects.new('Sun',d);sc.collection.objects.link(o)
 o.location=pos;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
sun((-3,-5,6),2.45,(1,.95,.89));sun((6,4,3),1.42,(.59,.74,1))
cam=bpy.data.cameras.new('Contact camera');c=bpy.data.objects.new('Camera',cam)
sc.collection.objects.link(c);sc.camera=c;cam.type='ORTHO';cam.ortho_scale=60
c.location=(0,-80,0);c.rotation_euler=(math.pi*.5,0,0)
i=0
for name in report:
 rows=read(root/(name+'.nexus'))['recipes']
 with bpy.data.libraries.load(str(root.parent.parent/'editable'/(name+'.blend')),link=False) as (a,b):
  b.objects=[row['id'] for row in rows]
 cols=5 if len(rows)==25 else 10
 for j,obj in enumerate(b.objects):
  assert obj and obj.name==rows[j]['id']
  sc.collection.objects.link(obj)
  obj.location.x+=3*((i%20-9.5)-(j%cols-(cols-1)*.5))
  obj.location.z+=3*((7-i//20)-((len(rows)//cols-1)*.5-j//cols))
  i+=1
assert i==300
sc.render.image_settings.file_format='PNG'
sc.render.filepath=str(root.parent/'proof'/'v44'/'precincts-grid.png')
bpy.ops.render.render(write_still=True)
