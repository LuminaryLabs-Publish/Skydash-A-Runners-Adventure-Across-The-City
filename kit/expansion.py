"""Skydash 2.0 modules. Reuse the original solid, pivot, materials and export conventions."""
from pathlib import Path
import json,sys,runpy,tempfile,os,math,bpy
from math import pi,sin,cos
doc=json.load(open(sys.argv[-1]))
with tempfile.TemporaryDirectory() as d:
 f=Path(d)/'empty.json';f.write_text('{"recipes":[]}')
 sys.argv.append(str(f))
 try: lib=runpy.run_path(str(Path(__file__).with_name('model.py')))
 finally:sys.argv.pop()
B,C,node,end=[lib[n] for n in ('B','C','node','end')]
ink='090f33';dark='1d3564';steel='7891af';cream='fff1ce';ice='95fcff';red='ff3e45';pink='fc5799';blue='1069c7';lime='b3ff58';gold='ffca29'
def band(x,y,z,w,d,h,c):
 B(x,y,z,w,d,h,ink);B(x,y-d*.5,z,w*.95,.035,h*.68,c)
def disc(x,y,z,d,w,c,n=16):C(x,y,z,d,w,c,n,1,pi*.5)
def hazard(k,v,c):
 node('Housing',bev=.009)
 if k in ('electric','steam','slick'):
  B(0,0,.024,3,2.45,.07,ink);B(0,0,.068,2.72,2.39,.032,steel if k=='steam' else blue)
  for s in (-1,1):
   for j in range(5):B(s*1.41,.48*(j-2),.09,.129,.32,.047,c,t=s*.26)
  if k=='electric':
   for i in range(-4,5):B(i*.296,0,.095,.142,1.96,.05,dark)
   for j in (-1,1):
    B(.11*j,.44*j,.148,.25,1.18,.065,ice,t=-.58)
   # Both arms meet one center stroke. A duplicate here stacks the ink pass.
   B(0,0,.151,.78,.21,.07,ice,t=-.18)
  if k=='slick':
   for i in range(4+v):B(.43*sin(i*4),i*.32-.91,.105,.66+.5*cos(i),.092,.024,ice,t=.1)
   for s in (-1,1):B(s*.35,-.59,.126,.8,.18,.045,cream,t=-s*.48)
  if k=='steam':
   C(0,0,.093,2,.12,dark,16)
   for j in range(-4,5):B(0,j*.18,.155,1.83-abs(j)*.17,.115,.084,steel)
   for s in (-1,1):C(s*1.08,.79,.168,.36,.22,c,8);C(s*1.08,.79,.28,.24,.03,ink,8)
 elif k in ('rotor','fan'):
  for s in (-1,1):
   B(s*1.24,0,.72,.22,.5,1.46,dark)
   B(s*1.24,-.29,1.16,.22,.14,.52,c)
   B(s*1.24,0,.08,.56,.84,.16,ink)
  if k=='fan':
   disc(0,0,1.28,2.64,.48,dark);disc(0,-.252,1.28,2.4,.052,ink)
   for i in range(12):
    a=pi*i/6;B(1.24*sin(a),-.29,1.28+1.24*cos(a),.26,.04,.11,c,r=a)
  end();node('Blades',(0,-.4,1.28),bev=.008)
  for i in range(3+v):
   a=2*pi*i/(3+v)
   B(.68*sin(a),-.38,1.28+.68*cos(a),.34,.15,1.05,steel if k=='fan' else red,r=a)
   B(1.04*sin(a),-.39,1.28+1.04*cos(a),.37,.17,.16,c,r=a)
  disc(0,-.48,1.28,.64,.28,ink);disc(0,-.644,1.28,.38,.09,c,8)
 elif k=='glass':
  for s in (-1,1):
   B(s*1.49,0,1.157,.088,.21,2.246,ink);B(s*1.49,-.12,1.14,.093,.044,1.72,c)
   B(s*1.49,0,.16,.24,.62,.32,dark)
  for i in (-1,0,1):
   B(i*.96,0,1.12,.934,.078,2.13,'52cdda')
   for j in range(2):B(i*.96+(j-.5)*.37,-.05,1.3,.106,.035,1+.18*v,ice,r=.33)
  band(0,0,.7,2.92,.13,.24,c)
 elif k=='crane':
  for s in (-1,1):
   B(s*.82,0,3.35,.072,.08,4.45,ink,r=-s*.07)
  B(0,0,.78,2.9,1.46,1.44,dark)
  for j in range(8):B((j-3.5)*.346,-.752,.78,.262,.07,1.22,c)
  for z in [.16,1.4]:band(0,0,z,3,1.62,.18,red)
  for j in range(6+v):B((j-(5+v)/2)*.294,-.875,.76,.18,.05,.48,cream if j%2 else ink,r=.5)
 elif k=='drone':
  B(0,0,0,1.26,.96,.6,dark);B(0,0,.26,1.12,.87,.27,c)
  disc(0,-.53,0,.5,.22,ink);disc(0,-.665,0,.32,.08,red);disc(0,-.71,0,.156,.025,cream)
  for s in (-1,1):
   for d in (-1,1):
    B(.78*s,.37*d,.04,.99,.17,.16,ink,t=d*s*.4)
    C(1.19*s,.58*d,.17,.61,.24,c);C(1.19*s,.58*d,.338,.94,.084,ink)
    C(1.19*s,.58*d,.391,.28,.11,red,8)
 elif k=='debris':
  for i in range(7+v):
   a=i*2.4;B(sin(a)*.87,cos(a)*.54,.5+i*.135,.73,.67,.74,[steel,dark,c][i%3],r=a,t=a)
 else:
  for j in range(2+int(v==2)):
   x=(j-.5-.5*int(v==2))*.88;C(x,0,.59,.86,1.18,red,12)
   for z in [.08,.34,.93,1.14]:C(x,0,z,.91,.092,ink)
   C(x,0,1.2,.78,.04,steel);C(x+.15,0,1.26,.2,.11,c,8)
   B(x,-.439,.61,.43,.034,.43,c,r=.78)
   B(x,-.46,.693,.08,.02,.2,ink);B(x,-.467,.509,.076,.018,.068,ink)
 if k not in ('drone','rotor','fan','debris','barrel'):
  for j in range(v+1):B(.29*(j-v*.5),-1.195 if k in ('electric','steam','slick') else -.19,.13,.175,.15,.148,cream)
 end()
def landmark(k,v,c):
 node('District',bev=.018)
 B(0,0,.18,4.1,3.6,.36,ink);B(0,0,.41,3.9,3.44,.17,c)
 if k=='pagoda':
  for i in range(3):
   w=3.4-i*.68;z=.58+1.12*i
   B(0,0,z+.35,w-.6,w-.6,.88,red)
   for j in (-1,0,1):B(j*(w-.72)*.33,-w*.5+.27,z+.41,.19,.11,.51,gold)
   B(0,0,z+.86,w+.3,w+.3,.14,c);C(0,0,z+1.12,w,.46,ink,4,.48)
  C(0,0,4.26,.23,1.4,gold,8,.05)
 elif k in ('orchard','garden'):
  for j in range(3+v%2):
   x=1.35*sin(j*2.4);y=1.05*cos(j*2.4);z=1.77+.73*(j%2)+v*.14
   C(x,y,z*.5,.28,z,'82453d',7)
   for m in range(3):
    if k=='garden':B(x+.33*sin(m*2),y+.35*cos(m*2),z+m*.35,1.27,1.21,.92,[c,lime,'1ba892'][m],t=m*.4)
    else:C(x,y,z+m*.62,1.9-m*.34,1.61,[c,'16a886',lime][m],7,.04)
 elif k in ('transmitter','turbine'):
  h=4.5+v*.68;C(0,0,h*.5,.98,h,cream,8,.27)
  for m in range(4):C(0,0,h*(m+1)/5,1-.15*m,.22,c,8)
  if k=='transmitter':
   for i in range(3):C(0,0,h+.35*i,2-i*.36,.18,c if i%2 else ink,12)
   C(0,0,h+1,.17,2,red)
  else:
   disc(0,-.23,h,.8,.62,ink)
   for i in range(3):
    a=2*pi*i/3;B(sin(a)*1.71,-.34,h+cos(a)*1.71,.44,.22,3.1,c,r=a)
    B(sin(a)*2.8,-.359,h+cos(a)*2.8,.46,.24,.63,cream,r=a)
 elif k=='observatory':
  C(0,0,1.3,3.34,1.6,cream,16);C(0,0,2.1,3.59,.31,c,16)
  for j in range(5):C(0,0,2.35+j*.32,3.51-j*j*.139,.33,blue if j%2 else steel,16)
  C(.11,-1.14,3.7,1,3.3,dark,12,.76,.87)
  C(.11,-2.36,4.72,1.08,.52,c,12,1,.87)
 elif k=='harbour':
  C(0,0,2.8,2.76,5.26,cream,12,.6)
  for i in range(3):C(0,0,1.3+i*1.51,2.74-i*.36,.56,c)
  for z in [5.43,6.61]:C(0,0,z,2.7,.31,ink)
  C(0,0,6,1.77,1.2,gold);C(0,0,7,2.53,.67,red,12,.15)
 elif k=='refinery':
  for i in range(3):
   h=3.24+((i+v)%3)*1.12
   C(i-1,0,h/2,.94,h,dark)
   for j in range(3):C(i-1,0,h-j*.76,1.02,.34,c if j%2==0 else cream)
 elif k=='tram':
  B(0,0,1.65,5.7,2.22,2.05,c);B(0,0,2.78,5.9,2.34,.22,cream)
  for s in (-1,1):
   for j in range(5):B(j*1.06-2.12,s*1.12,1.92,.85,.06,.87,ink)
   B(s*2.87,0,1.86,.06,1.93,1.05,blue)
   B(s*2.88,0,1.02,.11,1.77,.21,gold)
 else:
  for s in (-1,1):B(s*1.44,0,2.5,.42,1.1,4.45,dark)
  band(0,0,3.45,5.5,.76,3.22,c)
  for i in range(5):
   for s in (-1,1):B(i*.98-2.12,-.438,3.45+s*.32,.22,.08,.98,ice,r=s*.64)
 end()
for rec in doc['recipes']:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 (hazard if doc['id']=='hazards' else landmark)(rec['base'],rec['variant'],rec['tint'])
 bpy.ops.export_scene.gltf(filepath=os.path.abspath('models/'+rec['id']+'.glb'),export_format='GLB',export_apply=True,export_animations=False,export_texcoords=False,export_cameras=False,export_lights=False)
