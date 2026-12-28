"""Original Skyline Relay geometry provider. Blender, +Z up, -Y faces camera."""
import bpy, json, math, sys, os
from mathutils import Vector,Euler
from math import sin,cos,pi
doc=json.load(open(sys.argv[-1]))
ink='19223d';dark='303956';ice='fff5d8';gold='ffca32';red='ff5635';blue='16ccda';lime='b3ff45';sea='006d77';coral='ff6b52';grey='677b96';white='ffffff'
def grade(col):
 rgb=list(bytes.fromhex(col)); y=sum(rgb)/3
 return bytes(max(0,min(255,round(y+(v-y)*1.17-4))) for v in rgb).hex()
def mat(col):
 m=bpy.data.materials.get(col)
 if not m:
  m=bpy.data.materials.new(col)
  m.diffuse_color=[((v/255+.055)/1.055)**2.4 for v in bytes.fromhex(grade(col))]+[1]
  m.roughness=.8
 return m
def node(name='body',origin=(0,0,0),bev=.014):
 global verts,faces,colors,key,ctr,edge
 verts=[];faces=[];colors=[];key=name;ctr=Vector(origin);edge=bev*.71
def end():
 m=bpy.data.meshes.new(key)
 m.from_pydata(verts,[],faces)
 names=list(dict.fromkeys(colors))
 for c in names:m.materials.append(mat(c))
 for f,c in zip(m.polygons,colors):f.material_index=names.index(c)
 ob=bpy.data.objects.new(key,m);bpy.context.collection.objects.link(ob);ob.location=ctr
 if edge:
  b=ob.modifiers.new('Chamfer','BEVEL');b.width=edge;b.segments=1;b.limit_method='ANGLE';b.use_clamp_overlap=False
 return ob
def solid(p,s,c,rot=(0,0,0),n=4,taper=1):
 k=len(verts);R=Euler(rot).to_matrix()
 ring=[(-1,-1),(1,-1),(1,1),(-1,1)] if n==4 else [(cos(i*2*pi/n),sin(i*2*pi/n)) for i in range(n)]
 for z in [-1,1]:
  q=taper if z==1 else 1
  for x,y in ring:verts.append(Vector(p)+R@Vector((x*s[0]*q*.5,y*s[1]*q*.5,z*s[2]*.5))-ctr)
 faces.extend([list(reversed(range(k,k+n))),list(range(k+n,k+2*n))])
 for i in range(n):
  a=k+i;b=k+((i+1)%n);faces.append((a,b,b+n,a+n))
 colors.extend([c]*(n+2))
def B(x,y,z,w,d,h,c,a=0,r=0,t=0):
 solid((x,y,z),(w,d,h),c,(a,r,t))
def C(x,y,z,d,h,c,n=12,top=1,a=0):solid((x,y,z),(d,d,h),c,(a,0,0),n,top)
def runner(o):
 j,h,s,v,i=(o[k] for k in ['jacket','hair','skin','style','variant'])
 accent=gold if i==0 else ice
 node('body',bev=.013)
 # Technical jacket, side panels, hood, straps and belted radio pack.
 B(0,0,.77,.55,.37,.24,ink);B(0,0,1.06,.565,.405,.5,j)
 B(0,0,.87,.58,.42,.06,accent)
 for side in (-1,1):
  B(.092*side,.217,1.105,.22,.046,.063,'48f9ed',r=-.48*side)
  B(.092*side,.217,1.007,.22,.045,.053,ice,r=-.48*side)
 B(0,-.204,1.07,.04,.035,.34,dark)
 B(0,.08,1.284,.58,.43,.16,j)
 B(0,-.214,1.23,.55,.095,.136,ink if i else gold)
 B(0,.275,1.055,.44,.212,.434,ink)
 B(0,.38,1.09,.365,.064,.297,j)
 B(0,.427,1.014,.34,.035,.061,accent)
 B(0,.424,1.137,.092,.042,.115,ice)
 B(0,.428,1.137,.162,.043,.055,ice)
 for d in [-1,1]:
  B(.205*d,-.199,1.11,.088,.073,.263,dark)
  B(.205*d,-.24,1.065,.077,.04,.061,accent)
 B(0,.019,1.323,.361,.274,.146,s)
 if i%3==1:B(0,.221,.887,.58,.16,.122,h)
 if i==0:
  for k in range(2):B(.17*k-.13,.39,1.196,.133,.152,.184,gold)
 end()
 node('Head',(0,0,1.325),.016)
 B(0,-.03,1.614,.635,.555,.555,s)
 B(0,.15,1.676,.684,.336,.55,h)
 B(0,-.05,1.852,.68,.576,.19,h)
 B(0,-.312,1.483,.105,.035,.038,'823f34')
 for d in [-1,1]:
  B(.325*d,-.04,1.56,.094,.143,.138,s)
  B(.305*d,-.045,1.774,.09,.36,.203,h)
  B(.14*d,-.315,1.629,.072,.04,.094,ink)
  B(.14*d,-.318,1.729,.116,.035,.038,h,r=-.11*d)
  B(.14*d,-.342,1.655,.031,.032,.031,ice)
 if i in [0,5,11,17]:
  for d in [-1,1]:
   B(.145*d,-.356,1.628,.242,.057,.161,ink)
   B(.143*d,-.392,1.654,.158,.021,.044,blue,r=-.2)
  B(0,-.35,1.63,.107,.038,.066,ink)
 if v==0:
  B(0,0,1.97,.745,.686,.232,j)
  B(0,-.368,1.893,.721,.302,.065,j,a=.07)
  B(0,-.345,1.996,.16,.044,.09,accent)
  for d in [-1,1]:B(.37*d,-.032,1.64,.103,.213,.236,ink);B(.424*d,-.032,1.64,.05,.146,.151,accent)
 elif v==1:
  for x,y,z in [(-.22,-.19,1.91),(.19,-.24,1.897),(-.05,-.234,1.951),(0,.22,2.06)]:
   B(x,y,z,.33,.29,.28,h,r=x,t=x)
  B(0,.038,1.866,.71,.659,.104,j)
 elif v==2:
  B(0,0,1.945,.751,.692,.228,j);B(0,0,1.86,.786,.73,.108,ink)
  B(0,0,2.105,.202,.184,.145,accent)
 else:
  for x in [-.265,0,.265]:
   B(x,-.124,1.96-abs(x)*.28,.29,.51,.245,h,r=x)
  B(0,.1,1.831,.734,.594,.092,j)
  for d in [-1,1]:B(.348*d,.255,1.544,.135,.34,.5,h)
 end()
 for d,side in [(-1,'L'),(1,'R')]:
  x=d*.366
  node('Arm'+side,(x,0,1.204))
  B(x,-.02,1.063,.196,.32,.364,j,a=-.095)
  B(x,-.037,.959,.207,.316,.069,accent)
  end()
  node('Elbow'+side,(x,-.04,.945))
  B(x,-.108,.891,.18,.265,.167,s,a=-.47)
  B(x,-.24,.823,.193,.22,.195,ink if not i else s,a=-.47)
  end()
  x=.155*d;node('Leg'+side,(x,0,.732))
  B(x,0,.509,.226,.327,.42,dark)
  end()
  node('Knee'+side,(x,0,.385))
  B(x,.007,.287,.206,.28,.225,ink)
  B(x,0,.23,.217,.309,.088,accent)
  B(x,-.056,.132,.255,.422,.174,j)
  B(x,-.066,.051,.269,.44,.091,ice)
  B(x,-.19,.205,.15,.109,.049,ice)
  B(x,.158,.122,.129,.044,.067,o['tint'])
  end()

def crew(o):
 i=o['variant']
 if i<20:return runner(o)
 v=i%5;t=o['tint'];node('gear',bev=.008)
 if i<25:
  B(0,0,0,.231,.168,.219,ink)
  B(0,0,.076,.245,.184,.066,t)
  for d in [-1,1]:
   B(.119*d,0,-.03,.046,.174,.117,dark)
   B(.137*d,0,-.03,.024,.104,.066,t)
  for k in range(v+1):B((k-v/2)*.039,-.094,-.022,.025,.026,.052,t)
 else:
  B(0,0,0,.434,.138,.453,dark)
  B(0,.073,0,.346,.036,.338,ink)
  for k in range(v+1):B(0,.101,(k-v*.5)*.064,.25,.025,.042,t)
  for x in [-.21,.21]:
   B(x,.021,0,.049,.182,.38,t)
   if v%2:B(x*1.2,0,.072,.039,.073,.45,ice)
 end()
def city(o):
 i=o['variant'];t=o['tint'];b=o['base'];w=o['width'];v=o['style'];n=o['floors']
 node('tower',bev=0)
 glass=['24618b','276079','704365','353471','19335a'][i%5]
 lip=ice if v%2==0 else t
 for side in (-1,1):
  B((w*.5-.19)*side,0,-4.312,.36,7.91,8.6,t)
  for j in range(2+v%3):B((w*.5-.19)*side,-3.977,-.6-j*.44,.318,.075,.14,'64ffff')
 # Top pivot. Separate penthouses and aerials break up the silhouette.
 for level in range(n):
  z=-level*2.44-1.22
  width=w-1.51 if v in [2,4,7,8] and level<=1 else w
  depth=7.6+(.66 if v in [1,4,6] and level%2 else 0)
  B(0,0,z,width,depth,2.44,b)
  if v in [2,3,5,8]:
   B(0,0,z,width+.136,depth+.136,1.77,glass)
  else:
   B(0,0,z,width+.063,depth+.064,1.26,glass)
  if v in [0,1,4,6,7,9]:
   B(0,0,z-.873,width+.46,depth+.46,.19,lip)
  for d in [-1,1]:
   if (level+i)%3==1:B(width*.197,d*(depth/2+.1),z,width*.195,.08,1.171,'ffd880')
   if level%4==0:B((width/2+.086)*d,-1.65,z,.066,1.51,1.08,'ffe38a')
 for d in [-1,1]:
  for k in range(-2,3,1 if v%3==2 else 2):
   B(w*d*.5,k*1.68,-1.22*n,.23,.237,2.45*n,t if v in [6,8] else b)
   B(w*k*.238,-3.85*d,-1.22*n,.256,.214,2.45*n,ice if v==3 else b)
  B(w*.47*d,0,-1.21*n,.43,.6,2.454*n,t)
 B(0,0,-n*2.44-12,w-.28,7.2,24,b)
 B(0,0,.052,w+.34,8,.25,lip)
 B(0,0,.215,w-.35,7.52,.136,grey)
 if v in [1,4,8]:
  B(-1,0,1.282,3.6,4.9,2.21,b);B(-1,0,2.394,3.92,5,.23,ice)
  B(-1,0,2.7,3,4,.55,t)
 if v in [2,3,7,9]:
  C(0,-1,1.17,3.66,1.77,dark,8)
  C(0,-1,2.062,3.81,.16,t,8)
  if v in [3,7]:C(0,-1,3.6,2.86,3.02,ice,8,.081)
 if i%3==0:
  B(2.61,2.11,2.51,.24,.24,4.51,dark);C(2.61,2.11,4.82,.424,.348,red)
 if i%4==1:B(0,-4.014,-2.4,2.81,.315,4.87,t);B(0,-4.2,-2.42,1.91,.136,.5,ice,r=.71)
 end()
def roofs(o):
 i=o['variant'];v=i%10;cat=i//10;t=o['tint'];b=o['base'];a=o['accent']
 tile=['b5d2d9','b7d4d0','cdccc3','b4c3d4','a7bbce','aec7d3','acd1c9','d5cbbb','b4c9d8','a6bdcd'][v]
 node('deck',bev=0)
 if cat==0:
  # Front roof segment with a true opening on one side, filled by a fracture panel.
  B(0,-4,-.233,14,10,.458,tile)
  B(-1.825,5,-.233,10.35,8,.458,tile)
  for s in [-1,1]:
   for j in range(6):B(s*6.784,-8.2+j*1.58,.019,.237,1.28,.038,ice if j%2 else t)
   B(s*3.32,-3.97,.008,.106,9.76,.025,'edf0de')
   B(s*5.3,-6.6,.009,.08,4.55,.029,a)
   B(s*2.14,4.66,.012,.104,7.76,.036,ice)
  B(-6.783,4.98,.002,.251,7.88,.065,t)
  for k in range(v%4+1):B(-4.71,2.5+k,.016,2.18,.265,.037,a,t=.29)
  for j in range(3):
   B(-2.87,-7.8+j*.64,.026,.42,.153,.045,'23b9bb',t=.65)
   B(2.87,-7.8+j*.64,.026,.42,.153,.045,'23b9bb',t=-.65)
  # Sightline paint on the approach.
  for d in [-1,1]:
   B(d*.539,-2.92,.023,1.115,.246,.041,ice,t=-.58*d)
  B(0,-3.59,.01,.229,1.08,.022,ice)
  # Recess the two vertical fascia faces. The old lip and concrete both
  # ended at the leading plane, which shimmered as each ward came into view.
  B(0,-4,-.511,14.19,9.92,.19,b);B(-1.825,5,-.511,10.29,7.92,.19,b)
 elif cat==1:
  B(0,0,-.171,14,7,.34,tile)
  for d in [-1,1]:
   B(d*6.812,0,.02,.232,6.926,.044,t)
   B(d*2.4,0,.006,.075,6.91,.024,ice)
   for j in range(2+v%3):B(d*5,-2+j*1.12,.016,1.61,.224,.031,a,t=d*.55)
   B(.491*d,.036,.042,1.032,.224,.055,ice,t=-d*.571)
  B(0,0,-.4,14.11,7.04,.131,b)
 elif cat==2:
  B(0,0,-.217,14,4,.433,tile)
  B(0,2,-.254,14.042,.162,.519,gold)
  B(0,0,-.486,14.13,4.05,.12,b)
  for k in range(-8,9):B(k*.782,-.36,.026,.413,.814,.044,gold if k%3 else ice,t=.31)
  for d in [-1,1]:
   B(6.78*d,.22,.02,.24,3.48,.05,t)
   for k in range(2+v%3):B((2.64+k*.71)*d,1.23,.026,.381,.669,.04,a)
 else:
  B(0,0,-.227,4.69,4.96,.312,dark)
  for k in range(9+v%4):
   n=9+v%4;B(0,(k-(n-1)/2)*5/n,-.069,4.51,4.88/n,.138,'c68c57' if v%2 else grey)
  for d in [-1,1]:
   B(d*2.251,0,.04,.205,4.95,.138,blue)
   for j in [-1.94,0,1.94]:B(d*2.251,j,.463,.135,.196,.924,b)
   B(d*2.251,0,.94,.192,4.22,.19,a)
   for q in [-1,1]:B(d*.434,q*1.022,.035,1.048,.2,.036,ice,t=-.38*d)
 end()
def course(o):
 id=o['id'].split('-')[0];i=o['variant']%5;t=o['tint'];b=o['base']
 node('module',bev=.015)
 if id in ['hurdle','slide','vault']:
  low=id=='hurdle';v=id=='vault';h=.86 if low else .665 if v else 1.72
  color=red if low else '1589a3' if v else '7c45df'
  for d in [-1,1]:
   B(3.21*d,0,.103,.43,.956,.202,ink)
   B(3.21*d,0,h*.5,.186,.36,h,color)
   B(3.21*d,0,h+.092,.319,.452,.407,ice)
  B(0,0,h,6.33,.426,.548,color);B(0,0,h-.297,6.28,.364,.091,ink)
  for k in [-2,0,2]:
   for d in [-1,1]:
    for s in [-1,1]:
     B(k+.268*d,.221*s,h,.498,.078,.135,ice,r=0 if v else d*(.477 if low else -.477))
  if low or v:
   B(0,0,h*.33,6,.33,h*.63,b)
   for k in range(6+i):B((k-(5+i)*.5)*5.6/(6+i),-.171,h*.32,.24,.054,h*.461,gold if low else blue,r=.37)
  else:
   for k in range(3+i):B((k-(2+i)*.5)*4/(3+i),0,h+.331,.39,.34,.081,t)
 elif id=='wall':
  # x=0 is the running surface. z in Blender means elevation.
  B(.272,0,2.1,.544,20,4.2,b)
  B(.297,0,4.22,.723,20.07,.18,blue)
  for z in [.31,2.04,3.67]:B(-.044,0,z,.072,19.95,.104,ice if z==2.04 else t)
  for j in range(5):
   y=(j-2)*4
   B(-.041,y,2.02,.067,3.81,2.83,'16889f')
   for d in [-1,1]:B(-.095,y+.34,2.04+d*.518,.088,.278,1.395,white,a=d*.603)
  for j in range(3+i):B(.62,(j-1-i*.5)*17/(3+i),2,.16,.341,4,dark)
 elif id=='gate':
  B(0,0,.028,10.17,2.46,.071,sea)
  for d in [-1,1]:
   B(0,d*1.18,.061,10.15,.098,.059,lime)
   B(5*d,0,1.934,.368,.498,3.87,sea)
   B(5*d,-.247,1.95,.224,.088,3.76,lime)
   B(5*d,0,.35,.79,.78,.7,ink)
   for k in range(i+1):B(d*5,-.34,.926+k*.381,.424,.122,.126,t)
   for k in [-2,-1,0,1,2]:B(k*1.87+d*.33,0,.091,.815,.142,.043,lime,t=-.576*d)
  B(0,0,3.71,10.23,.57,.647,sea);B(0,0,4.07,10.46,.67,.17,lime)
  for k in range(-2,3):
   B(k*1.83,-.32,3.71,.573,.117,.181,lime);B(k*1.83,-.32,3.71,.183,.12,.567,lime)
 else:
  B(0,0,.038,4.22,1.84,.103,ink);B(0,0,.102,4.08,1.733,.066,blue)
  for y in [-.51,0,.51]:
   for d in [-1,1]:B(d*.56,y,.157,1.22,.205,.062,white,t=-.37*d)
  for d in [-1,1]:
   for k in range(2+i):B(d*1.711,(k-(i+1)*.5)*1.56/(i+2),.173,.362,.109,.087,b)
 end()
def motion(o):
 id=o['id'].split('-')[0];i=o['variant']%5;t=o['tint'];b=o['base']
 node('moving',bev=.008)
 if id=='shuttle':
  B(0,0,-.232,3.92,5.22,.39,ink);B(0,0,-.073,3.77,5.08,.142,t)
  for d in [-1,1]:
   B(1.742*d,0,.017,.151,5.02,.056,ice)
   for q in [-1,1]:
    C(1.411*d,q*1.92,-.46,.772,.569,grey,8,.69)
    C(1.411*d,q*1.92,-.778,.674,.17,blue)
   for u in range(i+2):B(.87*d,(u-(i+1)/2)*.69,.035,.882,.138,.041,ice,t=.55*d)
 elif id=='fracture':
  for k in range(4+i):
   n=4+i;y=(k-(n-1)/2)*8/n
   B(0,y,-.192,3.635,7.79/n,.365,'ae6743')
   B(0,y,-.059,3.645,7.83/n,.124,'db985b')
   for d in [-1,1]:B(1.446*d,y,.019,.356,.234,.047,ink,t=d*.6)
   B(.16*(-1)**k,y,.023,.079,7.86/n,.037,dark,t=.265*(-1)**k)
  for d in [-1,1]:B(d*1.71,0,.017,.128,8,.043,gold)
 else:
  B(0,0,.53,2.13,.761,1.06,red)
  for d in [-1,1]:
   B(.87*d,0,.584,.25,.87,1.112,ink)
   C(.76*d,0,1.216,.281,.333,gold)
   B(.33*d,-.41,.61,.237,.152,.126,white,r=.35*d)
  for k in range(i+2):B((k-(i+1)*.5)*1.33/(i+2),-.407,.257,.102,.102,.187,ice,r=.32)
 end()
def props(o):
 id=o['id'];v=o['variant'];b=o['base'];t=o['tint']
 if id in ['vent','water','mast','cargo','rotor']:return service(dict(id={'vent':'hvac','water':'tank','mast':'antenna','cargo':'crate','rotor':'turbine'}[id],variant=11))
 if id in ['solar','wind','sign','marker','arrow','flag','helipad','ad','pylon']:return signal(dict(id={'sign':'billboard','ad':'banner','pylon':'beacon'}.get(id,id)))
 node('city-prop',bev=.017)
 if id in ['hut','shop','door','depot']:
  w={'hut':4,'shop':5.4,'door':1.9,'depot':6.6}[id];d=w*.638
  B(0,0,1.21,w,d,2.42,b)
  B(0,0,2.52,w+.34,d+.335,.211,t)
  B(.162*w,-d*.5,1.03,1.078,.17,2.046,ink)
  B(.162*w,-d*.54,1.483,.666,.165,.59,'80d5ef')
  if w>2:B(-.243*w,-d*.5,1.425,.32*w,.141,.851,ice)
  if id=='shop':
   for j in range(11):B((j-5)*.51,-d/2-.468,2.193,.51,1.49,.184,ice if j%2 else red,a=.372)
  if id=='depot':
   for k in range(6):B(-1.69,-d*.53,.242+k*.304,2.665,.085,.197,grey)
 elif id in ['tower','crane','hoist']:
  h=6 if id=='tower' else 11 if id=='crane' else 4
  for d in [-1,1]:
   B(.52*d,0,h/2,.157,.52,h,gold)
  for k in range(h):B(0,0,.5+k,.142,.377,1.384,gold,r=.782*(-1)**k)
  B(0,0,h,3,1.55,.378,t)
  B(.59,0,h+.71,1.19,1.21,1.06,dark)
  if id!='tower':
   B(h*.15,0,h+1.43,h*.923,.51,.435,gold)
   B(h*.53,0,.85*h,.083,.083,.3*h+2.7,dark)
   B(h*.53,0,.7*h,.57,.445,.531,red)
  else:C(0,0,7.9,2.97,.73,red,10,.13)
 elif id in ['pipe','horn','duct']:
  for d in [-1,1]:
   C(.592*d,0,1.27,1,2.54,b)
   for z in [.3,2]:C(.592*d,0,z,1.139,.193,ice)
   C(.592*d,-.5,2.174,.989,1.431,t,12,1.16 if id=='pipe' else 1.66 if id=='horn' else .744,pi/2)
   C(.592*d,-1.245,2.174,.95 if id=='pipe' else 1.393 if id=='horn' else .593,.06,ink,12,1,pi/2)
 elif id in ['palm','umbrella','planter']:
  if id=='palm':
   C(0,0,1.96,.479,3.92,'986447',9,.67)
   for k in range(9):
    a=k*2.41;B(1.12*cos(a),1.12*sin(a),3.78+k%2*.41,2.631,.673,.189,'45ab64' if k%2 else '78ca4d',r=.27,t=a)
  elif id=='umbrella':
   C(0,0,.072,.98,.144,b);C(0,0,1.45,.097,2.88,ink)
   C(0,0,2.46,4.36,.761,red,10,.12);C(0,0,2.565,3.413,.681,ice,10,.29)
  else:
   B(0,0,.47,4,1.37,.94,b)
   for j in range(5):C((j-2)*.751,0,1.283,.963,1.066+(j%2)*.48,'5dbb69' if j%2 else '247550',7,.48)
 elif id in ['satellite','dish']:
  C(0,0,.88,.4,1.76,b)
  C(0,-.15,1.75,.673,1.152,ice,16,4.57 if id=='dish' else 3.44,.855)
  C(0,-.56,2.1,.124,1.794,grey,8,1,.855)
  C(0,-1.24,2.686,.27,.211,red,8,1,.855)
 elif id in ['halo','rings']:
  for k in range(16):
   a=k*pi/8
   B(1.2*cos(a),0,1.3+1.2*sin(a),.171,.361,.51,gold if k%2 else ice,r=-a)
  if id=='rings':B(0,0,1.31,.497,.339,.498,t,r=.785)
 elif id in ['kite','sails']:
  B(0,0,2,.108,.111,4,ink)
  if id=='kite':B(0,0,3.12,1.69,.091,1.69,t,r=.785);B(0,0,3.12,.73,.134,.73,ice,r=.785)
  else:
   for d in [-1,1]:B(.76*d,0,2.43,1.24,.135,2.36,ice if d==1 else t,r=-.23*d)
 elif id=='tank':
  C(0,0,1.435,3,2.87,ice);C(0,0,1.46,3.111,.59,t);C(0,0,3.11,3,.51,b,12,.397)
 else:
  B(0,0,.587,3.25,1.181,.388,red);B(0,.54,1.166,3.246,.226,.818,t,a=-.316)
  for d in [-1,1]:B(d*1.226,0,.221,.237,.972,.428,dark)
 end()
def service(o):
 node('platform',bev=.016)
 id=o['id'];i=o['variant']
 if id=='hvac':
  B(0,0,.671,2.8,1.79,1.28,grey)
  B(0,0,1.28,2.92,1.88,.16,ice)
  for x in [-.69,.69]:
   C(x,0,1.37,1.29,.111,ink)
   C(x,0,1.46,.32,.09,grey)
   for k in range(4):B(x,0,1.433+.006*k,1.16,.084,.055,grey,t=k*pi/4)
  for k in range(5):B(0,-.912,.24+.176*k,2.59,.146,.071,dark)
 elif id=='turbine':
  C(0,0,.541,.48,1.1,grey);C(0,0,1.365,1.32,.732,'819eba',16,.81)
  for k in range(12):B(.552*cos(k*pi/6),.552*sin(k*pi/6),1.365,.104,.107,.67,dark,t=k*pi/6)
  C(0,0,1.766,1.138,.13,ice)
 elif id=='crate':
  B(0,0,.662,1.33,1.33,1.324,'df8646')
  for d in [-1,1]:
   for s in [-1,1]:
    B(s*.586,d*.655,.67,.14,.065,1.331,'fbc46e')
    B(0,d*.652,.669+s*.58,1.32,.092,.132,'ffcf83')
   B(0,d*.651,.67,1.37,.092,.142,ice,r=.785*d)
   B(0,.45*d,1.333,1.31,.138,.095,ink)
 elif id=='tank':
  for x in [-.81,.81]:
   for y in [-.81,.81]:B(x,y,1,.23,.23,2,ink)
  C(0,0,2.881,3.25,2.87,'bf6645')
  for z in [1.5,2.2,3.61,4.3]:C(0,0,z,3.385,.174,dark)
  C(0,0,4.886,3.74,1.12,'51789b',12,.082)
 else:
  B(0,0,.231,1.85,1.25,.462,dark)
  for k in range(8):C(0,0,.781+k*.78,.31-.022*k,.8,red if k%2 else ice)
  for k in [1,3,5]:B(0,0,1+k*.69,2.33-.17*k,.126,.13,grey)
  C(0,0,7.17,.296,1.12,red);C(0,0,7.79,.316,.13,white)
 end()
def signal(o):
 id=o['id'];node('wayfinding',bev=.012)
 if id=='marker':
  B(0,0,0,.98,.195,.98,gold,r=.785)
  B(0,-.106,0,.691,.054,.691,ink,r=.785)
  B(0,-.16,0,.597,.083,.184,gold);B(0,-.16,0,.184,.103,.597,gold)
 elif id=='arrow':
  for d in [-1,1]:B(.392*d,.28,.054,1.096,.26,.063,ice,t=-d*.69)
  B(0,-.28,.054,.264,1.63,.07,ice)
 elif id=='stripe':
  for j in range(-4,5):B(j*.772,0,.044,.45,.675,.052,gold,t=.33)
 elif id=='cones':
  for k in [-1,0,1]:
   B(k,0,.066,.64,.64,.132,dark)
   C(k,0,.52,.55,.838,red,10,.175);C(k,0,.56,.343,.18,ice,10,.69)
 elif id=='beacon':
  C(0,0,.146,.684,.292,ink);C(0,0,.719,.392,1.1,lime)
  C(0,0,1.292,.53,.116,sea)
 elif id=='billboard':
  for d in [-1,1]:B(d*1.456,0,1.2,.22,.24,2.4,dark)
  B(0,0,2.4,4.9,.4,2.7,ink);B(0,-.204,2.4,4.62,.071,2.42,red)
  for j in [-1,0,1]:B(j*.92,-.261,2.41,.513,.08,1.69,ice,r=.43)
 elif id=='flag':
  B(0,0,1.26,.088,.088,2.52,dark);B(.63,0,2.138,1.275,.084,.76,blue);B(.428,0,2.138,.19,.116,.76,white,r=.361)
 elif id=='solar':
  B(0,0,.389,1.2,1,.78,dark);B(0,0,1,3.92,2.9,.098,grey,a=.244)
  for x in range(5):
   for y in [-1,0,1]:B((x-2)*.747,y*.944,1.061+.23*y,.704,.9,.061,'28468d',a=.244)
 elif id=='helipad':
  C(0,0,.108,6.22,.221,ink,24);C(0,0,.241,5.91,.06,ice,24);C(0,0,.28,5.32,.045,grey,24)
  for d in [-1,1]:B(1.06*d,0,.325,.64,3.5,.05,gold)
  B(0,0,.325,1.48,.69,.05,gold)
 elif id=='wind':
  B(0,0,1.773,.169,.169,3.546,ink)
  for j in range(5):solid((.244+j*.456,0,3.3-j*.08),(.78-j*.092,.78-j*.092,.479),red if j%2==0 else ice,(0,1.735,0),12,.88)
 else:
  B(0,0,1.75,1.284,.192,3.5,'8b3eca')
  for z in [1.341,2.28]:
   for d in [-1,1]:B(.237*d,-.12,z,.583,.084,.219,ice,r=d*.51)
 end()
for item in doc['recipes']:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 globals()[doc['id']](item)
 bpy.ops.export_scene.gltf(filepath=os.path.abspath('models/'+item['id']+'.glb'),export_format='GLB',export_apply=True,export_animations=False,export_texcoords=False,export_cameras=False,export_lights=False)

