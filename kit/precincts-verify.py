import bpy,json,sys,math,hashlib
from pathlib import Path
from mathutils import Vector
name=Path(sys.argv[-1]).stem
doc=json.load(open(name+'.nexus'))
family=doc['id'][5:];rows=doc['recipes'];proof={}
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.world=bpy.data.worlds.new('Day');sc.world.color=(.26,.42,.64)
sc.render.engine='CYCLES';sc.cycles.samples=3;sc.cycles.use_denoising=False;sc.view_settings.view_transform='Standard'
sc.render.resolution_percentage=100
cols=5 if len(rows)==25 else 10;lines=len(rows)//cols
sc.render.resolution_x=cols*208;sc.render.resolution_y=lines*208
def light(pos,power,tint):
 key=bpy.data.lights.new('Sun','SUN');key.energy=power;key.color=tint
 o=bpy.data.objects.new('Sun',key);sc.collection.objects.link(o);o.location=pos;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
light((-3,-5,6),2.45,(1,.95,.89));light((6,4,3),1.42,(.59,.74,1))
cam=bpy.data.cameras.new('Contact camera');c=bpy.data.objects.new('Camera',cam);sc.collection.objects.link(c);sc.camera=c;cam.type='ORTHO';cam.ortho_scale=max(cols,lines)*3
c.location=(0,-80,0);c.rotation_euler=(math.pi*.5,0,0)
for i,row in enumerate(rows):
 key=row['id']
 bpy.ops.import_scene.gltf(filepath=str(Path('models',key+'.glb').resolve()))
 obs=[o for o in bpy.context.selected_objects if o.type=='MESH']
 assert len(obs)==1
 o=obs[0];o.name=key;assert len(o.data.polygons)>0 and len(o.data.materials)>0
 assert all(math.isfinite(a) for v in o.data.vertices for a in v.co)
 assert all(p.area>1e-7 for p in o.data.polygons)
 digest=hashlib.sha256(Path('models',key+'.glb').read_bytes()).hexdigest()
 assert abs(min(v.co.z for v in o.data.vertices))<1e-5, key
 if family=='haven':
  for p in o.data.polygons:
   pts=[o.data.vertices[i].co for i in p.vertices]
   assert min(v.x for v in pts)>.908 or max(v.x for v in pts)<-.908 or min(v.z for v in pts)>2.58 or min(v.y for v in pts)>.74,key
 dimensions=list(o.dimensions)
 assert all(a<=b+.001 for a,b in zip(dimensions,dict(patio=(4.6,4.6,5.5),citadel=(10,10,77),utility=(3.5,3.5,4.5),obelisk=(6.5,6.5,14),garden=(4.6,4.6,5),carriage=(3,6,2.8),haven=(3.6,3.16,5.5),keepsake=(2.6,2.6,2.8))[family])),(key,dimensions)
 o['borough']=row['borough'];o['design']=row['design'];o['sha256']=digest
 proof[key]=dict(triangles=len(o.data.polygons),sha256=digest,dimensions=dimensions)
 o.rotation_mode='ZXY'
 o.rotation_euler=(math.radians(24 if family in ("garden","patio","keepsake") else 15),0,math.radians(-29))
 bpy.context.view_layer.update()
 pts=[o.matrix_world@Vector(b) for b in o.bound_box]
 lo=Vector([min(p[j] for p in pts) for j in range(3)]);hi=Vector([max(p[j] for p in pts) for j in range(3)])
 factor=2.54/max(hi.x-lo.x,hi.z-lo.z)
 o.scale=(factor,)*3
 o.location=Vector(((i%cols-(cols-1)/2)*3,0,((lines-1)*.5-i//cols)*3))-(hi+lo)*(.5*factor)
 o['native_origin']='+Z up, ground pivot. Clear rotation, location and scale for native size.'
sc.render.image_settings.file_format='PNG';sc.render.filepath=str(Path('../../media/'+name+'.png').resolve())
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(Path('../../editable/'+name+'.blend').resolve()),compress=True)
bpy.ops.render.render(write_still=True)
Path('../proof/v44/'+family+'-import.json').write_text(json.dumps(proof))
print('VALIDATED',name,len(proof))
