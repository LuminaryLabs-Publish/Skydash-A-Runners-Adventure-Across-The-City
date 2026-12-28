"""Write the authored Skydash borough recipes in variant-major order."""
from pathlib import Path
import json
root=Path(__file__).parent
wards=['Downtown','Ironworks','Airport','Highrise','Harbour','Railyard','Gardens','Night Market','Mercy Hill','Skybridge']
motifs='clock smokestacks windsock obelisk lighthouse viaduct topiary lantern medical skywheel'.split()
colors='3985ba c96a44 57aecb 8374ca 238eb5 c88a51 369b82 c46596 758bbd 468ca9'.split()
families=[
 ('Roofyards','roofyard','dormer sunshade turbine waterworks shelterdeck glasshouse'),
 ('Highrises','highrise','cascade split slab lantern taper'),
 ('Frontages','frontage','oriel firestairs loggia shopfront'),
 ('Foundries','foundry','boiler pump press'),
 ('Monuments','monument','plaza podium colonnade'),
 ('Stations','wayside','tramstop signal'),
 ('Vignettes','vignette','morning evening')]
def write(title,id,steps,rows=None):
 d=dict(id=id,kind='producer',version='1',inputs=dict(state='object'),outputs=dict(state='object'),
        steps=[dict(id=f'step-{i}',use=provider,version='1',bind=dict(state=f'step-{i-1}.state' if i else 'input.state')) for i,provider in enumerate(steps)],
        publish=dict(state=f'step-{len(steps)-1}.state'))
 if rows:d['recipes']=rows
 (root/(title+'.nexus')).write_text(json.dumps(d,indent=2)+'\n')
for title,prefix,kinds in families:
 rows=[dict(id=f'{prefix}-{v*10+k}',variant=v,design=design,style=k,borough=ward,motif=motifs[k],tint=colors[k],pivot='wall-base' if prefix=='frontage' else 'base')
       for v,design in enumerate(kinds.split()) for k,ward in enumerate(wards)]
 write(title,'site-'+prefix,['blender-'+prefix],rows)
write('Outposts','outposts',['site-'+p for _,p,_ in families])
