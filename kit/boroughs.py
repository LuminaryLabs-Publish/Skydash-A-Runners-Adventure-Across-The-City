"""Skydash 4.2. Authored district landmarks and skyline furniture, metre scale."""
import bpy,sys,json,runpy,tempfile,math
from math import pi
from pathlib import Path
doc=json.load(open(sys.argv[-1]))
with tempfile.TemporaryDirectory() as tmp:
 blank=Path(tmp)/'blank.json';blank.write_text('{"recipes":[]}')
 sys.argv.append(str(blank));m=runpy.run_path(str(Path(__file__).with_name('model.py')));sys.argv.pop()
B,C,node,end,S=(m[k] for k in ['B','C','node','end','solid'])
ink,blue,pane,ice,snow,amber,steel,mint,leaf='1e3351','325784','2c779b','8bd4e2','fff0d4','f6a637','637f99','5be7a6','3eba84'
sides=(-1,1)
def crest(x,y,z,s):
 """The same skyline mark appears from the far parapet to the street lamp."""
 def box(a,b,w,h,c,r=0,d=.56):
  B(x+s*a,y,z+s*b,s*w,s*d,s*h,c,r=r)
 def cap(a,b,w,h,c,t=1):
  C(x+s*a,y,z+s*b,s*w,s*h,c,8,t)
 if k==0:
  box(0,.12,1,.32,col);box(-.08,.37,.65,.23,ice,d=.44);box(-.14,.61,.31,.29,blue,d=.28)
 elif k==1:
  for i in sides:
   h=.65+.19*i;cap(i*.25,h/2-.03,.31,h,steel,.88);cap(i*.25,h-.05,.36,.13,amber)
 elif k==2:
  box(0,.14,.19,.4,ink);box(0,.38,1.15,.17,ice,-.24,.35);box(.44,.58,.16,.33,col,.22,.32)
 elif k==3:
  cap(0,.23,.79,.54,col,.35);cap(0,.72,.14,.66,snow,.28)
 elif k==4:
  box(-.26,.4,.12,.91,snow,d=.18);box(.04,.35,.44,.72,col,-.36,.38)
 elif k==5:
  for i in sides:box(i*.35,.3,.16,.72,col)
  for j in range(2):box(0,.16+j*.35,.64,.12,snow,d=.32)
 elif k==6:
  for i in sides:
   h=.75+i*.19;cap(.28*i,h/2-.03,.53,h,leaf if i==1 else col,.24)
 elif k==7:
  cap(0,.095,.46,.27,ink);cap(0,.36,.68,.43,col,.92);cap(0,.61,.49,.12,snow)
 elif k==8:
  box(0,.33,.26,.8,ice);box(0,.37,.84,.24,snow,d=.69)
 else:
  for i in sides:box(.37*i,.28,.16,.68,col,i*-.21)
  box(0,.62,.78,.16,ice,d=.48)
def rooftop():
 h=1.53+.06*(k%4)
 B(0,0,.14,3.83,3.01,.28,blue)
 B(0,0,.32,3.99,3.15,.14,ice)
 if v==0: # stepped atrium
  B(0,0,h/2+.36,3.48,2.73,h,pane)
  for i in sides:B(i*1.52,-.04,.31+h*.5,.33,2.92,h+.08,col)
  B(0,0,h+.42,3.82,2.98,.19,snow)
  B(0,0,h+.74,2.66,1.91,.54,blue)
  crest(0,0,h+1,.96)
 elif v==1: # observatory
  C(0,0,1,2.59,1.32,col,10)
  C(0,0,1.68,2.75,.18,ink,10)
  C(0,0,2.16,2.53,.84,ice,10,.47)
  B(-.69,-.53,2.5,.52,1.71,.46,blue,a=-.49)
  crest(0,0,2.56,1.13)
 elif v==2: # greenhouse
  B(0,0,1,3.4,2.68,1.3,pane)
  for i in sides:
   B(.88*i,-.01*i,1.91,1.98,2.94+i*.05,.18,ice,r=.32*i)
   B(i*1.4,-1.35,1.08,.17,.15,1.48,snow)
   C(i*.78,-1.49,1.04,.54,1.24,leaf,7,.28)
  crest(0,0,2.21,1.3)
 elif v==3: # open pavilion
  for i in sides:
   for j in sides:B(i*1.41,1.05*j,1.35,.24,.24,2.01,blue)
  B(0,0,2.46,3.82,2.91,.31,col);B(0,0,2.68,3.58,2.71,.15,snow)
  B(0,0,.55,2.22,1.54,.36,pane)
  crest(0,0,2.74,1.72)
 elif v==4:
  for i in sides:
   C(.86*i,0,1.27,1.49,1.86,steel,8,.79);C(.86*i,0,2.23,1.37,.26,blue,8)
   C(.86*i,0,2.41,1.16,.14,ice,8)
  B(0,0,2.54,2.04,.54,.22,col);crest(0,0,2.63,1.09)
 else:
  B(0,0,.83,2.64,1.91,.98,ink)
  for i in sides:B(i*1.13,0,2.05,.25,.72,3.43,steel,r=-i*.12)
  B(0,0,3.56,2.14,1.13,.35,col)
  B(0,-.34,2.47,1.53,.18,.93,blue)
  B(0,-.48,2.46,1.25,.17,.17,ice)
  crest(0,0,3.71,1.36)
 # Ward-specific street edges can still be identified at roof level.
 if k in [0,3,8]:
  for i in sides:
   B(1.78*i,-1.34,.65+.05*v,.42,.46,.71+v*.1,blue)
   B(1.78*i,-1.34,1.01+.1*v,.43,.51,.12,col)
 elif k in [1,5]:
  for j in range(2):
   C(-1.64+j*.57,1.19,.89+.31*j,.48,1.29+.62*j,steel,6)
   C(-1.64+j*.57,1.19,1.54+.62*j,.53,.19,amber,6)
 elif k in [2,4,9]:
  B(1.81,-.87,1.02,.21,.27,1.42,blue)
  B(1.81,-.87,1.71,.43,1.31,.21,ice,a=.28)
 else:
  for i in sides:C(i*1.69,-1.24,.89,.78,1.18,leaf if k==6 else col,8,.45)
def pinnacle():
 h=31+k*.89+v*4.61
 w=7.24+.36*(k%4);d=6.17+.48*(k%3)
 if v==0:
  B(0,0,h*.5,w,d,h,blue)
  for i in sides:B(i*w*.435,0,h*.43,w*.18,d+.92,h*.85,col)
  for j in range(5):B(0,-d*.5-.09,h*(.12+.17*j),w*.63,.31,h*.081,ice if j==4 else pane)
 elif v==1:
  for i in range(3):
   z=h*(i+.5)/3;a=w-i*1.1;b=d-i*.96
   B(.37*i,0,z,a,b,h/3+(.11 if i else 0),blue if i!=1 else col)
   B(.37*i,0,z+h/9,a+.48,b+.61,h*.06,ice)
 elif v==2:
  S((0,0,h*.5),(w,d,h),pane,(0,0,pi/8),8,.78)
  for i in range(4):C(0,0,h*(.21+.235*i),w*(1.02-.049*i),1.55,col if i%2 else ice,8,.94)
 elif v==3:
  for i in sides:
   ht=h*(.91+.09*i);B(w*.28*i,0,ht*.5,w*.39,d,ht,blue)
   B(i*w*.45,0,ht*.49,.56,d+.48,ht*.96,col)
  for j in range(3):B(0,0,h*(.23+.27*j),w*.88,d+.32,1.82,pane if j==1 else ice)
  B(0,0,h*.9,w*.36,d*.73,h*.21,col)
 else:
  S((0,0,h*.5),(w,d,h),blue,(0,0,0),4,.59)
  for i in sides:B(i*w*.38,0,h*.52,.89,d*.84,h*.88,col,r=-i*.028)
  for i in range(3):
   z=h*(.46+.18*i)
   B(0,0,z,w*(.87-.066*i),d*(.87-.066*i),1.71,pane if i<2 else ice)
 B(0,0,h+.24,w*.84,d*.89,.67,ink)
 B(0,0,h+.71,w*.89,d*.94,.41,ice)
 crest(0,0,h+.89,6.41)
 # Lower levels step out asymmetrically, leaving the skyline shape visible in fog.
 if k in [0,3,8]:
  B(-w*.395,.18,h*.31,2.67,d+.73,h*.55,col)
  B(-w*.395,.18,h*.59,2.83,d+1.11,.89,ice)
 elif k in [1,5,9]:
  for i in sides:
   B(i*w*.46,0,h*.32,.84,d+.57,h*.57,steel)
   B(i*w*.46,0,h*.605,.92,d+.75,.97,col)
 elif k in [2,4]:
  for j in range(3):
   B(0,0,h*(.22+.14*j),w*1.15,d+1.37,.95+j*.13,ice if j==2 else col)
 else:
  for j in range(3):
   B((j-1)*w*.27,-d*.29,h*(.27+j*.06),w*.245,d*.66,h*(.43+j*.12),col if j!=1 else blue)
def gantry():
 h=3.72+.18*(k%5)
 B(0,0,.18,3.27,1.93,.36,blue)
 if v==0:
  B(-.81,0,h*.5+.09,.62,.73,h-.18,amber)
  B(0,0,h,5.33,.6,.44,amber)
  B(-1.89,0,h-.32,1.11,1.06,.69,ink)
  B(-.79,0,h+.4,.82,.89,.77,col)
  for j in range(4):B(.11+.61*j,0,h+.38,.13,.4+.045*(j%2),.79,steel,r=(-1)**j*.81)
  B(2.13,0,h-.96,.09,.13,1.92,ink)
  C(2.13,0,h-2,.45,.36,amber,6)
  crest(-.79,0,h+.77,1.39)
 elif v==1:
  for i in sides:
   B(i*1.33,0,h*.5+.1,.25,.65,h-.2,steel)
   B(0,i*.21,h*.5,.22,.19,h*1.08,amber,r=i*.58)
  for j in [1,2]:B(0,0,h*j*.5,3.64,1.73,.22,blue)
  crest(0,0,h+.1,1.95)
 elif v==2:
  for i in sides:B(i*1.12,0,h*.53+.1,.24,.68,h*1.06-.2,ink)
  B(0,0,h+.12,2.71,.97,.37,amber)
  y=h*(.4+.09*(k%4))
  B(0,0,y,1.99,1.25,1.73,blue);B(0,-.634,y+.14,1.63,.18,1.04,ice)
  B(0,0,y-.78,2.46,1.39,.33,amber)
  B(0,0,(h+y)*.5,.08,.08,h-y,steel);crest(0,0,h+.28,1.59)
 else:
  for i in sides:
   B(i*.82,0,h*.51,.42,.83+i*.043,h*.99,amber,r=-i*.34)
   B(i*1.21,-.59,.78,.18,.82,1.17,blue)
  B(0,0,h,1.84,1.25,.52,ink)
  B(0,0,h*.45,2.26,.87,.23,col)
  C(0,-.66,h,.78,.23,amber,8,1,pi*.5)
  crest(0,0,h+.24,1.69)
def motor():
 B(0,0,.15,2.48,1.81,.3,blue)
 if v==0:
  C(0,0,1.1,1.85,1.61,amber,10,.81,pi*.5)
  C(0,-.82,1.1,1.21,.14,ink,10,1,pi*.5)
  for j in range(3):B(0,-.92-j*.046,1.1,1.1,.067,.12,steel,r=j*pi/3)
  C(0,-1.05,1.1,.37,.16,ice,6,1,pi*.5)
  crest(0,0,1.88,1.12)
 elif v==1:
  for i in sides:
   C(.7*i,0,.89,.87,1.27,steel,8)
   C(.7*i,0,1.41,.93,.26,amber,8)
   C(.7*i,0,1.76,.39,.62,snow,8)
  B(0,0,2,2.17,.72,.27,blue)
  crest(0,0,2.12,.99)
 elif v==2:
  B(0,0,.93,2.14,1.58,1.38,amber)
  for i in range(3):B(-.41,-.83,.76+.25*i,.85,.15,.12,ink)
  C(.61,-.86,1,.55,.23,snow,8,1,pi*.5)
  B(.61,-.991,1,.31,.068,.087,ink,r=.19+k*.23)
  crest(0,0,1.59,1.19)
 else:
  B(0,0,.55,1.53,1.21,.63,ink)
  C(0,0,1.26,1.71,.75,steel,12,1,pi*.5)
  C(0,-.42,1.26,1.39,.19,amber,10,1,pi*.5)
  C(0,-.54,1.26,.69,.12,ink,8,1,pi*.5)
  B(0,-.62,1.26,.55,.08,.12,snow,r=k*.57)
  crest(0,0,2.07,1)
def tram():
 length=4.79+.32*(k%4)
 B(0,0,.23,1.58,length-.65,.46,ink)
 B(0,0,.68,2.23,length,.61,col)
 B(0,-length*.5,.76,1.95,.14,.134,snow)
 if v==0:
  S((0,0,1.29),(2.13,length-.18,.73),pane,(0,0,0),4,.86)
  B(0,0,1.7,2.01,length-.69,.16,snow)
  for i in [-1,0,1]:B(0,1.17*i,1.27,2.09,.13,.61,blue)
  crest(0,0,1.75,.94)
 elif v==1:
  B(0,-1.29,1.35,1.97,1.81,.87,pane)
  B(0,-1.28,1.82,2.07,1.87,.16,snow)
  for i in range(2):
   B(0,.39+i*1.14,1.42,1.91,1.09,1.01,steel if i else blue)
   B(0,.39+i*1.14,1.45,1.97,.21,1.12,amber)
  crest(0,-1.31,1.88,.83)
 else:
  S((0,-.37,1.26),(2.14,length*.63,.73),pane,(0,0,0),8,.61)
  for i in sides:
   B(1.18*i,.44,.61,.67,3.11,.48,blue)
   B(1.37*i,1.44,1.07,.19,1.01,1.29,ice,r=.27*i)
  crest(0,-.32,1.59,1.06)
def fixture():
 if v==0:
  C(0,0,.25,1.22,.5,blue,8,1.14)
  C(0,0,.82,.29,.82,steel,7)
  C(0,0,1.43,1.38,.96,leaf,7,.68)
  crest(0,0,1.89,1.17)
 elif v==1:
  B(0,0,.91,1.33,.98,1.82,blue)
  B(0,-.51,1.21,1.04,.14,.67,ice)
  B(0,-.54,.59,.86,.17,.16,ink)
  B(0,0,1.89,1.64,1.27,.22,col)
  crest(0,0,1.98,1.1)
 elif v==2:
  for i in sides:B(i*.58,0,.26,.18,.66,.52,blue)
  B(0,0,.54,1.86,.81,.19,snow)
  B(0,.33,.91,1.79,.23,.76,col,a=-.11)
  crest(0,.34,1.27,1.22)
 elif v==3:
  C(0,0,.17,.73,.34,ink,8,.71)
  C(0,0,1,.19,1.73,steel,6)
  C(0,0,1.93,.65,.42,snow,8,1.26)
  C(0,0,2.17,.91,.11,blue,8)
  crest(0,0,2.2,.88)
 else:
  B(0,0,.49,.81,.82,.98,blue)
  B(0,0,1.22,1.18,1.09,.65,col)
  B(0,-.57,1.3,.78,.14,.14,ink)
  B(0,0,1.58,1.27,1.17,.14,snow)
  crest(0,0,1.63,1.22)
def refuge():
 # Keep the door clear for the animated panel and its existing 1.81m sill.
 for i in sides:
  B(1.29*i,0,1.34,.69,2.71,2.68,ink)
  B(1.29*i,-1.362,1.33,.55,.18,2.48,mint)
  B(i*.995,-1.46,1.26,.12,.134,2.44,snow)
  B(i*1.55,.07,1.37,.26,2.33,.93,col)
 B(0,1.12,1.39,1.97,.37,2.71,blue)
 B(0,0,2.75,3.57,3.03,.29,snow)
 B(0,0,3.11,3.43,2.91,.52,blue)
 B(0,-1.49,3.38,3.41,.12,.19,mint)
 if v==0:
  B(0,0,3.47,3.62,3.14,.25,mint)
  for i in sides:B(i*1.28,0,3.73,.35,2.42,.37,col)
  crest(0,0,3.57,1.67)
 elif v==1:
  for i in sides:B(.83*i,0,3.55,1.89,3.06+.06*i,.23,mint,r=i*.33)
  crest(0,0,3.87,1.49)
 else:
  C(0,0,3.55,2.45,.43,mint,8,.85)
  C(0,0,3.78,1.87,.24,ice,8)
  crest(0,0,3.88,1.58)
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
fn=dict(roofscape=rooftop,pinnacle=pinnacle,gantry=gantry,motor=motor,tram=tram,fixture=fixture,refuge=refuge)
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
