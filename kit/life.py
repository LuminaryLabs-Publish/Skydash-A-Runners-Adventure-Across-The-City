"""Editable hard-surface silhouettes. +Z is up and -Y faces the player."""
import bpy,sys,json,runpy,tempfile,math
from math import pi
from pathlib import Path
doc=json.load(open(sys.argv[-1]))
with tempfile.TemporaryDirectory() as tmp:
 blank=Path(tmp)/'blank.json';blank.write_text('{"recipes":[]}')
 sys.argv.append(str(blank));m=runpy.run_path(str(Path(__file__).with_name('model.py')));sys.argv.pop()
B,C,node,end=(m[k] for k in ['B','C','node','end'])
ink,blue,pane,cyan,cream,sun,red,steel='101f43','234a77','24668b','70cedc','fff6db','ffcd42','ff4848','53728b'
def tower():
 h=(14 if f=='ward' else 25 if f=='vista' else 52)+2.41*v+1.17*k
 w=6.4+(v%4)*.63+.12*k;d=w*(.78+(k%4)*.09);t=1.65+k*.13
 B(0,0,h*.5,w,d,h,blue if k%3 else ink)
 B(0,0,h+.32,w+.33,d+.27,.58,col)
 if f!='horizon':
  for a in [-1,1]:
   B(a*(w/2-.23),-.08,h*.53,.49,d+.29,h*.93,col)
   for j in range(3+(v%3)):
    zz=h*(.11+j*.82/(3+v%3))
    B(a*(w/2+.055),0,zz,.17,d-.62,h*.083,pane if (j+k)%3 else cyan)
  for j in range(4+v%3):
   zz=h*(.11+j*.81/(4+v%3))
   B(0,-d*.5-.055,zz,w-1.27,.17,h*.086,cyan if (j+v)%4==0 else pane)
   if f=='vista' and j%2==1:B(0,-d*.5-.14,zz-h*.055,w-1,.43,.13,cream)
 else:
  B(-w*.26,0,h*.67,w*.64,d+.29,h*.56,steel)
  B(.37*w,-.09,h*.47,.53,d+.47,h*.91,col)
 if k%5==0:
  C(0,0,h+2,w*.86,3.1,steel,8,.6);C(0,0,h+4.25,.21,2.46,sun,6)
 elif k%5==1:
  B(-.78,0,h+2,w*.53,d*.82,3,steel);B(-1.3,0,h+4,w*.28,d*.52,1.12,col)
 elif k%5==2:
  B(0,0,h+1.52,w*.68,d*.74,1.73,ink);C(0,0,h+2.73,w*.68,.65,cyan,8)
 elif k%5==3:
  for a in [-1,1]:B(a*w*.28,0,h+2.6,.68,d*.71,4,col)
  B(0,0,h+4.5,w*.66,d*.74,.41,cream)
 else:
  C(0,0,h+2.43,w*.77,3.64,pane,6,.33)
 # Distinct rooftop silhouettes remain readable through the three fog banks.
 if f in ('horizon','vista') and v%2==0:
  if k in (0,4,9):
   for side in (-1,1):
    B(side*w*.36,0,h+3.35,.46,.92,6.25,ink)
    B(side*w*.36,0,h+6.52,.56,.96,.36,sun)
   B(0,0,h+5.8,w*.74,.64,.53,col)
  elif k in (1,5,7):
   for i in (-1,1):
    B(i*w*.32,.21,h+3.34,.78,.98,6.42,steel)
    B(i*w*.32,.21,h+5.92,.82,1.05,.51,cream)
  else:
   for i in (-1,1):
    B(i*w*.33,.15,h+2.26,1.04,d*.53,4.12,ink,r=-i*.27)
    B(i*w*.39,.15,h+4.27,.74,d*.39,.52,cyan)
 if f=='ward':
  B(0,-d/2-.34,h*.75,w*.92,.55,1.53,ink)
  for i in range(1+v%5):B(-1.7+i*.81,-d/2-.68,h*.75,.54,.15,1.08,col,r=.26)
def shelter():
 # A real open passage with two recessed cheeks and an inset lintel.
 h=2.67+.072*v
 for a in [-1,1]:
  B(a*1.27,0,h/2,.71,2.72,h,ink)
  B(a*1.27,-1.39,h*.49,.53,.12,h*.935,col)
  B(a*.942,-1.49,1.26,.117,.09,2.41,cyan)
  B(a*1.51,.04,1.53,.29,2.46,.58,pane)
 B(0,1.12,h/2,1.826,.45,h,blue)
 B(0,0,h+.074,3.59,3.03,.24,cream)
 B(0,0,h+.33,3.49,2.96,.26,ink)
 B(0,-1.58,h+.126,3.14,.148,.23,col)
 B(0,0,h+.83,1.6,1.06,.84,col)
 # The door has a consistent mint beacon with a cream roof glyph.
 B(0,-1.58,h+.47,2.74,.115,.13,'80ffac')
 for side in [-1,1]:
  B(side*.385,-1.59,h+.81,.95,.12,.14,cream,r=side*.55)
 if k%5==0:
  for a in [-1,1]:B(.28*a,-.58,h+.83,.19,.13,.73,cream,r=.5*a)
 elif k%5==1:
  for j in range(3):B(-.37+.37*j,-.59,h+.83,.18,.14,.62,cream,r=.21)
 elif k%5==2:
  for a in [-1,1]:B(0,-.57,h+.84+.19*a,1.16,.13,.15,cream)
 elif k%5==3:
  for a in [-1,1]:B(.38*a,-.582,h+.83,.17,.13,.64,cream)
  B(0,-.58,h+.82,.55,.16,.15,cream)
 else:
  B(0,-.58,h+.83,.22,.14,.7,cream);B(0,-.59,h+.832,.78,.18,.22,cream)
 for j in range(v+1):B(-1.32+.21*j,-1.562,h+.353,.14,.08,.14,cyan)
 if v%2:B(1.27,.75,h+1.09,.09,.09,1.52,steel);B(1.27,.75,h+1.86,.26,.26,.2,sun)
def infra():
 h=2.77+v*.32
 for a in [-1,1]:
  B(.89*a,0,h*.5,.29,.59,h,blue);B(.89*a,-.34,h*.56,.17,.16,h*.76,col)
 B(0,0,h+.075,2.35,.67,.22,col)
 if k%4==0:
  for j in range(2):B(0,j*.16,h*.52,.11,.14,h*1.09,cream,r=(j-.5)*1.26)
 elif k%4==1:
  C(0,0,h*.53,1.3,h*.71,steel,8);C(0,0,h*.78,1.38,.23,cyan,8)
 elif k%4==2:
  for j in range(5):B(0,-.36,h*(j+1)/6,1.63,.16,.13,steel)
 else:
  B(0,0,h+.34,3.71,.51,.26,sun);B(1.57,0,h-.14,.11,.11,.91,ink)
def car():
 length=3.32+.55*v;h=1.48+.1*(k%4)
 B(0,0,.61,1.9,length,.68,col);B(0,.15,h-.26,1.78,length-.81,.62,ink)
 B(0,.16,h+.086,1.89,length-.76,.123,cream if k%2 else col)
 for a in [-1,1]:
  for j in [-1,1]:
   B(.91*a,j*(length*.5-.63),.37,.235,.69,.68,ink)
   B(.65*a,j*(length*.5+.017),.687,.31,.09,.17,sun if j>0 else cream)
  B(a*.903,0,h-.26,.04,length-1.27,.36,pane)
 if k%3==0:B(0,.32,h+.24,1.05,.51,.18,cyan)
 if k%3==1:B(0,.22,h+.31,3.11,.16,.15,col)
def local():
 skin=['ffc694','9b5440','be694e','f9a879','784031'][k%5]
 B(0,0,1.12,.528,.411,.74,col);B(0,-.027,1.768,.514,.464,.554,skin)
 B(0,0,2.03,.59,.557,.149,ink if k%2 else blue)
 for a in [-1,1]:
  B(.16*a,0,.43,.24,.28,.68,ink);B(.16*a,-.074,.113,.27,.45,.166,cream)
  B(a*.361,0,1.229+a*.07*v,.18,.291,.53,blue,r=a*.068*(v+1))
  B(.361*a,0,.943+a*.07*v,.17,.24,.17,skin)
  B(a*.123,-.277,1.82,.064,.03,.099,ink)
 if v%2==1:B(0,.284,1.21,.4,.226,.46,sun)
 if k%3==1:B(0,-.1,2.08,.655,.63,.13,col)
def landmark():
 h=8.8+2.2*v+.26*k
 B(0,0,.49,4.7,4,1,ink)
 if k%4==0:
  for a in [-1,1]:B(1.59*a,0,h*.51,.65,2.11,h,col,r=a*.12)
  B(0,0,h,6.3,1.6,.86,sun)
 elif k%4==1:
  C(0,0,h*.5,3,h,cream,8,.42);C(0,0,h,5.64,2.04,col,8,1.18)
  C(0,0,h+1.66,5.4,1.13,pane,8)
 elif k%4==2:
  B(0,0,h*.5,1.03,1.01,h,steel);B(-2,0,h,15,.91,.84,sun)
  for i in range(7):B(-8+i*2,0,h+.91,.28,.46,1.5,col,r=.59*(-1)**i)
  B(-7,0,h*.66,.13,.13,h*.64,ink)
 else:
  C(0,0,h*.53,2,h,blue,6,.94)
  for j in range(4):C(0,0,h-1+j*1.47,3.2+j*.45,.82,col if j%2==0 else cyan,8,.89)
 C(0,0,h+2.41,.17,4.816,cream,6)
def market():
 h=1.38+.105*v
 if k%4==0:
  B(0,0,.43,1.71,1.32,.86,blue)
  for a in [-1,1]:B(a*.71,0,h*.5+.025,.094,.096,h,cream)
  for i in range(5):B((i-2)*.4,0,h,.389,1.51,.19,col if i%2 else cream,a=.13)
 elif k%4==1:
  B(0,0,.29,1.3,1.17,.61,ink);C(0,0,h*.5,.25,h,sun,6)
  C(0,0,h,1.55,1.21,col,8,.29);C(0,0,h+.48,1.14,.81,'50cc89',7,.39)
 elif k%4==2:
  B(0,0,h*.52,1.4,1.1,h,steel);B(0,-.61,h*.66,1,.194,h*.49,ink)
  for j in range(3):B(-.3+j*.3,-.736,h*.65,.117,.09,h*.24,col)
 else:
  C(0,0,h*.5,.14,h,ink,6);B(0,0,h,1.45,.21,.96,col)
  B(0,-.14,h,.68,.11,.135,cream)
fn={'house':shelter,'ward':tower,'vista':tower,'horizon':tower,'metro':car,'works':infra,'locals':local,'market':market,'crown':landmark}
for row in doc['recipes']:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 f=doc['id'].replace('life-','');k,v,col=row['style'],row['variant'],row['tint']
 node('deck',bev=0);fn[f]();obj=end()
 assert all(math.isfinite(x) for p in obj.data.vertices for x in p.co)
 assert len({tuple(sorted(tuple(round(v,5) for v in obj.data.vertices[a].co) for a in face.vertices)) for face in obj.data.polygons})==len(obj.data.polygons)
 bpy.ops.export_scene.gltf(filepath=str(Path('models',row['id']+'.glb').resolve()),export_format='GLB',export_apply=True,export_animations=False,export_texcoords=False,export_cameras=False,export_lights=False)
