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
# The published A/B captures and unstepped shift stay paired with their
# original game hash. Current gameplay checks must match the new build.
mobile_build=read('spine.json')['v22']['candidate']
def proof(key):
 expected=mobile_build if key.startswith('v22/') else build
 data=read('proof/'+key+'.json')
 assert data.get('build',data.get('game',data.get('candidate',data.get('after'))))==expected,key
 assert not data.get('errors') and not data.get('browserErrors'),key
 return data
counts={}
for k in ['rules','v2/contact','v21/tests','browser','menus','ui','mobile/checks','v21/fallback','v21/browser']:
 d=proof(k)
 n=len(d.get('checks',d.get('cases',[])))
 assert n,k
 counts[k]=n
assert proof('v21/calendar')['wins']==366
assert proof('materials')['coatedMeshes']==656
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
assert read('proof/v22/live.json')['sha256']==mobile_build
assert candidate['signal']==digest('kit/signal-receipt.json')
assert read('kit/signal-receipt.json')['sha256']==digest('src/signal.json')
assert proof('v30/geometry')['frontFacesRemoved']==0
assert proof('v30/trace')['saveUnchanged']
assert proof('v30/parkour')['highLines']==250 and proof('v30/parkour')['pairs']==250
assert proof('v30/browser-city')['blockedCodec'] and len(proof('v30/browser-city')['tracks'])==5
assert proof('v30/realtime')['result']=='win'
assert proof('mobile/final30')['portrait']['samples']==32
endless=proof('v30/endless')
assert len(endless['runs'])==6 and all(run['distance']>=7*680 and run['peak']<=3 and not run['failure'] for run in endless['runs'])
signal=proof('v30/signal')
assert len(signal['images'])>=9 and len(signal['checks'])>=25
for name,expected in signal['images'].items():
 assert digest('proof/v30/'+name+'.jpg')==expected,name
for name,data in [('endless',endless),('signal',signal)]:counts[name]=len(data['checks'])
gallery=proof('v2/gallery')
assert len(gallery['rows'])==100 and len(gallery['drawn'])==80
# Historical incremental signal cost remains attached to its original candidate.
cost=read('proof/v23/cost.json')
assert cost['build']==read('spine.json')['v30']['baselineHtml']
assert cost['before']==mobile_build
for k,n,expected_delta in [('running',12,0),('impact',9,1),('recovered',4,0)]:
 before=cost[k]['before']['frames']
 after=cost[k]['after']['frames']
 assert len(before)==len(after)==n
 for a,b in zip(before,after):
  assert b['copies']==b['calls']-a['calls']==expected_delta
  assert b['triangles']-a['triangles']==2*expected_delta
print('PASS',build,counts)
