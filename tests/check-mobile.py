"""Cross-check release evidence against the deployed game artifact."""
import hashlib,json
from pathlib import Path
def digest(path):
 return hashlib.sha256(Path(path).read_bytes()).hexdigest()
def read(path):
 return json.loads(Path(path).read_text())
candidate=read('proof/candidate.json')
build=candidate['game']
assert build==digest('index.html')==read('spine.json')['build']['game']
assert candidate['mobile']==digest('kit/mobile-receipt.json')
assert digest('kit/mobile.pack')==read('kit/mobile-receipt.json')['sha256']
assert candidate['nexus']=='a671e5427b605448f72f4fadd4411ea7d4c13abf'
assert candidate['engine']==digest('src/engine-runtime.mjs')
def proof(key):
 data=read('proof/'+key+'.json')
 assert data.get('build',data.get('game',data.get('candidate',data.get('after'))))==build,key
 assert not data.get('errors') and not data.get('browserErrors'),key
 return data
counts={}
for k in ['rules','v2/contact','v21/tests','browser','menus','ui','mobile/checks','v21/fallback','v21/browser']:
 d=proof(k)
 n=len(d.get('checks',d.get('cases',[])))
 assert n,k
 counts[k]=n
assert proof('v21/calendar')['wins']==366
assert proof('materials')['coatedMeshes']==496
assert len(proof('ui')['icons'])==30
assert all(a<b<c for a,b,c in [row['coverage'] for row in proof('surfaces')['results']])
assert proof('v22/geometry')['frontFacesRemoved']==0
assert proof('v22/trace')['saveUnchanged']
assert proof('v22/logic')['currentMedianUs']>0
p=proof('v22/paired')
assert set(p['runs'])=={'portrait','landscape'}
for name,r in p['runs'].items():
 assert r['triangleReductionPct']>20 and r['drawReductionPct']>0
 assert all(len(r[key]['rawMs'])==32 for key in ['before','after'])
assert len(p['images'])==5
for name,im in p['images'].items():
 assert im['meanAbsoluteChannelError']<.2 and im['fractionWithErrorAbove8']<.002
 for k in ('a','b'):assert Path(f'proof/v22/{k}-{name}.png').stat().st_size>10000
live=proof('v22/realtime')
assert live['rescued']==193 and live['result']=='win' and len(live['minutes'])==5
assert 280<live['wallSeconds']<360
touch=proof('mobile/touch-shift')
assert touch['checks']==60 and touch['touchRestart'] and touch['saved']['wins']==1
assert proof('audio')['sfxSource']==digest('src/sound.mjs')
assert proof('v22/final-census')['times']['noParticles']
print('PASS',build,counts)
