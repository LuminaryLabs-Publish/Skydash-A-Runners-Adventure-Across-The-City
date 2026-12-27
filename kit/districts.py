"""Author the versioned route, architecture and equipment producer documents."""
import json
from pathlib import Path
root=Path(__file__).parent
colors='21e7db ffb92a ff4858 a692ff 98f845 24b6ff ff7497 00dea3'.split()
def document(name,steps):
 doc=dict(id=name,kind='producer',version='1',inputs={'state':'object'},outputs={'state':'object'},steps=[])
 source='input.state'
 for i,job in enumerate(steps):
  sid='stage-'+str(i)
  doc['steps'].append(dict(id=sid,use=job,version='1',bind={'state':source}))
  source=sid+'.state'
 doc['publish']={'state':source}
 return doc
def save(file,doc):
 (root/(file+'.nexus')).write_text(json.dumps(doc,indent=2)+'\n')
def family(key,items):
 doc=document(key,['blender-'+key]);doc['recipes']=items
 save('factories/'+key,doc)
families=[
 ('climb',2,3.45,'spire-steps signal-stack crown-rise canal-stairs glass-tower lightshaft high-garden sky-ladder'),
 ('fork',0,.65,'wharf-split kite-crossing south-hook sail-turn west-loop ferry-bend beacon-cut delta'),
 ('crane',3,1.05,'gantry chain-lift cargo-hook counterweight pick-up port-swing beam-walk'),
 ('wall',1,1.94,'bank-shot billboard canyon-rim sky-rail catwalk shoulder-pass'),
 ('timed',2,1.58,'elevator lift-bridge neon-tide buoy piston balancing-act'),
 ('collapse',1,.29,'broken-wharf tile-fall cable-drop hollow-roof quarry'),
 ('rail',1,1.11,'freight local express night-train monorail'),
 ('mixed',4,2.14,'storm-eye night-ferry twin-hoist switchyard thunderhead')]
terrains=[]
for kind,level,h,names in families:
 for i,name in enumerate(names.split()):
  # Unique width, timing, height, approach, lane and gap contract per route.
  w=round(2.35-.09*i,2)
  terrains.append(dict(id='line-'+name,kind=kind,variant=i,tint=colors[(i+len(terrains))%8],
   level=level,height=round(h+.21*i,2),width=w,edge=round(5.31-w/2,3),rate=round(1.34+i*.26,2),
   entry=[0,0],exit=[0,34],lead=round(2.1+i*.23,2),requires={'climb':'wall','mixed':'transfer','crane':'duck','fork':'jump','wall':'kick','timed':'timing','rail':'surf','collapse':'sprint'}[kind]))
assert len(terrains)==50
family('traversal',terrains)
for key,n,forms in [('fleet',25,'taxi shuttle freight tram courier'),('rigging',25,'derrick lift drum winch scaffold'),('facades',40,'lantern sail fins broadcast louvers cistern stair turbine'),('gear',20,'relay wing pack beacon')]:
 family(key,[dict(id=key+'-'+str(i),form=forms.split()[i//5],variant=i%5,tint=colors[(i*3+i//5)%8]) for i in range(n)])
for name,jobs in [('Terrain',['traversal']),('Vehicles',['fleet','rigging']),('Characters',['gear']),('Architecture',['facades'])]:
 save(name,document('sky-'+name.lower(),jobs))
save('City',document('city-works',['sky-terrain','sky-vehicles','sky-architecture','sky-characters']))
