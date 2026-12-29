"""Bind simulation, packaged browser checks, delivery receipts and one spine to this build."""
from pathlib import Path as P
import hashlib,json,zipfile,subprocess
kit=P('.agent/skydash-kit');reports=kit/'reports';proof=P('proof/v53');out=P('../../deliver')
def read(p):return json.loads(P(p).read_bytes())
def sha(p):return hashlib.sha256(P(p).read_bytes()).hexdigest()
def save(p,x):P(p).write_text(json.dumps(x,indent=2,ensure_ascii=False)+'\n')
subprocess.run(['node','--input-type=module','-e',"import {gate} from './.agent/skydash-kit/gate.mjs';gate()"],check=True)
spine=read(kit/'spine.json')
game=sha('index.html')
src=read('proof/candidate.json')
web=read(proof/'web.json');bank=read(proof/'bank.json')
migration=read(proof/'migration.json')
summary=read(reports/'totals.json')
atlas=read('kit/wards-receipt.json')
assert summary['build']==game==web['standalone']==migration['build']==bank['build']==src['game']==sha(out/'Skydash-5.3-Offline.html')
assert atlas['sha256']==sha('src/wards.json') and len(set(atlas['signatures']))==summary['wards']==60
assert not summary['failed'] and summary['routes']==181 and summary['graphics']['count']==0
assert summary['pilot']==read(reports/'gate.json')['build']
assert len(read(reports/'pilot-paths.json')['routes'])==32 and read(reports/'canaries.json')['accepted']
ids=[]
for n in range(1,7):
 batch=read(reports/f'audit-{n}.json')
 assert batch['build']==game
 for item in batch['rows']:
  ids.append(item['node'])
  assert item['ok'] and not item['checks']['failed'] and not item['geometry']['issues']
  assert set(r['exit'] for r in item['runs'] if r['ok'])=={-1,0,1}
assert ids==list(range(60))
assert migration['wards']==60 and migration['samples']==780 and migration['match']
hour=read('proof/v4/hour.json')
assert hour['first']['seconds']==3600 and hour['first']['wards']==60 and hour['final']['seconds']==3720
checks=(proof/'checks.log').read_text().splitlines()
assert len(checks)==14 and all(x.startswith('PASS')for x in checks),checks
assert 'Daily wins with starting kit 366 / 366' in (proof/'suites.log').read_text()
assert [x['touch']for x in web['views']]==[False,True] and not web['errors']
assert all(x['loadEventCount']==1 for x in web['views'])
zipname=out/'Skydash-5.3-NimbleFox.zip'
with zipfile.ZipFile(zipname) as z:
 assert z.testzip() is None and len(z.namelist())==5
 assert web['stage']=={n:hashlib.sha256(z.read(n)).hexdigest()for n in z.namelist()}
 assert z.read('skydash.js') in P('index.html').read_bytes() and len(z.read('index.html'))<4*1024**2
 assert z.read('index.html').count(b'nimble-loaded')==2
capture={}
for name in ['towers','airport']:
 data=read(reports/(name+'-capture.json'));row=read(reports/(name+'-costs.json'))
 assert game==row['build']==data['build'] and not data['errors'] and row['maxPositionError']<.25 and row['inputs']==sha(data['tape'])
 assert len(data['frames'])==row['frames']
 end=data['frames'][-1]
 if name=='towers':
  assert end['ward']==10 and end['safe']==45
  assert set(range(0,4801,120)).issubset({v['tick'] for v in data['frames']})
 capture[name]=row
assert len(bank['files'])==10 and len(bank['metadata'])==3 and all(v['verified']for v in bank['files']+bank['metadata'])
assert {q['sha256']for q in bank['files'] if q['name'].endswith('.mp4')}=={x['hash'] for x in read(proof/'media.json')}
orig=read(reports/'foundation.json')
summary.update(engine=orig,bank=bank['folder'],nimbleZip=sha(zipname),host=web['stage'],generator=atlas['sha256'],checklist=checks,legacy=migration,soak=hour,browser=capture,contentStatus=bank['registration'],mobile='Chromium touch emulation',screening='Automated simulation and browser inspection. Hardware FPS, human playtesting and storefront approval are outstanding.')
save(proof/'validation.json',summary)
if 'publication52' not in spine:spine['publication52']=spine['publication']
spine['publication']=dict(status='Private 5.3 sandbox package',target='Nimble Fox HTML5',sha256=sha(zipname),published=False)
spine['build']={**src,'wards':atlas['sha256'],'receipt':sha('kit/wards-receipt.json')}
spine['production']=list(dict.fromkeys(spine['production']+['One shared three-module development kit','Prove Downtown Central and then generate all 60 wards']))
spine['sources']=list(dict.fromkeys(spine['sources']+['kit/parcours.mjs','src/ward-map.mjs','src/wards.json','kit/wards-receipt.json','tests/migration53.mjs','tests/check53.sh','tests/verify53.py','tests/stage53.sh']+[str(p) for p in sorted(kit.rglob('*')) if p.is_file() and reports not in p.parents and p.name!='spine.json']))
spine['v53'].update(status='Sandbox candidate verified',candidate=game,package=sha(zipname),wardCount=60,validation='proof/v53/validation.json',contentBank=bank['folder'],openItems=['Physical GPU and human testing','Rights and marketplace approval','Permanent catalog registration'])
spine['v53']['phases'][4].update(state='complete',verification='proof/v53/validation.json',web='proof/v53/web.json',changes=['Five local stair repairs','Near-face cutaway','Host script split','Retain both historical layouts in the two-ward legacy test'])
spine['evidence']=[v for v in spine['evidence'] if not isinstance(v,dict) or v.get('phase')!='5.3']
for idx,(title,detail,files) in enumerate([
 ('Foundation','Original 5.2 rebuilt exactly. Pinned runtime, kit exports and service verified.',['foundation.json']),
 ('City generation','One 680 m pilot compiled twice, with equal signatures.',['pilot-generator.json']),
 ('Pathway Solver','32 forks and four reference runs. Shifted steps failed and regenerated.',['pilot-paths.json','canaries.json']),
 ('Visual Inspector','Corrected shelf cutaway. Camera, geometry and browser sample tests passed.',['pilot-geometry.json','central.jpg','central-costs.json','gate.json']),
 ('Expansion','60 wards. 181 input replays. 780 historical samples. One simulated hour plus a two-minute resume.',['city-generator.json','totals.json','repairs.json','district.jpg','airport-east.jpg','towers.jpg'])],1):
 refs=[str(reports/f)for f in files]
 if idx==5:refs+=['proof/v53/'+f for f in ['web.json','validation.json','checks.log','migration.json','media.json','bank.json']]
 assert all(P(f).is_file()for f in refs)
 spine['evidence'].append(dict(phase='5.3',batch=f'{idx:02} · '+title,outcome=detail,game=game if idx==5 else summary['pilot'] if idx>1 else orig['baseline'],evidence=refs))
save(kit/'spine.json',spine)
print('Verified source, native checks, browser and five host files',game,sha(zipname))
