"""Write the authored Skydash borough recipes in variant-major order."""
from pathlib import Path
import json
root=Path(__file__).parent
wards=['Downtown','Ironworks','Airport','Highrise','Harbour','Railyard','Gardens','Night Market','Mercy Hill','Skybridge']
motifs='terraces chimneys fins needle sail tracks cypress lantern cross arch'.split()
colors='3985ba c96a44 57aecb 8374ca 238eb5 c88a51 369b82 c46596 758bbd 468ca9'.split()
families=[
 ('Rooftops','roofscape','atrium observatory greenhouse pavilion condenser relay'),
 ('Spires','pinnacle','citadel terraces prism twin obelisk'),
 ('Construction','gantry','crane scaffold lift derrick'),
 ('Machinery','motor','turbine piston compressor flywheel'),
 ('Transit','tram','express freight skimmer'),
 ('Details','fixture','tree kiosk bench lamp mailbox'),
 ('Refuges','refuge','portico gable beacon')]
def write(title,id,steps,rows=None):
 d=dict(id=id,kind='producer',version='1',inputs=dict(state='object'),outputs=dict(state='object'),
        steps=[dict(id=f'step-{i}',use=provider,version='1',bind=dict(state=f'step-{i-1}.state' if i else 'input.state')) for i,provider in enumerate(steps)],
        publish=dict(state=f'step-{len(steps)-1}.state'))
 if rows:d['recipes']=rows
 (root/(title+'.nexus')).write_text(json.dumps(d,indent=2)+'\n')
for title,prefix,kinds in families:
 rows=[dict(id=f'{prefix}-{v*10+k}',variant=v,design=design,style=k,borough=ward,motif=motifs[k],tint=colors[k],pivot='base')
       for v,design in enumerate(kinds.split()) for k,ward in enumerate(wards)]
 write(title,'ward-'+prefix,['blender-'+prefix],rows)
write('Boroughs','boroughs',['ward-'+p for _,p,_ in families])
