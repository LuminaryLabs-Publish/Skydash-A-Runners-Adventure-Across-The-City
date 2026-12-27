import bpy,json,sys,os,math
from mathutils import Vector,Quaternion
from math import radians
doc=json.load(open(sys.argv[-1]));family=doc['id']
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.world=bpy.data.worlds.new('Powder')
sc.world.color=(.43,.52,.68)
sc.render.engine='CYCLES';sc.cycles.samples=8;sc.cycles.use_denoising=False
sc.view_settings.view_transform='Standard'
sc.render.resolution_percentage=100;cols={'blocks': 10, 'landings': 7, 'motors': 7, 'aircraft': 5, 'railcars': 5, 'elevators': 5, 'links': 5, 'roadbeds': 8, 'fixtures': 5, 'beacons': 5,'traversal':10,'fleet':5,'rigging':5,'facades':8,'gear':5,'hazards':6,'landmarks':10,'navigation':5,'powers':5,'preferences':5,'crew':5,'city':10,'roofs':8,'course':6,'props':7,'motion':5}[family];unit={'navigation':242,'powers':242,'preferences':242,'crew':224,'city':156,'motion':218}.get(family,178);sc.render.resolution_x=unit*cols;sc.render.resolution_y=unit*len(doc['recipes'])//cols
cam=bpy.data.cameras.new('Camera');c=bpy.data.objects.new('Camera',cam);sc.collection.objects.link(c);sc.camera=c;cam.type='ORTHO'
theta=radians(14 if family in ['crew','navigation','powers','preferences'] else 30)
c.location=(0,-36*math.cos(theta),36*math.sin(theta))
c.rotation_euler=(Vector((0,0,0))-c.location).to_track_quat('-Z','Y').to_euler()

cam.ortho_scale=max(cols,len(doc["recipes"])/cols)*3
right=Vector((1,0,0));up=Vector((0,math.sin(theta),math.cos(theta)))
def bounds(objects):
 return [o.matrix_world@Vector(b) for o in objects for b in o.bound_box]
def bbox(points,v):
 pp=[p.dot(v) for p in points];return min(pp),max(pp)
records={}
for i,rec in enumerate(doc['recipes']):
 name=rec['id']; before=set(bpy.data.objects)
 bpy.ops.import_scene.gltf(filepath=os.path.abspath('models/'+name+'.glb'))
 objects=[o for o in bpy.data.objects if o not in before and o.type=='MESH']
 assert len(objects)>0
 for o in objects:
  assert all(math.isfinite(v) for a in o.data.vertices for v in a.co)
  assert len(o.data.materials)>0 and len(o.data.polygons)>0
 stats={'triangles':sum(len(o.data.polygons) for o in objects),'meshes':len(objects),'nodes':[o.name for o in objects]}
 records[name]=stats
 if family=='crew' and i<20:assert len(objects)==10
 root=bpy.data.objects.new(name,None);sc.collection.objects.link(root)
 for o in objects:
  o.parent=root
  if family=='crew' and i<20 and (o.name.startswith('Arm') or o.name.startswith('Leg')):
   o.rotation_euler.x+=(-1 if 'Arm' in o.name else 1)*(-1 if 'L' in o.name else 1)*(.064+.009*(i%4))
 root.rotation_euler.z=radians(([-27,28,146,-20][i%4]) if family=='crew' else (-18 if name.startswith("ui-") else -31))
 if family=='crew' and i>=20:root.rotation_euler.z=radians(152 if i>=25 else -24)
 bpy.context.view_layer.update()
 pts=bounds(objects);x0,x1=bbox(pts,right);z0,z1=bbox(pts,up)
 scale=min(2.31/(z1-z0),2.56/(x1-x0))
 root.scale=(scale,)*3
 x=(i%cols-(cols-1)*.5)*3;y=((len(doc['recipes'])/cols-1)*.5-i//cols)*3
 root.location=right*(x-(x0+x1)*scale*.5)+up*(y+.062-(z0+z1)*scale*.5)
def area(pos,power,size,col):
 data=bpy.data.lights.new('Softbox','AREA');o=bpy.data.objects.new('Light',data)
 sc.collection.objects.link(o);o.location=pos;data.energy=power;data.size=size;data.color=col
 o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
area((-6,-10,13),2400,8,(1,.89,.79));area((6,8,9),1850,7,(.7,.88,1))
sc.render.film_transparent=True
sc.render.filepath=os.path.abspath('../renders/'+family+'-alpha.png')
json.dump(records,open('../proof/'+family+'.json','w'),indent=2)
bpy.ops.render.render(write_still=True)


