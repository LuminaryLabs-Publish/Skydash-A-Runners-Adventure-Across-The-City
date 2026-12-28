"""Author the six provider recipe documents. Regenerate only to reset the roster."""
from pathlib import Path
import json
groups=['crew','city','roofs','course','props','motion']
names='blaze comet sunny mint kiwi dune indigo pop orbit fern chili salsa jet poppy flash swift coral moss sam opal'.split()
colors='ff4829 157cef ffb727 04cbaa b6ef46 ea7026 8354fb f34885 1ed6f9 148858 c92734 567af9 f792bf 469db8 8ab732 f3912d 33bcc1 7de29c 9763ec f9d066'.split()
pal='14b8c2 7cc879 ff923a 9972ff f34785'.split()
steel='4a89ad 488684 c06947 7165a2 304375'.split()
signals='hut vent solar tower water wind crane sign pipe palm umbrella planter tank dish shop horn kite cargo duct lounge marker arrow flag mast halo rings pylon ad helipad sails hoist depot rotor door satellite'.split()
def doc(id,ids):
 d=dict(id=id,kind='producer',version='1',inputs={'state':'object'},outputs={'state':'object'},steps=[])
 state='input.state'
 for p in ids:
  d['steps'].append(dict(id='make-'+p,use=p,version='1',bind=dict(state=state)))
  state='make-'+p+'.state'
 d['publish']=dict(state=state)
 return d
def save(p,obj):Path(p+'.nexus').write_text(json.dumps(obj,indent=2)+'\n')
save('Rooftop',doc('skyline-relay-v2',groups))
for family,total in zip(groups,[30,50,40,30,35,15]):
 d=doc(family,['blender-'+family]);d['recipes']=[]
 for i in range(total):
  n=i%5
  o=dict(variant=i,tint=pal[n],base=steel[n],style=i//5)
  if family=='crew':
   if i<20:
    o.update(id=names[i],jacket=colors[i],hair='361d2f 35172c 261b39 252d43 ffb831 743724 f6dfbe'.split()[(i*3)%7],skin='faa865 8e4a2f f6c08c b66339 e59259 663623'.split()[(i*5)%6],style=i%4)
   else:o.update(id=('glove-' if i<25 else 'battery-')+str(n),tint='43f6f4 b3ff58 bd94ff ffd24a ff7648'.split()[n])
  if family=='city':o.update(id='spire-'+str(i),floors=8 if i==17 else 5+(i*7)%9,width=7+i%4*.66)
  if family=='roofs':o.update(id=['terrace','ramp','landing','bridge'][i//10]+'-'+str(i%10),accent=colors[i%10])
  if family=='course':o.update(id=['hurdle','slide','vault','wall','gate','pad'][i//5]+'-'+str(n))
  if family=='props':o.update(id=signals[i])
  if family=='motion':o.update(id=['shuttle','fracture','sweeper'][i//5]+'-'+str(n))
  d['recipes'].append(o)
 save('factories/'+family,d)

