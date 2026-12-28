"""Construct beveled, vertex-colored UI solids in Blender. One centered mesh per icon."""
import bpy, os, sys, json
from mathutils import Vector, Euler
from math import cos,sin,pi,atan2,hypot
doc=json.load(open(sys.argv[-1]))
ink='080e2e';navy='122b64';paper='fff7e0';white='ffffff';gold='ffbd20';amber='dc620c';lime='caff35';blue='22cdef';red='ff4339';violet='7742cd'
def mesh(v,f,c):
 k=len(vertices);vertices.extend(v)
 faces.extend([[k+x for x in row] for row in f]);colors.extend([c]*len(f))
def poly(points,c,y=0,d=.44):
 n=len(points)
 if sum(points[i-1][0]*z-points[i-1][1]*x for i,(x,z) in enumerate(points))<0:points=points[::-1]
 mesh([(x,y+s*d/2,z) for s in [-1,1] for x,z in points],
      [list(range(n)),list(range(n,2*n))[::-1]]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)],c)
def box(x,z,w,h,c,y=0,d=.44,a=0):
 poly([(x+u*w*cos(a)-v*h*sin(a),z+u*w*sin(a)+v*h*cos(a)) for u,v in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]],c,y,d)
def line(x,z,X,Z,w,c,y=0,d=.44):
 box((x+X)/2,(z+Z)/2,hypot(X-x,Z-z)+w*.42,w,c,y,d,atan2(Z-z,X-x))
def disc(x,z,r,c,y=0,d=.46,n=24):
 poly([(x+r*cos(2*pi*i/n),z+r*sin(2*pi*i/n)) for i in range(n)],c,y,d)
def ring(x,z,r,width,c,y=0,d=.33,n=32,start=0,stop=2*pi):
 verts=[];quads=[]
 for i in range(n+1):
  a=start+(stop-start)*i/n
  for rad,dep in [(r,-d/2),(r,d/2),(r-width,d/2),(r-width,-d/2)]:verts.append((x+rad*cos(a),y+dep,z+rad*sin(a)))
  if i:
   for j in range(4):
    p=(i-1)*4+j;q=(i-1)*4+(j+1)%4;quads.append([p,q,q+4,p+4])
 if abs(stop-start-2*pi)<.001:
  verts=verts[:-4];quads=[[i%(4*n) for i in q] for q in quads]
 else:quads.extend([[3,2,1,0],[4*n+i for i in range(4)]])
 mesh(verts,quads,c)
def cone(z,r,t,h,c,n=20):
 mesh([(v*cos(2*pi*i/n),v*sin(2*pi*i/n),z+dz) for v,dz in [(r,-h/2),(t,h/2)] for i in range(n)],[list(reversed(range(n))),list(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],c)
def star(x,z,r,c,y,d):
 poly([(x+cos(i*pi/5+pi/2)*r*(.51 if i%2 else 1),z+sin(i*pi/5+pi/2)*r*(.51 if i%2 else 1)) for i in range(10)],c,y,d)
def bolt(c,y=0,d=.38,s=1):
 poly([(x*s,z*s) for x,z in [(.19,1.1),(-.91,-.13),(-.12,-.13),(-.42,-1.13),(.87,.22),(.08,.22),(.61,1.1)]],c,y,d)
def arrow(c,y=0,d=.42,a=0,x=0,z=0,s=1):
 poly([(x+s*(u*cos(a)-v*sin(a)),z+s*(u*sin(a)+v*cos(a))) for u,v in [(-.95,.26),(.1,.26),(.1,.76),(1,0),(.1,-.76),(.1,-.26),(-.95,-.26)]],c,y,d)
def icon(o):
 form=o['form'];c=o['tint']
 if form=='shoe':
  poly([(-1.28,.56),(-.79,.42),(-.49,.46),(-.34,.79),(.01,.69),(.51,.12),(1.23,-.06),(1.44,-.33),(1.38,-.54),(-1.35,-.53)],c,0,.87)
  poly([(-1.35,-.19),(-.8,.13),(-.7,-.21),(.29,-.32),(1.32,-.17),(1.48,-.28),(1.42,-.56),(.99,-.69),(-1.37,-.64)],paper,0,.96)
  poly([(-1.41,-.52),(.69,-.58),(1.4,-.43),(1.49,-.29),(1.44,-.6),(.84,-.75),(-1.41,-.73)],ink,0,.99)
  for i in range(6):box(-1.22+i*.41,-.76,.23,.105,gold,0,.84)
  box(-1.06,.65,.54,.19,ink,0,.86,-.23)
  box(-1.34,.74,.14,.47,gold,0,.46,.2)
  for i in range(3):box(.008+i*.179,.565-i*.188,.29,.105,paper,-.027,.99,.52)
  poly([(-1.4,-.3),(-1.35,.267),(-1.08,.18),(-.8,-.26)],'ba2330',0,.956)
  poly([(-.86,-.07),(-.28,.36),(-.28,.099),(.31,.14),(-.41,-.238),(-.395,-.032)],gold,-.47,.105)
  for i in range(3):box(-1.08+i*.11,-.415,.08,.11,red,-.493,.045)
  box(.52,-.407,.42,.08,ink,-.495,.04,.06)
  for i in range(2):box(-1.65-i*.09,.22-i*.26,.42+i*.18,.106,gold)
 elif form=='trophy':
  for x in [-.75,.75]:ring(x,.46,.48,.135,gold,0,.16)
  cone(-.77,.66,.61,.32,ink,8);cone(-.567,.56,.39,.13,amber)
  cone(-.36,.35,.16,.32,gold);cone(-.14,.16,.48,.23,gold)
  cone(.36,.47,.797,.8,c);cone(.737,.812,.833,.133,amber);cone(.85,.885,.885,.137,'ffdd49');cone(.93,.72,.72,.044,'cf6408')
  star(0,.366,.337,paper,-.67,.126);box(0,-.77,.47,.165,gold,-.61,.07)
 elif form=='gear':
  for j in range(8):
   a=j*pi/4;box(.907*cos(a),.907*sin(a),.47,.4,c,0,.48,a)
  ring(0,0,.94,.55,navy,.083,.53);ring(0,0,.911,.482,c,-.136,.354);ring(0,0,.535,.192,white,-.215,.425);ring(0,0,.382,.09,ink,-.15,.43)
 elif form=='map':
  for j in range(3):
   x=(j-1)*.72;v=[.15,-.13,.15,-.13]
   poly([(x-.375,v[j]+.8),(x+.375,v[j+1]+.8),(x+.375,v[j+1]-.8),(x-.375,v[j]-.8)],paper,0,.27)
   poly([(x-.33,v[j]+.696),(x+.33,v[j+1]+.696),(x+.33,v[j+1]-.69),(x-.33,v[j]-.69)],[c,'20a396',c][j],-.167,.08)
  for (x,z),(X,Z) in zip([(-.98,-.38),(-.62,.15),(-.13,-.22)],[(-.62,.15),(-.13,-.22),(.57,.064)]):line(x,z,X,Z,.124,paper,-.245,.062)
  poly([(.486,-.016),(.063,.57),(.91,.57)],red,-.357,.225)
  disc(.49,.72,.444,red,-.368,.24);disc(.49,.728,.189,white,-.504,.084)
 elif form=='bolt':
  bolt(violet,0,.53,1.13);bolt(c,-.319,.27)
  star(.948,.842,.243,paper,-.07,.21);star(-.792,-.741,.183,'ffc4ff',0,.2)
 elif form=='pause':
  for x in [-.47,.47]:box(x,0,.52,1.85,c,0,.55);box(x,.65,.47,.14,white,-.292,.055)
 elif form=='home':
  box(0,-.293,1.63,1.43,paper,0,.87);box(.023,-.56,.619,.929,navy,-.483,.13)
  disc(.156,-.58,.056,gold,-.595,.15)
  for j in [-1,1]:line(0,1,j*1.16,.052,.373,c,0,1.235)
  poly([(-.72,.34),(.72,.34),(0,.898)],paper,0,.8)
  box(.656,.69,.31,.703,red,.26,.37)
 elif form in ['reset','restart']:
  ring(0,0,1,.376,c,n=32,start=-2.72,stop=2.28)
  poly([(-1.17,.294),(-.933,1.321),(-.163,.61)],c)
  if form=='reset':disc(.1,.05,.4,ink);disc(.1,.05,.278,paper,-.27,.153)
  else:poly([(-.225,.439),(.457,0),(-.225,-.439)],white)
 elif form in ['resume','back','jump','slide']:
  if form=='resume':poly([(-.718,1.074),(.99,0),(-.718,-1.074)],c)
  else:arrow(c,a={'back':pi,'jump':pi/2,'slide':-pi/2}[form])
 elif form=='dash':
  for x in [-.387,.481]:
   poly([(x-.52,.987),(x-.054,.987),(x+.624,0),(x-.054,-.987),(x-.52,-.987),(x+.036,0)],c if x>0 else '308cea')
 elif form=='leap':
  for z in [-.44,.45]:poly([(-.94,z-.609),(-.94,z-.073),(0,z+.546),(.94,z-.073),(.94,z-.609),(0,z-.034)],c if z>0 else '24c890')
 elif form=='clock':
  box(0,1.093,.25,.347,gold,0,.387);box(0,1.277,.643,.222,ink)
  disc(0,0,1,c,0,.625);disc(0,0,.80,paper,-.341,.125)
  for a in range(4):disc(.673*cos(a*pi/2),.673*sin(a*pi/2),.069,ink,-.428,.077)
  line(0,0,-.06,.576,.138,ink,-.457,.095);line(0,0,.427,.262,.14,ink,-.46,.095)
  disc(0,0,.161,red,-.545,.12)
 elif form=='hook':
  ring(.04,-.336,.792,.313,c,start=pi*.7,stop=2*pi+.247)
  line(-.332,.237,.03,.588,.339,c)
  poly([(.485,-.31),(.84,.339),(1.007,-.398)],c)
  ring(.002,.867,.438,.212,navy);box(0,.483,.784,.286,red,0,.457)
 elif form=='pulse':
  disc(0,.053,.385,paper,-.27)
  for side in [0,pi]:
   for i in range(2):
    ring(0,0,.795+.438*i,.23,c if not i else gold,n=14,start=side-.961,stop=side+.961)
 elif form=='medal':
  for j in [-1,1]:box(.318*j,.671,.43,1.21,blue if j<0 else red,0,.295,-.443*j)
  disc(0,-.321,.87,amber);disc(0,-.321,.786,c,-.236,.132);star(0,-.321,.615,paper,-.319,.137)
 elif form=='rescue':
  box(0,-.253,1.53,1.352,c,0,.866)
  ring(0,.479,.568,.18,ink)
  box(0,-.217,1.013,.31,paper,-.479,.16);box(0,-.217,.304,1.014,paper,-.482,.17)
 elif form=='lock':
  ring(0,.415,.76,.24,paper,n=24,start=0,stop=pi)
  for x in [-.64,.64]:box(x,.314,.24,.432,paper)
  box(0,-.419,1.829,1.33,c,0,.716)
  disc(0,-.307,.199,ink,-.37,.117);box(0,-.576,.2,.44,ink,-.37,.11)
 elif form=='screen':
  box(0,-.77,1.34,.228,navy,0,.81);box(0,-.48,.425,.585,ink,0,.38)
  box(0,.175,2.463,1.59,ink)
  box(0,.175,2.165,1.307,c,-.214,.135)
  for i in range(2):box(-.61+i*.31,.198,.129,.965,white,-.297,.06,-.465)
 elif form=='sound':
  box(-.695,0,.612,.99,ink)
  poly([(-.511,.473),(.402,1.014),(.402,-1.014),(-.511,-.473)],c)
  ring(.455,0,.703,.174,gold,n=16,start=-.975,stop=.975)
 elif form=='controls':
  poly([(-1.378,-.651),(-1.097,.523),(-.668,.82),(.651,.82),(1.084,.556),(1.378,-.62),(1.139,-.888),(.867,-.819),(.438,-.331),(-.438,-.331),(-.853,-.852),(-1.172,-.872)],c,0,.675)
  box(-.656,.159,.678,.19,ink,-.35,.129);box(-.656,.159,.19,.667,ink,-.354,.131)
  disc(.534,.109,.165,gold,-.37,.135);disc(.841,.406,.157,lime,-.37,.135)
 elif form=='access':
  disc(0,.89,.326,paper)
  box(0,.11,.46,.91,c,0,.552)
  for j in [-1,1]:
   line(.062*j,-.143,.687*j,-1.01,.326,c,0,.408)
   line(.169*j,.24,1.07*j,.501,.314,c)
 elif form=='sun':
  disc(0,0,.665,c)
  for i in range(8):
   a=i*pi/4;box(.96*cos(a),.96*sin(a),.336,.207,gold,0,.32,a)
 elif form=='check':
  poly([(-1.14,-.008),(-.837,.366),(-.292,-.149),(.936,.991),(1.251,.581),(-.291,-.892)],c)
 elif form=='swap':
  for j in [-1,1]:arrow(c if j==1 else blue,a=0 if j==1 else pi,z=j*.444,s=.825)
 elif form=='eye':
  poly([(-1.29,0),(-.812,.535),(0,.793),(.812,.535),(1.29,0),(.812,-.535),(0,-.793),(-.812,-.535)],paper)
  disc(0,0,.639,c,-.299,.196);disc(0,0,.366,ink,-.433,.172);disc(-.131,.147,.126,paper,-.548,.085)
 elif form=='close':
  for j in [-1,1]:box(0,0,2.31,.464,c,.018*j,.436,j*pi/4)
for item in doc['recipes']:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 vertices=[];faces=[];colors=[]
 icon(item)
 assert vertices,item
 start=Vector([(max(p[i] for p in vertices)+min(p[i] for p in vertices))/2 for i in range(3)])
 m=bpy.data.meshes.new(item['id']);m.from_pydata([Vector(v)-start for v in vertices],[],faces)
 palette=list(dict.fromkeys(colors))
 for h in palette:
  a=bpy.data.materials.new(h);a.diffuse_color=[((b/255+.055)/1.055)**2.4 for b in bytes.fromhex(h)]+[1];a.roughness=.56
  m.materials.append(a)
 for p,h in zip(m.polygons,colors):p.material_index=palette.index(h)
 ob=bpy.data.objects.new('Glyph',m);bpy.context.collection.objects.link(ob)
 mod=ob.modifiers.new('Edge light','BEVEL');mod.width=.017;mod.segments=1;mod.limit_method='ANGLE';mod.use_clamp_overlap=False
 bpy.ops.export_scene.gltf(filepath=os.path.abspath('models/'+item['id']+'.glb'),export_format='GLB',export_apply=True,export_animations=False,export_texcoords=False,export_cameras=False,export_lights=False)

