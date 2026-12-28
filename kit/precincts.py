"""Skydash 4.4. Authored district landmarks and skyline furniture, metre scale."""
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
# A 10-column skyline grammar. Details change the outline at distance, even
# with desaturated materials. Station doors alone carry the luminous sea green.
brick,sand,berry,fir='cc6648','e6b45b','c05882','267866'
def band(x,y,z,w,d,h,c,t=1,n=8):
 S((x,y,z),(w,d,h),c,(0,0,0),n,t)
def drum(x,y,z,w,d,c,n=10):
 C(x,y,z,w,d,c,n,1,pi/2)
def canopy(x,y,z,s):
 # Alternating faceted panels meet under a cap, with a narrow cloth hem.
 C(x,y,z,s,.24*s,col,8,.41)
 C(x,y,z+.14*s,.38*s,.07*s,snow,8,.35)
 C(x,y,z-.13*s,1.01*s,.08*s,ice,8)
def signature(x,y,z,s):
 def b(a,u,w,h,c,r=0,d=.41,dy=0):
  B(x+a*s,y+dy*s,z+u*s,w*s,d*s,h*s,c,r=r)
 def p(a,u,w,h,c,t=1,n=8):
  C(x+a*s,y,z+u*s,w*s,h*s,c,n,t)
 if k==0: # sun rising behind stepped parapets
  drum(x,y,z+.48*s,.86*s,.27*s,sand)
  for j in range(3):b(0,.07+.135*j,1.12-.17*j,.156,col if j%2==0 else ice,d=.54-.08*j)
 elif k==1:
  b(0,.18,.6,.46,steel)
  for i in sides:b(.32*i,.53,.29,.73,col,.38*i,d=.48)
  b(0,.63,.31,.32,amber,d=.34)
 elif k==2:
  b(0,.21,.18,.52,blue)
  for i in sides:
   b(.27*i,.49,.64,.15,snow,-.42*i,d=.35+i*.04)
   b(.54*i,.69,.13,.34,col,.17*i,d=.267)
 elif k==3:
  for j in range(4):
   a=j*.51
   B(x+.12*s*cos(a),y+.12*s*sin(a),z+s*(.09+j*.21),.62*s,.63*s,.24*s,col if j%2 else ice,t=a)
 elif k==4:
  for j in range(3):b((j-1)*.29,.21+j*.095,.23,.53+j*.19,col if j!=1 else ice,r=.31,d=.39+j*.043)
 elif k==5:
  for i in sides:
   b(.32*i,.32,.14,.74,ink,.23*i)
   b(.305*i,.63,.15,.19,amber,d=.52)
  b(0,.75,1.11,.2,col,d=.31)
 elif k==6:
  p(0,.21,.16,.52,fir)
  for i in sides:b(i*.22,.5,.29,.64,leaf if i>0 else fir,i*.66,d=.3+i*.025)
  p(0,.86,.42,.39,sand,.48,6)
 elif k==7:
  p(0,.11,.48,.32,ink)
  for i in range(-2,3):
   a=i*.53
   b(sin(a)*.38,.23+cos(a)*.38,.21,.69,col if i%2 else sand,a,.26+.036*i)
 elif k==8:
  p(0,.17,.43,.41,blue)
  for j in range(4):
   a=j*pi/4
   b(0,.59,.135,.86,ice if j%2 else snow,a,.22+.044*j)
 else:
  for i in sides:
   b(.39*i,.25,.16,.59,steel)
   b(i*.22,.64,.17,.62,col,-.92*i,d=.32+i*.034)
  b(0,.42,.78,.1,ice,d=.25)
def patio():
 # The wide, chamfered rim marks these miniature non-playable roof lots.
 band(0,0,.15,4.37,4.09,.3,blue)
 band(0,0,.34,4.27,4,.14,steel)
 side=(-1)**k;x=side*(.596+.069*(k%4)+.011*k);y=.31+.17*(k%5)
 B(-side*.67,1.23,.56,1.89,.32,.39,col)
 if v==0: # a drying line, utility sink and loaded laundry basket
  h=2.17+.08*(k%4)
  for i in sides:B(i*1.41,.12,h*.5+.19,.14,.17,h-.28,blue)
  B(0,.12,h,3.09,.13,.12,snow)
  for j in range(4):
   H=.61+.18*((j+k)%3)
   B((j-1.5)*.65,.13,h-H*.48,.57,.085,H,snow if j%2 else col,a=.077*side)
  band(x,-.83,.68,1.03,.86,.62,sand,1.13)
  B(-x,.65,.81,1.16,.71,.91,ice)
 elif v==1:
  C(x,y-.65,1.48,.123,2.31,ink,6)
  canopy(x,y-.65,2.68,2.26)
  C(x,y-.65,1.35,1.49,.17,snow,8)
  for i in sides:
   C(-x,i*.54,.71,.72,.71,col,8,.61)
   C(-x,i*.54,1.1,.81,.19,sand,8)
 elif v==2:
  for i in sides:
   B(i*.83,.07,.63,1.08,1.91,.54,snow)
   B(i*.83,.93,1.15,1.05,.22,1.21,col if i==side else ice,a=-.49)
   B(i*.83,-.54,.932,1.07,.56,.106,sand if i==side else col)
  C(x,-1.18,.74,.61,.71,ink,7)
  C(x,-1.18,1.16,.9,.18,ice,8)
 elif v==3:
  h=2.36+.15*(k%4)
  B(.58*side,.09,h*.5+.31,1.67,2.23,h,col)
  B(.58*side,-1.07,1.42,1.09,.14,2.17,blue)
  B(.58*side,-1.17,1.91,.81,.09,.54,ice)
  B(.58*side,0,h+.48,2.02,2.61,.41,ink)
  for j in range(5):B(-1.08*side,(j-2)*.46,.65+j*.22,1.11,.45,.59+j*.44,steel if j%2 else blue)
  signature(.58*side,.22,h+.66,1.21)
 elif v==4: # half court
  B(x,.94,1.56,.18,.27,2.42,ink)
  B(x,.81,2.69,1.59,.17,.92,snow)
  C(x,.42,2.46,.66,.12,brick,8)
  C(-x,-.72,.58,.49,.42,sand,8,.82)
  for i in sides:B(i*1.33,-.11,.47,.16,1.42,.17,ice)
 else:
  C(x,.42,1.67,.23,2.71,blue,6)
  B(x,.42,3,.24,1.56,.24,snow,a=.34)
  for i in sides:
   C(x,.42+i*.66,3+i*.24,.42,.31,col,6,.49)
  B(-x,-.43,.86,1.31,1.28,1.01,pane)
  B(-x,-.43,1.41,1.52,1.43,.14,snow)
  signature(-x,-.43,1.46,1.36)
def citadel():
 h=37.5+v*5.42+k*.93
 w=7.12+.36*(k%5);d=5.72+.32*((k*3)%7)
 if v==0:
  B(0,0,h*.5,w*.58,d*.79,h,pane)
  for i in sides:
   a=.53+.088*((k+2*i)%5)
   B(i*w*.361,0,h*a*.5+.11,w*.29,d,h*a-.22,col if i==1 else blue)
   B(i*w*.361,0,h*a,w*.32,d+.29,1.09,ice)
  for j in range(3):
   a=(j+1)*.244
   B(0,0,h*a,w*.67,d*.91,1.41,steel)
 elif v==1: # polygonal cooling stack and projecting sky lobby
  C(0,0,h*.5,w,h,blue,8,.54)
  C(0,0,h*.73,w*.62,h*.17,col,8,1.52)
  C(0,0,h*.822,w,.018*h,ice,8)
  C(0,0,h*.89,w*.82,.13*h,pane,8,.74)
  C(0,0,h*.989,w*.79,.028*h,col,8)
 elif v==2:
  for j in range(3):
   H=h*(1-.093*((k+j)%3))
   x=(j-1)*w*.306
   band(x,0,H*.5+j*.1,w*.364,d*(.91+j*.042),H-j*.2,col if j==1 else blue)
   band(x,0,H,w*.38,d*(.95+j*.042),1.32,ice)
  B(0,0,h*.78,w*.85,d+.27,2.13,pane)
  B(0,0,h+.54,w*.93,d*.77,1.24,ink)
 elif v==3:
  B(0,0,h*.5,w*.49,d*.68,h,ink)
  for j in range(4):
   x=(-1)**(j+k)*.78
   B(x,0,h*(j+.5)/4,w*.86,d,h*.238,col if j%2 else pane)
   B(x,0,h*(j+.952)/4,w*.91,d+.42,1.04,ice)
 else:
  band(0,0,h*.5,w,d,h,blue,.74)
  for j in range(3):
   band(0,0,h*(.71+j*.116),w*(.99-j*.09),d*(1-j*.09),h*.096,pane if j==1 else col,1.11)
  for i in sides:
   B(i*w*.35,0,h*.43,.73,d*.41,h*.83,steel,r=-.031*i)
 z=h+1.1 if v==2 else h
 B(0,0,z+.27,w*.79,d*.81,.62,ink)
 B(0,0,z+.72,w*.83,d*.85,.39,ice)
 signature(0,0,z+.89,5.4)
def utility():
 h=1.43+.14*(k%5);x=.56*(-1)**k
 B(0,0,.16,2.87,2.17,.32,ink)
 if v==0:
  for i in sides:B(i*.84,0,.89,.23,1.03,1.28,steel)
  C(0,0,1.41,1.08,1.37,amber,8,2.08)
  C(0,0,2.13,2.44,.19,col,8)
  C(0,0,2.29,1.92,.17,blue,8)
  signature(0,0,2.35,1.42)
 elif v==1:
  B(x,0,h*.55+.32,.53,1.23,h*1.15,steel)
  B(0,0,h+.34,2.43,.89,.47,amber)
  B(-x,0,h*.71+.32,.35,.49,h*.51,blue)
  drum(-x,-.38,h*.53+.33,.89,.62,col,8)
  drum(-x,-.71,h*.53+.33,.37,.14,ink,8)
  signature(x,0,h+.54,1.13)
 elif v==2:
  C(0,0,.91,1.64,1.26,amber,8)
  B(-x,0,1.54,1.52,1.14,.93,col)
  for j in range(3):B(-x,-.59,1.29+j*.24,1.05,.17,.098,ink)
  C(x,0,h*.47+1,.71,h,steel,8)
  C(x,0,h+.97,1.15,.31,blue,8,.75)
  signature(-x,0,1.99,.91)
 else:
  for i in sides:B(1.12*i,0,1.08,.29,1.12,1.62,col)
  S((0,0,1.27),(1.17,1.17,2.41),steel,(0,pi/2,0),10)
  for i in sides:S((i*.78,0,1.27),(1.69,1.69,.19),amber,(0,pi/2,0),10)
  B(0,0,1.84,1.42,.63,.18,blue)
  signature(0,0,1.9,1.04)
def obelisk():
 h=3.64+.2*(k%5)
 if v==0:
  C(0,0,.39,5.29,.78,blue,8,.81)
  C(0,0,h*.53+.66,2.99,h*1.12,col,8,.48)
  C(0,0,h*1.08+.81,3.88,.6,ice,8)
  signature(0,0,h*1.08+1.08,4.28)
 elif v==1:
  B(0,0,.61,4.98,4.19,1.22,ink)
  B(0,0,1.35,5.24,4.43,.37,snow)
  signature(0,0,1.51,4.61)
  for i in sides:B(i*1.93,-1.43,1.91,.38,.71,.89,col)
 elif v==2:
  B(0,0,.34,5.84,4.92,.68,blue)
  for i in sides:
   B(i*2.06,.35,h*.5+.49,.58,2.19,h,col,r=i*.16)
   B(i*1.98,-.79,h*.55+.41,.31,.47,h*.91,snow,r=i*.16)
  B(0,.21,h+.67,5.63,2.63,.71,ink)
  signature(0,0,h+.99,4.33)
 else:
  C(0,0,.36,5.9,.72,steel,10)
  for j in range(5):
   a=2*pi*j/5
   C(2.01*cos(a),2.01*sin(a),2,.57,2.91,col,6,.73)
  C(0,0,3.64,5.32,.64,ice,10,.88)
  C(0,0,4.12,3.9,.44,blue,10)
  signature(0,0,4.31,4.47)
def tree(x,y,z,a,shape):
 C(x,y,z+.45*a,.18*a,.98*a,steel,6)
 if shape%3==0:
  C(x,y,z+1.03*a,.84*a,.97*a,fir,7,.46)
  C(x,y,z+1.59*a,.72*a,.82*a,leaf,7,.09)
 elif shape%3==1:
  C(x,y,z+.98*a,.63*a,.51*a,fir,8,1.66)
  C(x,y,z+1.38*a,1.07*a,.37*a,leaf,8,.41)
  C(x,y,z+1.62*a,.51*a,.21*a,berry,7,.62)
 else:
  C(x,y,z+1.09*a,.89*a,.57*a,leaf,7,.73)
  for i in sides:C(x+.28*a*i,y,z+(1.32+.11*i)*a,.53*a,.43*a,fir if i>0 else sand,6,.78)
def garden():
 x=(-1)**k*(.79+.13*(k%4))
 B(0,0,.14,4.18,3.89,.28,ink)
 B(0,0,.33,4.09,3.81,.15,steel)
 if v==0:
  for j in (-1,0,1):
   B(j*1.24,0,.62,1.09,3.26,.51,col if j==0 else snow)
   for i in sides:
    C(j*1.24,i*.88,1.09,.86,.58+.087*((j+i+k)%4),leaf if i>0 else fir,6,.64)
  tree(0,0,.85,1.03+.059*k,k)
 elif v==1:
  for j in [-1,0,1]:
   a=j*2.16+.13*k
   u,w=1.17*sin(a),1.14*cos(a)
   C(u,w,.61,1.27,.51,col,7,.89)
   tree(u,w,.82,.97+.16*((k+j)%4),k+j)
 else:
  for i in sides:
   B(.98*i,.13,1.39,.18,1.31,2.17,blue)
   B(i*1.36,-.91,.66,.92,1.21,.61,col)
  canopy(0,.2,2.59,3.13)
  tree(x,-.94,.92,1.11,k);tree(-x,-.94,.91,.71,k+1)
  B(0,.21,.64,1.82,.73,.56,snow)
def carriage():
 l=4.36+.29*(k%6);n=k%3
 B(0,0,.27,1.87,l-.31,.54,ink)
 B(0,0,.64,2.26,l,.46,col)
 for i in sides:
  B(0,i*l*.5,.71,1.73,.12,.123,snow if i<0 else amber)
 if v==0:
  band(0,0,1.27,2.41,l*1.02,.96,pane,.89)
  band(0,0,1.78,2.37,l*.97,.18,snow)
  for j in range(2+n):
   B(0,(j-(1+n)/2)*.83,1.29,2.31,.12,.88,col)
  B(.41*(-1)**k,0,1.94,.75,1.33,.26,steel)
  signature(-.52*(-1)**k,0,1.84,.71)
 elif v==1:
  B(0,-1.21,1.39,2.04,1.34,1.15,blue)
  B(0,-1.91,1.58,1.81,.14,.52,ice)
  B(0,-1.2,2.02,2.17,1.49,.17,snow)
  for j in range(2+n):
   y=-.39+(j+.5)*2.37/(2+n)
   B(0,y,1.21+.069*((j+k)%3),1.96,2.23/(2+n),.91+.138*((j+k)%3),steel if j%2 else col)
   B(0,y,1.21+.069*((j+k)%3),2.01,.12,.94+.138*((j+k)%3),amber)
  signature(0,-1.2,2.09,.61)
 else:
  for i in sides:
   B(.92*i,0,1.42,.19,l-.63,1.29,blue)
   B(0,1.43*i,1.41,1.99,.33,1.15,steel)
  B(0,0,1.99,2.21,l-.35,.21,snow)
  B(0,0,1.51,2.11,l*.83,.82,pane)
  for j in range(n+1):B(0,(j-.5*n)*.79,2.19,1.43,.43,.27,col)
  signature(0,-1.47,2.07,.64)
def haven():
 # Recessed door panel and mint gate. Nothing crosses the existing traveller
 # corridor or the animated shutter. The five roofs identify the civic service.
 for i in sides:
  B(1.27*i,0,1.35,.68,2.66,2.7,ink)
  B(1.29*i,-1.34,1.34,.56,.19,2.45,mint)
  B(1.02*i,-1.41,1.29,.15,.132,2.39,snow)
  B(1.57*i,.14,1.44,.19,2.09,.71,col)
  for j in range(1+k%3):B(i*1.33,-1.44,.48+j*.31,.29,.11,.105,blue)
 B(0,1.17,1.44,1.99,.36,2.68,pane)
 B(0,0,2.74,3.51,2.97,.28,mint)
 B(0,0,3.11,3.41,2.89,.51,blue)
 B(0,0,3.43,3.57,3.07,.17,ice)
 if v==0:
  for i in sides:
   B(i*.74,0,3.82,1.39,1.69,.67,col)
   B(i*.74,0,4.18,1.44,1.87,.16,ink)
  signature(0,0,4.22,.99)
 elif v==1:
  for i in sides:
   B(i*.74,0,3.73,1.46,1.98,.15,pane,r=-i*.31)
  B(0,0,3.74,.56,1.19,.61,steel)
  signature(0,0,4.02,1.29)
 elif v==2:
  for i in sides:B(1.19*i,0,3.99,.34,1.33,1.05,col)
  B(0,0,4.45,2.91,1.51,.24,mint)
  signature(0,0,4.54,.82)
 elif v==3:
  C(0,0,3.68,2.79,.41,col,10,.72)
  C(0,0,3.96,2.27,.21,snow,10)
  signature(0,0,4.03,1.28)
 else:
  B(0,0,3.96,2.28,1.62,1.03,col)
  B(0,-.84,3.98,1.13,.14,.29,mint)
  B(0,-.87,3.98,.29,.17,.88,mint)
  signature(0,0,4.44,.85)
def keepsake():
 # Small city stories use the existing vignette anchor by the parapet.
 x=.41*(-1)**k
 B(0,0,.11,2.11,1.77,.22,blue)
 if v==0:
  B(x,.26,.74,.89,.99,1.13,col)
  B(x,.26,1.32,1.04,1.13,.16,snow)
  B(x,-.27,1.02,.63,.14,.13,ink)
  for j in range(1+k):
   B(-x,-.32,.29+j*.11,.61,.82,.12,sand if j%2 else snow,t=.051*j)
 elif v==1:
  # Portable radio and mug
  B(0,.17,.71,1.72,.72,1.13,col)
  drum(x,-.21,.71,.73,.16,ink,10)
  drum(x,-.31,.71,.44,.09,steel,10)
  for j in range(2+k%3):B(-x,-.22,.46+j*.15,.53,.14,.09,snow)
  B(.39,.16,1.73,.083,.09,1.05,steel,r=.22+.074*k)
  C(-x,-.56,.44,.43,.51,sand,7)
 elif v==2:
  B(0,.04,.57,1.81,1.12,.77,steel)
  B(0,.04,1,1.99,1.27,.19,snow)
  C(x,0,1.29,.56,.42,col,7,1.35)
  for j in range(1+k):B(-x,0,1.13+.102*j,.71,.74,.109,sand if j%2 else leaf,t=.11*j)
 elif v==3:
  for i in sides:
   d=.49+.08*((k+i)%4)
   B(i*.39,.09,d+.16,.71,.99,2*d,col if i>0 else sand)
   B(i*.39,.09,d+.16,.17,1.031,2*d+.03,ink)
   B(i*.39,.09,d*2+.24,.41,.17,.15,snow)
  signature(0,-.57,.2,.69)
 else:
  B(0,0,.68,1.74,1.18,1.01,snow)
  B(0,0,1.23,1.87,1.31,.21,col)
  B(0,-.64,.69,.71,.13,.16,brick);B(0,-.68,.69,.15,.17,.72,brick)
  for j in range(1+k):C((j-.5*k)*.31,0,1.54,.26,.51,ice if j%2 else col,6,.8)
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
fn=dict(patio=patio,citadel=citadel,utility=utility,obelisk=obelisk,garden=garden,carriage=carriage,haven=haven,keepsake=keepsake)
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
