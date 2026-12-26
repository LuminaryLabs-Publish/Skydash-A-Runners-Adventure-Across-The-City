"""Reopen every portable model in Blender, including the material graph and UVs."""
import bpy,json,hashlib,os
from pathlib import Path
base=Path(__file__).resolve().parents[1]
folder=base/'media/portable'
m=json.loads((folder/'manifest.json').read_text())
assert hashlib.sha256((base/'index.html').read_bytes()).hexdigest()==m['build']
parts=0
for i,(name,item) in enumerate(m['roster'].items()):
 p=folder/item['path']
 assert hashlib.sha256(p.read_bytes()).hexdigest()==item['exported']
 if i%18==0:bpy.ops.wm.read_factory_settings(use_empty=True)
 before=set(bpy.data.objects)
 op=bpy.ops.import_scene.gltf(filepath=str(p))
 objs=[o for o in bpy.data.objects if o not in before and o.type=='MESH']
 assert len(objs)==item['parts'],name
 for obj in objs:
  mesh=obj.data
  assert mesh.uv_layers and mesh.color_attributes and len(mesh.vertices)>0,name
  for mat in mesh.materials:
   nodes=mat.node_tree.nodes
   images=[n.image for n in nodes if n.type=='TEX_IMAGE']
   assert len(images)>=3 and all(im and list(im.size)==[128,128] for im in images),name
   assert any(n.type=='NORMAL_MAP' for n in nodes),name
  parts+=1
 if i%20==19:print('Checked',i+1,'models',parts,'mesh parts',flush=True)
assert parts==410
report=dict(build=m['build'],blender=bpy.app.version_string,reopened=len(m['roster']),mappedParts=parts,texturePNGs=len(m['textures']))
(base/'proof/portable.json').write_text(json.dumps(report,indent=2))
print('Portable library',report)

