"""Write the authored Skydash borough recipes in variant-major order."""
from pathlib import Path
import json
root=Path(__file__).parent
wards=['Downtown','Ironworks','Airport','Highrise','Harbour','Railyard','Gardens','Night Market','Mercy Hill','Skybridge']
motifs='sunrise forge wing helix wave trestle bloom fan star arc'.split()
colors='3985ba c96a44 57aecb 8374ca 238eb5 c88a51 369b82 c46596 758bbd 468ca9'.split()
families=[
 ('Patios','patio','laundry cafe sundeck stairwell games weather'),
 ('Citadels','citadel','buttress chimney fluted staggered crown'),
 ('Utilities','utility','hopper flypress blower winch'),
 ('Markers','obelisk','spire sculpture gallery rotunda'),
 ('Gardens','garden','nursery orchard gazebo'),
 ('Carriages','carriage','commuter courier terminal'),
 ('Havens','haven','workshop power station airlift clinic'),
 ('Keepsakes','keepsake','letters hobbies lunch travel recovery')]
def write(title,id,steps,rows=None):
 d=dict(id=id,kind='producer',version='1',inputs=dict(state='object'),outputs=dict(state='object'),
        steps=[dict(id=f'step-{i}',use=provider,version='1',bind=dict(state=f'step-{i-1}.state' if i else 'input.state')) for i,provider in enumerate(steps)],
        publish=dict(state=f'step-{len(steps)-1}.state'))
 if rows:d['recipes']=rows
 (root/(title+'.nexus')).write_text(json.dumps(d,indent=2)+'\n')
for title,prefix,kinds in families:
 small=prefix in ('haven','keepsake')
 count=5 if small else 10
 rows=[dict(id=f'{prefix}-{v*count+k}',variant=v,design=design,style=k,
            borough=wards[k]+' / '+wards[k+5] if small else wards[k],
            motif=motifs[k],tint=colors[k],pivot='base')
       for v,design in enumerate(kinds.split()) for k in range(count)]
 write(title,'zone-'+prefix,['blender-'+prefix],rows)
write('Precincts','precincts',['zone-'+p for _,p,_ in families])
