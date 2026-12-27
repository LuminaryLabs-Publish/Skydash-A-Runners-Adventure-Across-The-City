"""Write the 3.1 producer graph. All dimensions are metres, decks pivot on top."""
from pathlib import Path
import json
root=Path(__file__).parent
def doc(name,uses):
 steps=[];source='input.state'
 for i,job in enumerate(uses):
  key='make-'+str(i)
  steps.append(dict(id=key,use=job,version='1',bind=dict(state=source)))
  source=key+'.state'
 return dict(id=name,kind='producer',version='1',inputs={'state':'object'},outputs={'state':'object'},steps=steps,publish={'state':source})
def save(name,data):
 (root/(name+'.nexus')).write_text(json.dumps(data,indent=2)+'\n')
palette='ff5549 13dbcf ffa928 a07afd 237fe9 92d934 f84b90'.split()
batches={
 'Traffic':{'motors':'coupe cab van haul flatbed bus coach','railcars':'metro tram metrojet freight'},
 'Aviation':{'aircraft':'rescue patrol cargo','elevators':'platform scissor container cable'},
 'Building':{'blocks':'quay atrium hotel studio office mill bank market depot museum','landings':'stair balcony garden sill scaffold duct catwalk'},
 'Lanes':{'links':'truss gantry pier skywalk','roadbeds':'road race dock switch freight strip coast metro'},
 'Traversal':{'fixtures':'chimney vent locker booster duct','beacons':'arrow cross lift exit'}}
jobs=[]
for group,fams in batches.items():
 for family,classes in fams.items():
  rows=[]
  for k,shape in enumerate(classes.split()):
   for v in range(7 if family=='blocks' else 5):
    i=len(rows)
    rows.append(dict(id=family+'-'+str(i),form=shape,variant=v,series=k,tint=palette[(k+v*3)%7],pivot='top' if family!='beacons' else 'base'))
  leaf=doc(family,['blender-'+family]);leaf['recipes']=rows
  save('factories/'+family,leaf)
 name='play-'+group.lower();jobs.append(name)
 save(group,doc(name,list(fams)))
save('Playable',doc('playable-city',jobs))
