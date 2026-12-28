"""Skydash 3.1. Pivoted contact decks, architecture and functional transport."""
from pathlib import Path
from math import pi,cos,sin
import bpy,json,runpy,sys,tempfile
doc=json.load(open(sys.argv[-1]))
with tempfile.TemporaryDirectory() as tmp:
 empty=Path(tmp)/'blank.json';empty.write_text('{"recipes":[]}')
 sys.argv.append(str(empty));lib=runpy.run_path(str(Path(__file__).with_name('model.py')));sys.argv.pop()
B,C,node,end=[lib[k] for k in ('B','C','node','end')]
ink='132549';deep='234071';glass='1879a3';sun='ffbd2b';beam='49f6ee';snow='f4fff3';red='fc4760';slate='5973a2'
def stripe(y,z,w=.65):
 for a in [-1,1]:B(.245*a*w,y,z,.492*w,.101,.03,ink,t=a*.54)
def roof(w,d,h=.2):
 # Sink the underlay below the contact surface. Keep paint higher than body panels.
 B(0,0,-h/2-.022,w,d,h,ink)
 # Keep the traversal strip brighter than either side lane.
 B(0,0,-.033,w-.08,d-.07,.066,c)
 for sign in [-1,1]:B(sign*(w*.5-.083),0,.002,.073,d-.11,.021,snow)
def block():
 w,d=7.8,8
 h=17.5+1.2*v+.32*k
 B(0,0,-h/2-.2,w-.27,d-.2,h,deep)
 B(0,0,-.26,w,d,.48,ink)
 B(0,0,-.043,w-.14,d-.14,.09,['94c9d1','b5dadd','8baedf','ffcf88','9de2cf'][k%5])
 for side in [-1,1]:
  B(side*3.69,0,.015,.18,7.86,.023,c)
  B(0,side*3.83,.027,7.55,.12,.039,snow)
  B(side*3.6,0,-h/2-.15,.49,7.84,h-.84,c)
  for row in range(5):
   z=-1.51-row*3.11
   B(0,side*3.936,z,6.5,.084,1.82,glass if (row+k)%3 else slate)
   B(side*3.816,0,z,.145,7.25,1.78,glass if row%3 else deep)
   if k%3==0 or row==0:B(0,side*3.99,z-.91,6.74,.18,.17,c)
  for col in range(2+v%4):
   x=(col/(1+v%4)-.5)*5.2
   B(x,side*3.983,-7.8,.14,.1,14.64,ink if k%2 else snow)
   B(side*3.875,x,-7.8,.17,.15,14.62,c if (k+col)%2 else ink)
  if k in (2,4,7,9):
   for j in range(2+v%3):B(0,side*4.07,-2.7-j*3.11,6,.39,.26,snow)
  if k in (1,5,8):B(side*2.85,0,.021,.22,5+.32*v,.035,snow)
 if k%2:
  for j in range(2+v%3):stripe(j*1.13-1.15,.033,1.95)
 else:
  for j in range(1+v%3):B(0,-2.2+j*.39,.03,3+.14*k,.11,.043,snow)
def walk():
 roof(3,5)
 for a in [-1,1]:
  B(1.22*a,0,-.38,.22,4.91,.63,slate)
  for j in range(3+v):B(a*1.34,(j/(2+v)-.5)*4.43,-.31,.31,.18,.6,ink if k%2 else sun)
 if f=='links':
  for j in range(4):B(0,(j-1.5)*1.15,-.49,2.58,.19,.26,snow,t=(-1)**j*(k+1)*.21)
 if k%2==0:
  for j in range(1+v):B(0,-2+j*.74,.011,2.41,.15,.025,snow)
 else:
  stripe(-1,.01,2);stripe(.3,.01,2)
 if k>2:B(0,0,-.34,1.65,4.9,.42,deep)
def sedan():
 # The greenhouse sits under the playable landing rack.
 w,d=2.45,4.1
 B(0,0,-1.194,2.31,4.1,.56,c)
 B(0,-.1,-.93,2.245,3.88,.28,c)
 B(0,-.2,-.398,1.98,2.2,.685,glass)
 for a in [-1,1]:
  B(0,a*1.32-.1,-.503,1.964,.115,.884,deep,a=a*.635)
  B(0,a*1.993,-1.4,2.33,.176,.13,ink)
  B(0,a*1.59,-.837,2.26,.857,.16,c)
  B(a*1.008,-.1,-.495,.08,.14,.69,ink)
  B(a*1.15,-.1,-1.28,.084,3.87,.12,snow if k else sun)
  B(a*1.02,.85,-.55,.38,.22,.17,c)
  for sign in [-1,1]:
   C(a*1.077,1.31*sign,-1.44,.814,.281,ink,12,1,pi/2)
   C(a*1.212,1.31*sign,-1.44,.49,.085,slate,8,1,pi/2)
   C(a*1.25,1.31*sign,-1.44,.21,.04,sun,8,1,pi/2)
   B(a*.72,2.07*sign,-1.06,.581,.069,.226,snow if sign>0 else red)
  if k==0:B(.72*a,-1.72,-.66,.084,.11,.425,ink)
  for j in range(1+v):B(a*1.17,-.48+j*.21,-1.028,.049,.122,.244,snow,t=.34)
 if k==0:B(0,-1.7,-.394,2.16,.42,.12,ink)
 if k==1:B(0,-1.024,.082,.74,.27,.18,sun)
 roof(w,2.36,.13)
 for a in [-1,1]:
  B(a*1.13,0,-.04,.175,d,.1,c)
  B(0,a*1.84,-.069,w-.06,.24,.12,ink)
  for j in range(2):B(0,a*(1.28+j*.32),-.041,2.2,.165,.08,snow if j else c)
 stripe(-.43,.026,1.4);stripe(.225,.026,1.4)
def traffic():
 if f=='motors' and k<2:return sedan()
 train=f=='railcars'
 w,d,h=(3.12,6.5,3.05) if train else (2.45,4.1,1.8) if k<3 else (2.92,5.6,2.73) if k<5 else (2.8,5.8,2.75)
 roof(w,d,.17)
 B(0,0,-h*.54,w-.12,d-.17,h*.77,c)
 B(0,0,-h*.32,w-.07,d-.1,h*.34,glass)
 B(0,0,-h*.86,w,.91*d,.26,ink)
 if k in (1,3,6) and (train or k!=1):
  for a in [-1,1]:B(a*(w*.47),-.48,-h*.50,.31,.34,h*.58,sun)
 if train and k==3:
  for a in [-1,1]:B(0,a*2.01,-.215,3.27,.15,.35,c)
 if train or k>=5:
  B(0,-d*.5+.034,-h*.194,1.45,.17,.235,ink)
  B(0,-d*.5-.066,-h*.194,.87,.03,.105,beam)
 if k in (3,4) and not train:
  B(0,-.12*d,-h*.44,w+.03,d*.64,h*.72,c)
  for j in range(4+v):B(0,-d*.37+j*d*.055,-h*.44,w+.07,.12,h*.68,deep)
 for a in [-1,1]:
  for j in range(2+v%3):
   B(a*(w*.5-.024),(j/(1+v%3)-.5)*d*.72,-h*.32,.08,.12,h*.41,ink)
  for b in [-1,1]:
   C(a*(w/2-.11),b*d*.327,-h+.327,.654,.26,ink,10,1,pi/2)
   C(a*(w/2+.03),b*d*.327,-h+.327,.323,.07,snow,8,1,pi/2)
   B(a*w*.32,b*(d*.5-.056),-h*.66,.52,.11,.175,snow if b==1 else red)
  B(0,a*(d*.5-.039),-h*.78,w-.15,.115,.112,ink)
 for j in range(1+v%3):stripe(-.82+j*.83,.015,1.32)
 if train:
  for i in range(k+1):B(0,-2.5+i*1.46,.016,2.8,.14,.036,snow)
def aircraft():
 cargo=k==2;w,d=(3.62,5) if cargo else (3.3,4.7)
 roof(w,d,.29)
 for a in [-1,1]:
  B(0,1.61*a,-.17,4.26,.18,.18,ink)
  B(2.23,a*1.19,.05,1.59,.14,.15,sun)
  B(0,a*(1.23+.07*v),.01,2.73,.17,.033,ink)
  B(a*.54,0,.022,.22,1.63,.04,snow)
 B(0,0,.022,.91,.224,.04,snow)
 x=3.38
 B(x,0,.83,1.98,3.25,1.36,c)
 B(x,-1.18,1.22,1.42,1.32,1.03,c,a=.19)
 B(x,-1.53,.62,1.67,.59,.33,ink)
 C(x,-1.47,1.23,1.08,.84,glass,8,1,pi/2)
 B(x,1.34,1.06,1.87,1.39,1.17,glass,a=-.16)
 B(x,1.68,.51,1.85,1.09,.41,snow)
 B(x,-.32,1.53,1.34,2.13,.51,ink)
 B(x,-2.45,.97,.48,3.48,.48,c,a=-.17)
 B(x,-3.97,1.46,.16,1.15,1.57,c,a=-.36)
 B(x,-3.92,1.46,1.76,.48,.17,ink)
 B(x,-4.32,1.82,.134,.34,1.29,sun,a=-.23)
 for j in range(2):B(x+.16,-4.12,1.72,.086,1.52,.107,ink,a=j*pi*.5+.33)
 C(x,0,2.02,.22,.71,ink,10)
 C(x,0,2.37,.51,.14,sun,10)
 for a in [-1,1]:
  B(x+a*.84,.12,-.23,.115,4.02,.16,ink)
  B(x+a*.97,.39,1.03,.085,1.48,.71,glass)
  for j in range(2+v):B(x+a*.998,-1.29+j*.136,1.17,.08,.055,.36,deep)
  for j in [-1,1]:B(x+a*.75,j*.89,.03,.09,.13,.46,snow,r=.25*a)
 if cargo:
  B(0,0,-1.04,3.33,4.64,1.68,deep)
  for j in range(6):B(0,-2+j*.8,-1,3.43,.17,1.61,c)
 if k==1:C(x,2.22,.55,.382,.42,sun,8,1,pi/2)
def lift():
 roof(3.95,4.1)
 for a in [-1,1]:
  B(a*1.75,0,-.38,.3,4,.59,c)
  for j in range(2+v):B(a*1.51,-1.45+j*2.9/(1+v),-.48,.31,.14,.83,sun)
  B(0,.94*a,-.44,3.74,.16,.58,deep,t=a*.19*k)
 stripe(-.62,.016,2.44);stripe(.76,.016,2.44)
def road():
 B(0,0,-.575,8.3,15,1.09,ink)
 B(0,0,-.04,8.14,14.97,.08,slate if k%2 else deep)
 for a in [-1,1]:
  B(a*3.8,0,.011,.21,14.93,.034,c)
  for i in range(5+v):B(a*2.28,-6.63+i*13.36/(4+v),.018,.16,.94,.031,snow)
 if k%3==1:
  for j in range(4):B(0,-5+j*3,.016,3.24,.14,.028,ink)
 if k>2:B(0,0,-1.15,5.38,14,.54,c)
def equipment():
 w=1.83+.04*v;h=.51+.125*k
 B(0,0,-h/2-.03,w,2,h,ink);B(0,0,-.064,w+.1,2.11,.14,c)
 for j in range(2+v):B(0,-.8+j*1.6/(1+v),.022,1.51,.084,.026,snow)
 if k%2:C(0,0,-h,.54,.46,slate)
def sign():
 B(0,0,.055,1.8,1.97,.11,ink)
 for a in [-1,1]:B(a*.792,0,.116,.105,1.84,.03,c)
 if k==2:
  for a in [-1,1]:B(.32*a,0,.118,.16,1.37,.04,snow)
  B(0,0,.118,.48,.18,.04,snow)
 else:
  for j in range(1+v%3):stripe(j*.53-.54,.136,1.24)
 for j in range(1+v):B(-.58+j*.27,-.87,.121,.105,.125,.04,c)
 B(0,.86,.128,.55+.12*k,.07,.04,beam)
for row in doc['recipes']:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 k,v,c,f=row['series'],row['variant'],row['tint'],doc['id']
 if f in ('blocks','landings','links','roadbeds'):
  c=['559ba6','589bbe','709ba9','669fc7','6393ae','5eacc1','5c90ae','849eac','63a09f','7997b8'][k%10]
 elif f=='aircraft':c='eeaa39' if k!=2 else '459ca9'
 node('deck',bev=0)
 {'blocks':block,'landings':walk,'links':walk,'motors':traffic,'railcars':traffic,'aircraft':aircraft,'elevators':lift,'fixtures':equipment,'beacons':sign,'roadbeds':road}[f]()
 end()
 if f=='aircraft':
  node('Rotor',(3.38,0,2.475),bev=0)
  for a in [0,pi*.5]:
   B(3.38,0,2.475,3.66,.146,.073,ink,t=a)
   for sign in [-1,1]:
    B(3.38+sign*cos(a)*1.68,sign*sin(a)*1.68,2.481,.285,.161,.082,sun,t=a)
  C(3.38,0,2.52,.44,.126,c,10)
  end()
 bpy.ops.export_scene.gltf(filepath=str(Path('models',row['id']+'.glb').resolve()),export_format='GLB',export_apply=True,export_animations=False,export_texcoords=False,export_cameras=False,export_lights=False)
