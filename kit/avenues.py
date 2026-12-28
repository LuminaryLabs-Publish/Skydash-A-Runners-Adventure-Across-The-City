"""Skydash 4.5. Six ornament and traversal families, Blender metres, Z up."""
import bpy,sys,json,runpy,tempfile,math
from math import pi,cos,sin
from pathlib import Path
doc=json.load(open(sys.argv[-1]))
with tempfile.TemporaryDirectory() as tmp:
 blank=Path(tmp)/'blank.json';blank.write_text('{"recipes":[]}')
 sys.argv.append(str(blank));m=runpy.run_path(str(Path(__file__).with_name('model.py')));sys.argv.pop()
B,C,node,end,S=(m[k] for k in ['B','C','node','end','solid'])
ink,navy,blue,glass,ice,sand,steel,coral,leaf,cyan='172e4d','284760','316c90','589bb5','f6f3d9','de994d','6b869c','c85542','3f9883','43dcfa'
sides=(-1,1)
def shaft(x,y,base,h,w,d,t,c,n=4):
 S((x,y,base+h/2),(w,d,h),c,(0,0,0),n,t)
def roof():
 # Stepped rooftop pavilions. Eight silhouettes, ten district elevations.
 h=1.23+k*.114
 B(0,0,.16,4.2,3.72,.32,ink)
 B(0,.1,.31+h/2,3.74,3.12,h,glass if v%2 else navy)
 B(0,.04,h+.33,3.98,3.36,.25,col)
 for i in range(2+v%3):
  B(-1.18+2.36*i/(1+v%3),-1.465,.25+.52*h,.25,.16,h*.7,ice if i==k%2 else steel)
 z=h+.43
 if v==0: # Sunroom
  shaft(0,0,z,1.54,3.45,2.8,.64,blue,8)
  C(0,0,z+1.58,1.78,.13,ice,8)
 elif v==1: # Lift penthouse
  for j in range(3):
   B(j-1,0,z+.38+.26*j,.98,2.4,.8+.5*j,col if j!=1 else ink)
 elif v==2: # Sawtooth
  for i in range(3):
   B(1.17*(i-1),0,z+.28,1.43,3.08,.16,col if i!=1 else ice,r=.55)
 elif v==3: # Cooling stack
  for d in sides:
   shaft(.92*d,0,z,1.42+.32*d,1.45,1.45,.64,steel,8)
   C(.92*d,0,z+1.4+.32*d,1.14,.19,col,8)
 elif v==4: # Observatory
  C(0,0,z+.46,2.75,1.,blue,10,.82)
  C(0,0,z+1.24,2.4,.64,ice,10,.38)
  B(0,-.83,z+.96,.34,1.23,.23,ink,a=.43)
 elif v==5:
  shaft(0,0,z,1.53,3.88,3.19,.09,col)
  C(0,0,z+1.77,.16,.67,ice,6)
 elif v==6:
  for d in sides:
   B(d*1.35,0,z+.7,.19,2.4,1.45,steel)
  B(0,0,z+1.37,4.13,2.85,.19,col)
  C(0,0,z+.57,1.82,1.16,ice,8,.74)
 else:
  for i in range(4):
   B(0,0,z+.12+.29*i,3.32-i*.51,2.56-i*.35,.33,ice if i%2 else col,t=.23*i)
def wall():
 # Street-side canopy follows the long axis of the collision wall. Its lower
 # rail sits behind the existing parapet and never enters the runner lane.
 B(0,0,.13,10.75,.59,.26,ink)
 count=3+v%3
 for i in range(count):
  x=(i-(count-1)*.5)*9.1/count
  height=.38+.052*k+(.34 if v>2 else .18)*(1+math.cos(i*1.85+.5*v))
  width=8.34/count
  if v==0:shaft(x,0,.19,height,width,.48,.69,col)
  elif v==1:B(x,0,.17+height/2,width,.48,height,blue if i%2 else col,r=-.11)
  elif v==2:
   B(x,0,.235+height/2,.17,.43,height,steel)
   B(x,0,.22+height,width,.51,.28,col)
  elif v==3:
   C(x,0,.17+height/2,.54,height,col,6)
   B(x,0,.21+height,width,.55,.18,ice if i==1 else steel)
  elif v==4:
   shaft(x,0,.165,height,width,.59,.22,glass if i%2 else col)
  else:
   B(x,0,.17+height/2,width*.58,.48,height,col)
   B(x+.26*width,0,.32+height/2,.15,.51,height+.18,navy)
 B(0,-.298,.12,10.43,.065,.087,cyan)
def span():
 # Flush top, explicit contact rectangle, lowered abutments and edge paint.
 B(0,0,-.137,3,5,.274,navy)
 B(0,0,-.327,2.84,4.94,.177,ink)
 for d in sides:
  B(0,d*2.27,.009,2.83,.15,.024,cyan)
  B(0,d*2.446,-.292,2.86,.098,.225,col)
  B(d*1.18,0,-.45,.38,4.84,.29,steel)
 for i in range(v+2):
  u=(i-(v+1)*.5)*3.38/(v+1)
  B(0,u,-.515,2.76,.13+.014*k,.29,steel if v%2 else col,t=(i%2-.5)*v*.052)
 for i in range(2+k%3):
  B(0,(i-(1+k%3)*.5)*.96,.011,2.37,.148,.031,ice if v%2 else cyan)
def landmark():
 # A rhythm readable above fog. All landmarks have a distinct head and base.
 h=6.1+.38*k
 C(0,0,.62,4.35,1.24,navy,8,.79)
 shaft(0,0,1.11,h,2.66,2.66,.43,col,6+2*(k%3))
 z=1.11+h
 for j in range(2+k%3):C(0,0,z-j*.61,1.78+j*.17,.24,ice if j==0 else ink,8)
 if v==0:
  C(0,0,z+1.96,4.08,.83,ink,12,1,pi/2)
  C(0,-.41,z+1.96,3.39,.24,ice,12,1,pi/2)
  B(.24,-.536,z+2.47,.22,.12,1.43,col,r=.42)
  B(-.39,-.578,z+1.83,1.09,.11,.17,ink,r=-.19)
 elif v==1:
  for j in range(4):
   C(0,0,z+.315+j*.74,4.7-.77*j,.81,col if j%2 else ice,8,.87)
 elif v==2:
  for d in sides:B(.86*d,0,z+1.73,.58,1.56+.045*d,4.24,col,r=.445*d)
  C(0,0,z+2.64,1.54,1.6,sand,8,.27)
 else:
  shaft(0,0,z,.96,1.61,1.61,2.45,navy,8)
  C(0,0,z+1.44,3.68,1.11,glass,8)
  C(0,0,z+2.35,4.27,.86,col,8,.34)
  C(0,0,z+3.21,.17,1.,ice,6)
def machine():
 B(0,0,.14,3.12,2.53,.28,ink)
 h=1+.069*k
 B(0,.28,.21+h/2,2.72,1.76,h,col)
 B(0,.23,.26+h,2.87,1.97,.15,steel)
 if v==0:
  for i in range(5):B(0,-.642,.37+i*.17,2.37,.154,.084,navy)
  C(0,0,h+.44,1.24,.31,ink,10)
 elif v==1:
  for d in sides:
   C(.67*d,-.65,.21+h/2,1.,.43,navy,10,1,pi/2)
   C(.67*d,-.86,.21+h/2,.76,.13,glass,10,1,pi/2)
   C(.67*d,-.94,.21+h/2,.24,.12,ice,8,1,pi/2)
 elif v==2:
  for j in range(3):
   x=-.9+j*.9
   C(x,0,h+.745,.52,1.1,steel,8)
   C(x,0,h+1.3,.71,.21,col,8)
   B(x,-.67,.18+.46*h,.34,.25,.9*h,ice)
 else:
  B(0,.07,h+.87,.26,.34,1.16,steel)
  B(0,0,h+1.52,3.01,2.33,.14,blue,a=.35)
  for j in range(3):B(j-1,-.643,.24+.46*h,.59,.21,.71*h,ink)
def lantern():
 B(0,0,.102,1.41,1.38,.204,ink)
 h=.72+.074*k
 if v<3:
  C(0,0,.19+h/2,.22,h,steel,6)
  C(0,0,h+.21,1.15,.18,ink,8)
  if v==0:C(0,0,h+.68,.83,.93,col,8,.51)
  elif v==1: B(0,0,h+.77,.69,.64,1.13,ice);B(0,0,h+.74,.75,.7,.21,col)
  else:C(0,0,h+.66,.41,.92,glass,6,2.2)
  C(0,0,h+1.22,1.12,.33,col,8,.34)
 elif v<6:
  shaft(0,0,.18,h,1.08,1.08,1.23,col,8)
  C(0,0,h+.19,1.51,.22,ice,8)
  for j in range(v-1):
   a=2*pi*j/(v-1)
   C(.29*cos(a),.29*sin(a),h+.56+.14*j,.57,.83+.26*j,leaf if j%2 else '258374',6,.33)
 else:
  for d in sides:
   B(.41*d,0,.16+h/2,.112,.25,h,steel)
  B(0,0,h+.37,1.35,.42,.66,col,r=.06 if v==6 else -.16)
  if v==7:C(0,0,h+1.12,.6,.76,sand,6,.51)
  else:B(0,0,h+.88,.97,.34,.43,ice)


def verify_surfaces(obj):
 # Every primitive has convex faces. Check all same-facing planes, including slopes,
 # by separating their projected polygons on at least one edge normal.
 planes={}
 for face in obj.data.polygons:
  n=face.normal
  pts=[obj.data.vertices[i].co for i in face.vertices]
  key=tuple(round(a,4) for a in (*n,n.dot(pts[0])))
  previous=planes.setdefault(key,[])
  for other in previous:
   for poly in [pts,other]:
    for i,p in enumerate(poly):
     axis=n.cross(p-poly[i-1]).normalized()
     a=[axis.dot(v) for v in pts];b=[axis.dot(v) for v in other]
     if min(max(a),max(b))-max(min(a),min(b))<=.00005:break
    else:continue
    break
   else:raise ValueError((row['id'],key,pts,other))
  previous.append(pts)
fn=dict(belvedere=roof,spandrel=wall,cornice=span,spirelet=landmark,clockwork=machine,lantern=lantern)
bpy.ops.wm.read_factory_settings(use_empty=True)
for row in doc['recipes']:
 f=doc['id'][5:];k,v,col=row['style'],row['variant'],row['tint']
 node('deck',bev=0);fn[f]();obj=end();verify_surfaces(obj)
 assert all(math.isfinite(x) for p in obj.data.vertices for x in p.co)
 assert len({tuple(sorted(tuple(round(v,5) for v in obj.data.vertices[a].co) for a in face.vertices)) for face in obj.data.polygons})==len(obj.data.polygons)
 bpy.ops.export_scene.gltf(filepath=str(Path('models',row['id']+'.glb').resolve()),export_format='GLB',export_apply=True,export_animations=False,export_texcoords=False,export_cameras=False,export_lights=False)
 mesh=obj.data
 bpy.data.objects.remove(obj,do_unlink=True)
 bpy.data.meshes.remove(mesh)
