"""3.0 modular high lines and city fixtures. Pivots in metres, +Z up."""
from pathlib import Path
import bpy,json,runpy,sys,tempfile,math
from math import pi,cos,sin
doc=json.load(open(sys.argv[-1]))
with tempfile.TemporaryDirectory() as tmp:
 path=Path(tmp)/'empty.json';path.write_text('{"recipes":[]}')
 sys.argv.append(str(path))
 lib=runpy.run_path(str(Path(__file__).with_name('model.py')))
 sys.argv.pop()
B,C,node,end=[lib[k] for k in ['B','C','node','end']]
ink='11234b';steel='507dad';paper='f3ffff';gold='ffbb33';signal='31fff1';glass='235885'
def deck(o):
 w=o['width'];h=o['height'];k=o['kind']
 # The only walking face is the inset at z=0. Keep the original bottom
 # at -.44 and put the navy rim 28 mm below the inset at every viewing angle.
 B(0,0,-.234,w,8,.412,ink)
 surface={'climb':'36bcd0','wall':'3997b4','mixed':'549bae','crane':'e0a04a','timed':'56c8c7','rail':'7199b6','fork':'53c7c1','collapse':'df9052'}[k]
 B(0,0,-.052,w-.14,7.94,.104,surface)
 for s in [-1,1]:
  B(s*(w/2-.068),0,.009,.11,7.9,.027,paper)
  for j in range(3):B(.328*s,1.7*j-2.2,.014,.62,.21,.034,ink,t=-.55*s)
 for j in range(2+v):B((j-(v+1)*.5)*.17,-4.01,-.216,.091,.031,.24,signal)
 if k in ['climb','wall','mixed']:
  B(0,0,-h*.5-.3,w*.88,7.5,h,glass)
  for j in range(3+v):
   B(0,-3.84,-.6-j*(h-.53)/(3+v),w*.85,.21,.114,signal if j%2==0 else c)
  for s in [-1,1]:B(s*w*.45,0,-h*.5-.072,w*.094,7.66,h-.144,ink)
 if k=='fork':
  for j in range(4):B(0,-3+2*j,-.48,w+.08,.13,.27,gold,t=.07*v)
 if k in ['crane','timed']:
  for s in [-1,1]:
   C(.39*s*w,0,-1.15,.21,1.8,steel,8)
   B(0,3.2*s,-.59,w+.1,.38,.38,gold)
 if k=='collapse':
  for j in range(5):B(.27*(j%2),j-2,.047,w*.59,.09,.032,ink,t=(-1)**j*.54)
 if k=='rail':
  for j in [-1,1]:
   B(w*.39*j,0,-.77,.19,7.92,.86,ink)
   for i in range(6):B(w*.44*j,-3.16+i*1.25,-.8,.099,.85,.43,signal)
def fleet(o):
 k=o['form'];w=1.74+.07*v;d={'taxi':3.6,'shuttle':5,'freight':5.6,'tram':6,'courier':2.3}[k]+.2*v
 B(0,0,.54,w,d,.67,c);B(0,0,.24,w+.11,d+.11,.18,ink)
 cab=.62 if k in ('freight','courier') else .06
 B(0,-cab*d*.42,1.06,w*.94,d*(.85-cab),.81,glass)
 B(0,-cab*d*.42,1.51,w,d*(.86-cab),.14,paper)
 if cab:B(0,.18*d,1.1,w*.92,.53*d,1,steel)
 for s in [-1,1]:
  B(.33*w*s,-d*.5,.59,.38,.15,.17,paper)
  for j in [-1,1]:C(.498*w*s,.31*d*j,.27,.58,.33,ink,10,1,pi/2)
  for j in range(2+v):B(.473*w*s,((j/(1+v))-.5)*d*.71,1.12,.103,.1,.79,c)
 if k=='taxi':B(0,0,1.67,.66,.38,.2,gold)
 if k=='tram':B(0,0,1.75,1.21,.89,.39,c)
def works(o):
 k=o['form'];h=2.3+v*.4
 if k in ('drum','winch'):
  C(0,0,.78,1.25,1.52,ink,12,1,pi/2)
  for j in range(6+v):C(0,(j-(5+v)*.5)*.139,.78,1.31,.097,steel if j%2 else c,12,1,pi/2)
  if k=='winch':B(0,0,1.61,2.2,.35,.29,c)
 else:
  for s in [-1,1]:
   B(.68*s,0,h*.5,.23,.89,h,c)
   for j in range(3):B(0,s*.37,h*(j+.5)/3,.1,.12,1.56,steel,r=(-1)**j*.98)
  B(0,0,h,1.97,1.16,.28,ink)
  if k=='derrick':
   B(-1.9,0,h+.3,6.6,.76,.42,gold)
   B(-4.55,0,h-.8,.09,.09,2.4,ink);C(-4.55,0,h-2,.54,.45,c,8)
  elif k=='lift':B(0,0,h*.4,2.2,1.81,.32,paper)
  else:
   for j in range(3):B(0,0,.21+j*h*.32,2.13,1.3,.18,c)
 B(0,0,.08,2.2,1.69,.18,ink)
def facade(o):
 k=o['form'];h=2.61+.39*v
 B(0,0,.19,2.76,2.16,.38,ink)
 if k in ['lantern','cistern','broadcast']:
  C(0,0,h*.5,2.11,h,c,8 if k=='lantern' else 12,.2 if k=='broadcast' else .93)
  for j in range(3):C(0,0,h*(j+.6)/3,2.22 if k!='broadcast' else 1.4,.15,ink if j==0 else paper,8)
  C(0,0,h+.32,.16,.74,signal,6)
 elif k=='turbine':
  B(0,0,h*.5+.025,.38,.45,h,steel)
  for j in range(4):
   a=j*pi*.5+v*.39;B(sin(a)*.85,-.331-j*.018,h+cos(a)*.85,.4,.20,1.36,c,r=a)
  C(0,-.5,h,.58,.43,ink,8,1,pi*.5)
 else:
  for j in range(5):
   if k=='fins':B((j-2)*.51,0,h*.5,.19,1.76,h-.26*(j%3),c,t=.32)
   elif k=='stair':B(0,(j-2)*.43,(j+1)*h/10+.032,2.45,.43,(j+1)*h/5,c if j%2 else ink)
   elif k=='sail':B(0,0,h*(j+1)/5,2.8-j*.42,.51,h/5,c if j!=3 else paper,t=.44)
   else:B(0,0,h*(j+1)/5,2.56,1.46,.27,c,a=.38)
def gear(o):
 k=o['form'];B(0,0,0,.367,.17,.41,ink);B(0,.08,0,.32,.07,.342,c)
 for j in range(1+v):B(0,.13,.08-j*.05,.193,.03,.023,signal)
 if k=='relay':B(.12,0,.24,.04,.056,.29,paper)
 if k=='wing':
  for s in [-1,1]:B(.24*s,0,.06,.113,.12,.44,c,r=.57*s)
 if k=='beacon':C(0,0,.226,.17,.18,gold,8)
 if k=='pack':B(0,0,-.14,.459,.19,.08,paper)
for rec in doc['recipes']:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 v=rec['variant'];c=rec['tint'];node('module',bev=0)
 {'gear':gear,'traversal':deck,'facades':facade,'rigging':works,'fleet':fleet}[doc['id']](rec)
 end()
 bpy.ops.export_scene.gltf(filepath=str(Path('models',rec['id']+'.glb').resolve()),export_format='GLB',export_apply=True,export_animations=False,export_texcoords=False,export_cameras=False,export_lights=False)
