"""Author the district libraries. Each project has a distinct silhouette and pivot."""
from pathlib import Path
import json
here=Path(__file__).parent
cols='459fb0 e58643 4caaca 8178b7 187ead d09955 3bab90 ac69a1 5786b5 3d94af'.split()
families=[('Districts','ward',100),('Buildings','vista',150),('Shelters','house',60),('Infrastructure','works',80),('Transportation','metro',60),('Residents','locals',50),('Landmarks','crown',40),('StreetLife','market',100),('Skyline','horizon',60)]
def pack(id,steps):
 return {'id':id,'kind':'producer','version':'1','inputs':{'state':'object'},'outputs':{'state':'object'},'steps':[dict(id='produce-'+str(i),use=name,version='1',bind={'state':'input.state' if i==0 else 'produce-'+str(i-1)+'.state'}) for i,name in enumerate(steps)],'publish':{'state':'produce-'+str(len(steps)-1)+'.state'}}
def write(name,d):
 (here/(name+'.nexus')).write_text(json.dumps(d,indent=2)+'\n')
for title,prefix,n in families:
 d=pack('life-'+prefix,['blender-'+prefix])
 d['recipes']=[dict(id=prefix+'-'+str(i),variant=i//10,style=i%10,tint=('50d698' if prefix=='house' else cols[i%10]),pivot='street' if prefix in ['horizon','vista','ward'] else 'base') for i in range(n)]
 write(title,d)
write('LivingCity',pack('living-city',['life-'+prefix for _,prefix,_ in families]))
