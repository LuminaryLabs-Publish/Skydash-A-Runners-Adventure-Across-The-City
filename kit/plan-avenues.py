from pathlib import Path as P
import json
import math
base=P(__file__).resolve().parent
fam={'Belvederes':('belvedere','pavilion twin sawtooth kilns observatory pagoda atrium corkscrew'),'Spandrels':('spandrel','sail louvers ribbed crown saw fins'),'Crossings':('cornice','plate beams frames diagonal truss'),'Watchtowers':('spirelet','clock disks fork lantern'),'Workshops':('clockwork','chiller fan boiler solar'),'Streetlights':('lantern','lamp box signal shrub cedar grove flag beacon')}
def write(name,text):(base/name).write_text(text)
def load(name):return (base/name).read_text()
parent=json.loads(load('Precincts.nexus'));parent['id']='avenues';parent['steps']=parent['steps'][:6];parent['publish']['state']='step-5.state'
meta=json.loads(load('Patios.nexus'))
for step,(title,(name,types)) in zip(parent['steps'],fam.items()):
 step['use']='zone-'+name
 d=json.loads(load('Patios.nexus'));d['id']=step['use'];d['steps'][0]['use']='blender-'+name
 d['recipes']=[dict(r,id=f'{name}-{10*j+i}',variant=j,design=design,pivot='top' if name=='cornice' else 'base') for j,design in enumerate(types.split()) for i,r in enumerate(meta['recipes'][:10])]
 write(title+'.nexus',json.dumps(d,indent=2)+'\n')
write('Avenues.nexus',json.dumps(parent,indent=2)+'\n')
s=load('precincts.mjs').replace('eight district-specific ornament','six district and bridge').replace('precincts','avenues').replace('Precincts','Avenues').replace('v44','v45').replace('author-avenues.py','plan-avenues.py').replace('.size,300','.size,350')
s=s[:s.index('const family=')]+"const family={Belvederes:80,Spandrels:60,Crossings:50,Watchtowers:40,Workshops:40,Streetlights:80}\n"+s[s.index('const providers='):]
s=s.replace("{stdio:'inherit'}","{stdio:'inherit',cwd:import.meta.dirname,env:{...process.env,PWD:import.meta.dirname}}").replace('const span=count===25?5:10','const span=10')
write('avenues.mjs',s)
tail=load('precincts.py').split('def verify_surfaces(obj):')[1]
tail=tail[:tail.index('fn=dict(')]+'''fn=dict(belvedere=roof,spandrel=wall,cornice=span,spirelet=landmark,clockwork=machine,lantern=lantern)
'''+tail[tail.index('bpy.ops.wm.read_factory_settings'):]
write('avenues.py',load('avenues.py').split('def verify_surfaces(obj):')[0]+'\ndef verify_surfaces(obj):'+tail)
s=load('precincts-verify.py').replace('v44','v45').replace('cols=5 if len(rows)==25 else 10','cols=10')
s=s[:s.index(' assert abs(min')]+''' assert abs((max if family=='cornice' else min)(v.co.z for v in o.data.vertices)-(.0265 if family=='cornice' else 0))<.0001,key
 dimensions=list(o.dimensions)
 if family=='cornice':assert abs(dimensions[0]-3)<1e-4 and abs(dimensions[1]-5)<1e-4
 assert all(a<=b+.001 for a,b in zip(dimensions,dict(belvedere=(5,5,6),spandrel=(11,.8,3),cornice=(3,5,1),spirelet=(6,6,17),clockwork=(4,4,5),lantern=(2,2,5))[family])),(key,dimensions)
'''+s[s.index(" o['borough']"):]
s=s.replace('("garden","patio","keepsake")','("belvedere","cornice","clockwork")')
write('avenues-verify.py',s)
s=load('precincts-audit.py').replace('precincts','avenues').replace('v44','v45').replace('Patios Citadels Utilities Markers Gardens Carriages Havens Keepsakes',' '.join(fam)).replace('==300','==350').replace('eight editable sheets, 300','six editable sheets, 350').replace('20 x 15','25 x 14').replace('i%20-9.5','i%25-12').replace('7-i//20','6.5-i//25').replace('2400','3000').replace('1800','1680').replace('ortho_scale=60','ortho_scale=75').replace('cols=5 if len(rows)==25 else 10','cols=10').replace('# Interleave the two 25-item grids last to finish the final five rows.','')
write('avenues-audit.py',s)

