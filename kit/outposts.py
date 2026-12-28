"""Skydash 4.3. Authored district landmarks and skyline furniture, metre scale."""
import bpy,sys,json,runpy,tempfile,math
from math import pi,cos,sin
from pathlib import Path
doc=json.load(open(sys.argv[-1]))
with tempfile.TemporaryDirectory() as tmp:
 blank=Path(tmp)/'blank.json';blank.write_text('{"recipes":[]}')
 sys.argv.append(str(blank));m=runpy.run_path(str(Path(__file__).with_name('model.py')));sys.argv.pop()
B,C,node,end,S=(m[k] for k in ['B','C','node','end','solid'])
ink,blue,pane,ice,snow,amber,steel,mint,leaf='1e3351','325784','2c779b','8bd4e2','fff0d4','f6a637','637f99','5be7a6','3eba84'
sides=(-1,1)
# Solid district emblems use proportions from one metre-wide modules.  A large
# version terminates the skyline, a small one marks the district stop.
def icon(x,y,z,s):
 def box(a,b,w,h,c,d=.36,r=0,off=0):
  B(x+s*a,y+off*s,z+s*b,w*s,d*s,h*s,c,r=r)
 def cap(a,b,w,h,c,t=1,n=8):
  C(x+s*a,y,z+s*b,s*w,s*h,c,n,t)
 def disc(a,b,w,d,c,off=0):
  C(x+s*a,y+s*off,z+s*b,w*s,d*s,c,10,1,pi/2)
 if k==0:
  box(0,.21,.44,.49,col,.48);disc(0,.61,.85,.29,blue)
  disc(0,.61,.69,.08,snow,-.17)
  box(-.093,.67,.27,.075,ink,.05,.59,-.23)
  box(.056,.72,.065,.31,ink,.053,.48,-.244)
 elif k==1:
  for i in sides:
   h=.78+i*.16
   cap(.25*i,h*.47,.37,h,col,.79)
   cap(.25*i,h*.94,.35,.14,amber)
   cap(.25*i,h*1.02,.26,.06,ink)
 elif k==2:
  cap(-.29,.43,.096,.93,steel,1,6)
  for j in range(4):
   S((x+s*(-.21+.18*j),y,z+s*(.81-.065*j)),(.34*s-.045*s*j,.34*s-.045*s*j,.21*s),snow if j%2 else col,(0,1.91,0),8,.79)
 elif k==3:
  cap(0,.37,.71,.86,col,.38,4);cap(0,.91,.35,.31,ice,.04,4)
  for i in sides:box(.386*i,.22,.097,.52,blue,.29,i*.18)
 elif k==4:
  cap(0,.31,.45,.71,col,.61)
  cap(0,.61,.49,.1,snow)
  cap(0,.75,.35,.24,ice)
  cap(0,.925,.55,.18,ink,.23)
 elif k==5:
  for i in sides:box(.34*i,.35,.18,.76,steel)
  box(0,.74,1,.16,amber,.55)
  for j in range(3):box((j-1)*.32,.86,.14,.13,blue,.42)
 elif k==6:
  cap(0,.21,.19,.49,steel)
  cap(0,.53,.91,.53,leaf,.62)
  cap(0,.89,.57,.38,col,.17)
 elif k==7:
  cap(0,.11,.49,.3,ink)
  cap(0,.49,.69,.52,col,1.12)
  cap(0,.79,.59,.14,snow)
  cap(0,.92,.77,.19,col,.24)
 elif k==8:
  box(0,.51,.31,1.1,snow,.29)
  box(0,.59,.97,.32,snow,.34)
  box(0,.59,.23,.23,mint,.08,0,-.2)
 else:
  for i in sides:box(.18*i,.29,.115,.68,blue,.141+.023*i,-.49*i)
  disc(0,.62,.89,.19,col)
  disc(0,.62,.66,.24,ice)
  disc(0,.62,.31,.31,ink)
def roofyard():
 # Hexagonal curbs and low service access at the rear free up the landing.
 w=3.37+.16*(k%5);h=1.29+.15*(k%4)
 S((0,0,.13),(4.29,3.93,.26),blue,(0,0,0),8)
 S((0,0,.29),(4.16,3.81,.13),ice,(0,0,0),8)
 if v==0:
  B(0,0,.32+h*.5,w-.41,2.22,h,col)
  B(0,-1.16,.52+h*.42,w-.85,.2,h*.48,pane)
  for i in sides:
   B(i*w*.239,0,h+.63,w*.56,2.56+.07*i,.22,ink,r=i*.36)
  icon(0,0,h+.98,1.3)
 elif v==1:
  for i in sides:
   B(1.28*i,.29,h*.6+.29,.2,.34,h*1.24,steel)
   B(1.27*i,.11,h*1.25+.26,.28,2.49,.18,blue,a=.33)
  for j in range(4):B((j-1.5)*w*.245,.02,h*1.25+.34,w*.239,2.78,.14,col if j%2 else ice,a=.33)
  icon(0,1,h*1.25+.73,1.18)
 elif v==2:
  C(-.66,0,h+.36,.41,h*2+.11,steel,8,.5)
  H=2*h+.29
  for j in range(3):
   a=j*2*pi/3+.13*k
   B(-.66+.66*sin(a),-.29,H+.66*cos(a),.32,.123+j*.017,1.27,snow,r=a)
  C(-.66,-.22,H,.48,.68,col,8,1,pi/2)
  B(.89,0,.68,.94,1.24,.72,blue)
  icon(.89,0,1.01,.91)
 elif v==3:
  for i in sides:
   C(.85*i,0,h*.56+.29,1.58,h*1.14,steel,8,.84)
   C(.85*i,0,h*1.11+.29,1.56,.24,col,8)
   C(.85*i,0,h*1.11+.49,1.27,.21,pane,8,.63)
  B(0,0,h*1.11+.63,2.15,.67,.21,blue)
  icon(0,0,h*1.11+.71,1.48)
 elif v==4:
  for i in sides:
   B(1.26*i,0,1.43,.44,2.29,2.31,col,r=-i*.11)
   B(i*1.43,0,.58,.67,2.34,.61,blue)
  B(0,0,2.56,w,2.8,.24,steel)
  B(0,-1.38,2.54,w-.19,.15,.16,mint)
  icon(0,0,2.65,1.69)
 else:
  S((0,0,1.11),(w,2.85,1.59),pane,(0,0,0),8,.91)
  S((0,0,2.13),(w,2.88,.54),ice,(0,0,0),8,.59)
  for i in sides:C(i*1.09,-1.04,.9,.63,1.23,leaf,7,.42)
  icon(0,0,2.38,1.41)
def highrise():
 h=33+v*5.8+1.16*k
 w=7.17+.43*(k%4);d=5.7+.51*(k%5)
 if v==0:
  for j in range(3):
   a=(j-1)*w*.31;t=h*(.66+.17*j);q=d-1.17*j
   B(a,0,t/2,w*.307,q,t,blue if j!=1 else col)
   B(a,0,t-.83,w*.312,q+.44,1.12,ice)
   B(a,-q/2,t*.48,w*.192,.41,t*.88,pane)
  icon(w*.31,0,h-.1,3.01)
 elif v==1:
  for i in sides:
   B(i*w*.32,0,h*.5,w*.31,d,h,col if i==1 else blue)
   B(i*w*.32,.08,h*.87,w*.35,d+.53,h*.12,ice)
  for j in [1,2,3]:B(0,0,h*j*.249,w*.64,d*.84,2.45,pane)
  B(0,0,h,w,d+.41,.93,ink)
  icon(0,0,h+.42,6.81)
 elif v==2:
  B(0,0,h*.5,w*.89,d*.88,h,blue)
  for j in range(6):
   a=h*(.11+j*.16)
   B((-1)**j*.54,0,a,w,d,h*.098,pane if j%2 else col)
   B((-1)**j*.54,0,a+h*.051,w+.21,d+.38,.62,ice)
  icon(0,0,h-.14,6.37)
 elif v==3:
  C(0,0,h*.5,w*.69,h,blue,8,.86)
  for j in range(4):
   a=h*(.19+j*.24)
   C(0,0,a,w*.73,h*.117,col if j%2 else pane,8,1.35)
   C(0,0,a+h*.062,w*1.08,.88,ice,8)
  icon(0,0,h-.15,4.82)
 else:
  S((0,0,h*.5),(w,d,h),pane,(0,0,0),4,.38)
  for i in sides:
   B(i*w*.342,.17,h*.45,.73,d*.58,h*.87,col,r=-i*.055)
   B(i*w*.384,-.13,h*.26,1.38,d*.82,h*.5,blue)
  C(0,0,h,5.14,1.18,ice,8)
  icon(0,0,h+.56,4.44)
def frontage():
 w=3.44+.28*(k%5);h=3.22+.18*(k%4)
 B(0,-.14,h*.5,w,.28,h,blue)
 B(0,-.62,h,w+.17,1.17,.31,col)
 if v==0:
  for j in range(2):
   z=.26+j*h*.46
   S((0,-.63,z+.59),(w*.83,1.14,1.28),pane,(0,0,0),8)
   S((0,-.71,z),(w*.91,1.31,.22),snow,(0,0,0),8)
   for i in sides:B(i*w*.24,-.92,z+.63,.119,.33,1.19,col)
 elif v==1:
  for j in range(2):
   B(0,-.89,h*(.25+.47*j),w*.87,.96,.16,steel,r=(-1)**j*math.asin(h*.42/(w*.87)))
  for j in range(3):
   B(0,-.84,.14+j*h*.457,w+.03,1.47,.16,amber)
   for i in sides:B(i*w*.47,-1.39,.43+j*h*.457,.15,.15,.63,ink)
 elif v==2:
  B(0,-.36,h*.51,w*.81,.24,h*.86,pane)
  B(0,-.83,.22,w+.18,1.62,.34,snow)
  for i in sides:B(i*w*.39,-1.19,h*.5,.32,.44,h*.93,col)
  B(0,-1.46,.89,w*.84,.23,.17,steel)
  B(0,-.97,h-.11,w,1.32,.18,ink)
 else:
  B(0,-.36,h*.41,w*.75,.28,h*.72,pane)
  for j in range(5):B((j-2)*w*.195,-.87,h*.73,w*.19,1.44,.21,col if j%2 else snow,a=.38)
  B(0,-.77,.48,w*.78,1.26,.81,col)
  B(0,-.79,.94,w*.81,1.42,.16,ice)
 icon(0,-.73,h+.12,1.28)
def foundry():
 w=2.51+.16*(k%5);h=1.39+.16*(k%4)
 B(0,0,.19,w,2.12,.38,ink)
 if v==0:
  C(-.46,0,h*.54+.31,1.63,h*1.12,amber,8)
  C(-.46,0,h*1.08+.34,1.85,.29,steel,8,.91)
  C(-.46,0,h*1.08+.56,1.17,.24,col,8,.64)
  C(.88,0,.98,.67,1.32,steel,8)
  B(.33,0,1.56,1.18,.47,.37,blue)
  C(-.46,-.81,.97,.73,.17,ink,8,1,pi/2)
  C(-.46,-.9,.97,.52,.12,snow,8,1,pi/2)
  B(-.46,-.98,.97,.36,.08,.068,amber,r=.23*k)
  icon(-.46,0,h*1.08+.66,1.17)
 elif v==1:
  B(-.27,0,1.07,.35,.63,1.49,col)
  B(0,0,1.92,2.43,.55,.29,amber,r=.37)
  B(.96,0,.92,.19,.21,1.31,snow)
  C(.96,0,.79,.57,.87,steel,8)
  B(-1.03,0,2.26,.61,.79,.56,steel,r=.37)
  icon(-1.03,0,2.49,.98)
 else:
  for i in sides:
   B(.99*i,0,h*.6+.33,.33,.87,h*1.23,steel)
   B(i*.99,0,.54,.56,1.54,.46,col)
  B(0,0,h*1.21+.43,2.63,1.25,.51,amber)
  C(0,0,h*.88+.37,.62,h*.48,steel,8)
  B(0,0,h*.65+.37,1.46,1.02,.23,blue)
  B(0,0,.51,1.31,1.44,.34,amber)
  icon(0,0,h*1.21+.66,1.16)
def monument():
 # Public clock, blast stacks, airfield vane, tapered obelisk, beacon, railway
 # arch, park sculpture, lantern, first-aid cross and observation wheel.
 h=3.71+.17*k
 if v==0:
  C(0,0,.33,6.16,.66,blue,8,.92)
  C(0,0,.77,5.28,.29,ice,8)
  icon(0,0,.89,5.7)
  for i in sides:C(i*1.98,-1.14,1.38,.48,1.04,col,6,.49)
 elif v==1:
  S((0,0,h*.5),(5.37,4.41,h),blue,(0,0,0),4,.53)
  S((0,0,h*.54),(5.44,4.49,h*.58),col,(0,0,0),4,.58)
  C(0,0,h+.23,5.76,.58,snow,8)
  icon(0,0,h+.49,5.23)
 else:
  B(0,0,.22,5.98,4.12,.44,ink)
  for i in sides:
   for j in sides:
    B(2.19*i,1.34*j,h*.5+.33,.67,.72,h,col,r=-.14*i)
    B(2.29*i,1.34*j,.71,.96,.94,.64,ice)
  B(0,0,h+.51,5.61,3.99,.52,blue)
  B(0,0,h+.82,5.89,4.21,.21,ice)
  icon(0,0,h+.88,4.95)
def wayside():
 w=3.26+.13*(k%5);h=2.32+.11*(k%4)
 if v==0:
  B(0,0,.12,w,2.1,.24,ink)
  for i in sides:
   B(1.32*i,.52,h*.5+.14,.17,.28,h,col)
   B(i*.84,.46,.41,.19,.41,.49,steel)
  B(0,.43,.7,2.29,.66,.17,snow)
  B(0,.71,1.39,2.61,.13,1.83,pane)
  B(0,0,h+.18,w+.17,2.31,.19,ice,a=-.12)
  icon(0,.07,h+.25,1.34)
 else:
  B(0,0,.15,1.88,1.39,.3,blue)
  B(0,0,h*.48,.28,.31,h*.87,steel)
  B(0,0,h,1.87,.71,1.05,ink)
  for i in range(3):C(.55*(i-1),-.37,h,.41,.12,[col,steel,ice][i],8,1,pi/2)
  B(0,0,h+.51,2.03,.91,.18,col)
  icon(0,0,h+.58,1.21)
def vignette():
 # Day and evening traces of each district's work.
 B(0,0,.065,2.42,1.83,.13,blue)
 if k==0: # morning newspaper rack and evening bulletin kiosk
  B(0,0,.64,1.41,1.13,1.09,col);B(0,0,1.19,1.57,1.25,.12,ink)
  if v==0:
   for j in range(3):B(-.47+j*.46,0,1.36+.057*j,.41,.86,.26+.114*j,snow)
  else:
   B(0,.38,1.72,1.56,.21,1.11,steel)
   for i in sides:B(.36*i,.23,1.76,.57,.14,.71,ice,r=.09*i)
 elif k==1: # strapped billets and bins of fresh scrap
  B(0,0,.39,1.86,1.23,.59,steel)
  if not v:
   for j in range(3):B(0,(j-1)*.38,.81,2.12,.34,.32,amber)
   for i in sides:B(.61*i,0,.71,.18,1.37,.61,ink)
  else:
   for j in range(4):B((j-1.5)*.43,0,.92,.24,.81+.042*j,1.21-.11*j,col if j%2 else ink,r=.25*(-1)**j)
 elif k==2: # suitcases waiting and loaded on a cart
  if v:
   B(0,0,.32,2.08,1.22,.26,steel)
   B(.92,0,.91,.11,1.21,1.41,ink)
  for i in sides:
   a=.43+.13*i+.28*v
   B(i*.43,0,a,.77,1.02,.42+.26*(i+1),col if i==1 else amber)
   B(i*.43,0,a,.14,1.09,.49+.26*(i+1),snow)
 elif k==3: # telescope and an evening rooftop lookout
  C(0,0,.76,.23,1.39,steel,6)
  C(0,0,1.56,.58,1.67,col,8,.62,1.05+v*.48)
  if v:
   for i in sides:B(.78*i,.53,.53,.49,.39,.89,ice)
 elif k==4: # dockside catches and coiled buoys
  for i in sides:
   x=i*.47
   C(x,0,.59,.89,.98,steel,8,.81)
   if not v:C(x,0,1.06,.82,.21,ice,8)
   else:
    C(x,0,1.28,.53,.52,amber,8,.57);C(x,0,1.56,.19,.23,snow,6)
 elif k==5: # spares and a repair barrier
  for i in sides:
   if v:B(i*.73,0,.72,.17,.36,1.28,steel)
   else:C(.51*i,0,.61,.98,.91,ink,10,1,pi/2)
  if v:
   B(0,0,1.13,2.31,.39,.5,amber)
   for j in range(4):B((j-1.5)*.55,-.23,1.13,.21,.12,.42,ink,r=.39)
 elif k==6: # allotment at harvest and seedlings under cover
  B(0,0,.37,1.98,1.31,.54,steel)
  for i in [-1,0,1]:
   C(i*.61,0,.94,.59,.69,leaf,7,.26)
   if not v:C(i*.61,0,1.32,.33,.33,amber,7)
  if v:
   for i in sides:B(.87*i,0,1.21,.12,.16,1.42,snow)
   B(0,0,1.88,2.11,1.52,.19,ice)
 elif k==7: # noodle counter with empty bowls or the night awning
  B(0,0,.64,1.74,1.16,1.06,col);B(0,0,1.19,1.95,1.32,.13,ink)
  for i in sides:
   C(.38*i,0,1.36,.29,.26,snow,7,1.71)
   if v:B(.76*i,.41,1.74,.12,.14,1.1,amber)
  if v:
   for j in range(5):B((j-2)*.44,0,2.28,.426,1.59,.16,snow if j%2 else col,a=.21)
 elif k==8: # supply case or first-aid locker
  z=.51+.47*v
  B(0,0,z,1.67-.48*v,1.03,2*z-.19,snow)
  B(0,-.57,z,.61,.13,.19,mint);B(0,-.61,z,.18,.16,.61,mint)
  B(0,0,z*2-.06,1.76-.48*v,1.1,.16,col)
 else: # bridge surveyor's map and signal posts
  for i in sides:B(.73*i,0,.91,.14,.18,1.63,steel)
  if not v:
   B(0,0,1.3,2.1,.23,1.17,col)
   for i in sides:B(.42*i,-.13,1.26,.88,.14+.02*i,.13,ice,r=.38*i)
  else:
   for i in sides:
    C(.73*i,0,1.87,.39,.41,snow,8)
    C(.73*i,0,2.12,.47,.16,amber,8,.43)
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
fn=dict(roofyard=roofyard,highrise=highrise,frontage=frontage,foundry=foundry,monument=monument,wayside=wayside,vignette=vignette)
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
