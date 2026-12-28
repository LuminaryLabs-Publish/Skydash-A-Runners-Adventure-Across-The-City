"""Cross-check nine factory receipts, stored Blender re-import counts and all GLB hashes."""
from pathlib import Path
import hashlib,json
def get(p):return json.loads(Path(p).read_bytes())
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(p,obj):Path(p).write_text(json.dumps(obj,indent=2)+'\n')
avenues=dict(belvedere='Belvederes',spandrel='Spandrels',cornice='Crossings',spirelet='Watchtowers',clockwork='Workshops',lantern='Streetlights')
zones={'patio':'Patios','citadel':'Citadels','utility':'Utilities','obelisk':'Markers','garden':'Gardens','carriage':'Carriages','haven':'Havens','keepsake':'Keepsakes'}
groups={'avenues-receipt':('Avenues',350),'precincts-receipt':('Precincts',300),'receipt':('Rooftop',200),'expansion-receipt':('Expansion',80),'icons-receipt':('Hover',30),'city-receipt':('City',160),'playable-receipt':('Playable',300),'life-receipt':('LivingCity',700),'boroughs-receipt':('Boroughs',300),'outposts-receipt':('Outposts',250)}
sites={'roofyard':'Roofyards','highrise':'Highrises','frontage':'Frontages','foundry':'Foundries','monument':'Monuments','wayside':'Stations','vignette':'Vignettes'}
boroughs={'roofscape':'Rooftops','pinnacle':'Spires','gantry':'Construction','motor':'Machinery','tram':'Transit','fixture':'Details','refuge':'Refuges'}
world={};summary={};seen=set()
life={}
for f in sorted(Path('check').glob('*.json')):
 meta=get('kit/'+f.stem+'.nexus')
 life[meta['id'][5:]]=f
assert len(life)==9
for receipt,(factory,goal) in groups.items():
 r=get('kit/'+receipt+'.json')
 assert r['pin']=='2b3e3f85bf61306cba5ce73358c48ad7564c842c'
 for f,h in r.get('inputs',{}).items():assert sha('kit/'+f)==h,f
 whole={}
 for family,entry in r['outputs']['state'].items():
  files=entry['files']
  base='proof/v45/' if family in avenues else 'proof/v44/' if family in zones else 'proof/v43/' if family in sites else 'proof/v42/' if family in boroughs else 'proof/'
  records=get(base+family+'.json')
  assert set(records)==set(files),family
  assert not seen.intersection(files),family
  if family in life:
   data=get(life[family])
   source='kit/'+life[family].stem+'.nexus'
   assert set(data)==set(files)
   assert all(records[k]['triangles']==v for k,v in data.items())
   world[life[family].stem]=dict(assets=len(files),triangles=sum(data.values()),source=source,reopened=len(data))
  elif family in boroughs or family in sites or family in zones or family in avenues:
   source='kit/'+(sites|boroughs|zones|avenues)[family]+'.nexus'
   imported=get(base+family+'-import.json')
   assert set(imported)==set(files)
   assert all(records[k]['triangles']==v['triangles'] and v['sha256']==files[k] for k,v in imported.items())
  else:
   source='kit/factories/'+family+'.nexus'
  assert {q['id'] for q in get(source)['recipes']}==set(files),family
  changed=0
  for name,digest in files.items():
   assert sha('kit/models/'+name+'.glb')==digest,name
   if Path('../baseline-models').exists() and family not in avenues:changed+=int(sha('../baseline-models/'+name+'.glb')!=digest)
   assert records[name]['triangles']>0 and records[name]['meshes']>0
  whole[family]=dict(source=source,assets=len(files),blenderMeshes=sum(q['meshes'] for q in records.values()),triangles=sum(q['triangles'] for q in records.values()))
  if Path('../baseline-models').exists():whole[family]['changed']=changed
  seen.update(files)
 assert sum(q['assets'] for q in whole.values())==goal
 summary[factory]=dict(assets=goal,receipt='kit/'+receipt+'.json',families=whole)
assert len(seen)==2670
assert sum(len(g['families']) for g in summary.values())==63
mesh=sum(a['blenderMeshes'] for g in summary.values() for a in g['families'].values())
assert mesh==2871
save('proof/v4/families.json',world)
details=dict(build=sha('index.html'),models=len(seen),meshes=mesh,groups=summary)
if Path('../baseline-models').exists():details['changed']=sum(a['changed'] for g in summary.values() for a in g['families'].values())
save('proof/v45/assets.json',details)
print('PASS',len(seen),'verified models,',mesh,'meshes,',details.get('changed','unmeasured'),'byte changes')
