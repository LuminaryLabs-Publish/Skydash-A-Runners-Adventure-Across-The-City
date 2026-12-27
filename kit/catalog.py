"""Optional Blender model library generated from exported GLBs, never a source of hidden geometry."""
import bpy,sys,json,hashlib,os,math
from pathlib import Path
from mathutils import Vector
os.chdir(Path(__file__).parent)
playable='--playable' in sys.argv
city='--city3' in sys.argv
expansion='--expansion' in sys.argv
ui='--icons' in sys.argv
catalog='../proof/playable-catalog.json' if playable else '../proof/city3-catalog.json' if city else '../proof/expansion-catalog.json' if expansion else '../proof/icon-catalog.json' if ui else '../proof/catalog.json'
count=300 if playable else 160 if city else 80 if expansion else 30 if ui else 200
if '--check' in sys.argv:
 ref=json.load(open(catalog))
 for name,stat in ref.items():
  root=bpy.data.objects.get('Asset • '+name)
  assert root and root.get('model')==name
  assert len(root.children)==stat['meshes']
  assert hashlib.sha256(Path('models/'+name+'.glb').read_bytes()).hexdigest()==root.get('SHA256')
 print('Catalog reopened',len(ref))
else:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 sc=bpy.context.scene
 rec=json.load(open('playable-receipt.json' if playable else 'city-receipt.json' if city else 'expansion-receipt.json' if expansion else 'icons-receipt.json' if ui else 'receipt.json'))['outputs']['state']
 records={}
 for fam,block in rec.items():
  coll=bpy.data.collections.new('Kit • '+fam);sc.collection.children.link(coll)
  info=json.load(open('../proof/'+fam+'.json'))
  assert set(info.keys())==set(block['files'].keys())
  for i,(name,h) in enumerate(block['files'].items()):
   path=Path('models/'+name+'.glb')
   assert hashlib.sha256(path.read_bytes()).hexdigest()==h
   assert name not in records
   root=bpy.data.objects.new('Asset • '+name,None);coll.objects.link(root)
   root['model']=name;root['SHA256']=h;root['family']=fam
   before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(path.resolve()))
   meshes=[o for o in bpy.data.objects if o not in before and o.type=='MESH']
   assert len(meshes)==info[name]['meshes']
   tris=sum(len(o.data.polygons) for o in meshes)
   assert tris==info[name]['triangles']
   assert all(math.isfinite(c) for o in meshes for v in o.data.vertices for c in v.co)
   if fam=='crew' and i<20:assert set(o.name.split('.')[0] for o in meshes)=={'ArmL','ArmR','LegL','LegR','ElbowL','ElbowR','KneeL','KneeR','body','Head'}
   pts=[o.matrix_world@Vector(b) for o in meshes for b in o.bound_box]
   size=[round(max(p[k] for p in pts)-min(p[k] for p in pts),4) for k in range(3)]
   assert all(s>.001 for s in size)
   for o in meshes:
    for owner in list(o.users_collection):owner.objects.unlink(o)
    coll.objects.link(o);o.parent=root
   x,y=((i%10-4.5)*13,(i//10)*17+list(rec).index(fam)*132) if playable else (((i%10-4.5)*10,(i//10)*10+list(rec).index(fam)*63) if city else ((i%5-2)*4, -4*(i//5) - ['navigation','powers','preferences'].index(fam)*10) if ui else {'hazards':((i%6-2.5)*5,-(i//6)*6),'landmarks':((i%10-4.5)*9,18+10*(i//10)),'crew':((i%10-4.5)*2,-(i//10)*3),'city':((i%10-4.5)*12,150+13*(i//10)),'roofs':((i%10-4.5)*18,18+(i//10)*22),'course':((i%10-4.5)*16,236+(i//10)*25),'props':((i%7-3)*14,349+(i//7)*14),'motion':((i%5-2)*9,306+10*(i//5))}[fam])
   root.location=(x,y,-min(p.z for p in pts))
   root.empty_display_size=.125
   records[name]={'family':fam,'sizeXYZm':size,'meshes':len(meshes),'triangles':tris,'sha256':h}
 assert len(records)==count and len(set(x['sha256'] for x in records.values()))==count
 for screen in bpy.data.screens:
  for area in screen.areas:
   if area.type=='VIEW_3D':
    sp=area.spaces.active
    sp.shading.color_type='MATERIAL';sp.shading.show_cavity=True
    sp.region_3d.view_location=(0,-12,1) if ui else (0,-1.5,1)
    sp.region_3d.view_distance=25 if ui else 12;sp.overlay.show_overlays=False
 bpy.ops.object.select_all(action='DESELECT')
 bpy.ops.wm.save_as_mainfile(filepath=str(Path('Skydash-Playable.blend' if playable else 'Skydash-City.blend' if city else 'Skydash-Expansion.blend' if expansion else 'Skydash-Icons.blend' if ui else 'Skydash-Kit.blend').resolve()),compress=True)
 json.dump(records,open(catalog,'w'),indent=2)


