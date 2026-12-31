"""Verify the accelerated release plus the provenance of the original 100-pass ledger."""
import hashlib,json,zipfile,subprocess
from pathlib import Path as P
def sha(b):return hashlib.sha256(b).hexdigest()
def load(p):return json.loads(p.read_bytes())
def h(p):return sha(p.read_bytes())
d=P('proof/perf')
v=P('proof/v60')
s=P('.agent/skydash-kit')
report=load(d/'validation.json')
game=h(P('index.html'))
origin=load(v/'delivery.json')['standalone']
baseline=load(v/'control.json')['counts']['build']
assert game==report['build']==load(s/'spine.json')['performance60']['candidate']
assert load(d/'web.json')['standalone']==game
assert load(s/'reports/totals.json')['build']==game
assert load(s/'reports/totals.json')['failed']==[]
assert load(s/'reports/totals.json')['wards']==60 and load(s/'reports/totals.json')['routes']==181
assert load(s/'reports/totals.json')['graphics']['count']==0
assert load(d/'migration.json')['match'] is True
assert load(d/'import53.json')['midair']==60
for n in ('migration','import53','loading'):
 assert load(d/(n+'.json'))['build']==game
checks=(d/'checks.log').read_text().splitlines()
assert len(checks)==19 and all(a.startswith('PASS ') for a in checks)
for path,expected in report['sha256'].items():
 assert h(P(path))==expected,path
# Verify the actual pre-patch chain. Only the files declared in the performance
# manifest may differ from their terminal snapshot.
changes=report['changes']
ledger=load(v/'passes.json')
assert [e['id'] for e in ledger]==[f'M{m:02d}.{i}' for m in range(20) for i in range(1,6)]
state={}
with zipfile.ZipFile(v/'changes.zip') as z:
 assert not z.testzip()
 for entry in ledger:
  assert entry['changes']
  for p,r in entry['changes'].items():
   if p in state:assert state[p]==r['before'],p
   assert r['after']!=r['before'] and sha(z.read(entry['id']+'/'+p))==r['after'],p
   state[p]=r['after']
for path,before in state.items():
 if path in changes:
  assert changes[path]['before']==before and changes[path]['after']==h(P(path)),path
 else:assert before==h(P(path)),path
for path,r in changes.items():assert h(P(path))==r['after'],path
with zipfile.ZipFile(d/'prior-reports.zip') as z:
 assert not z.testzip()
 assert set(z.namelist())=={k for k in changes if k.startswith('.agent/skydash-kit/reports/')}
 for k in z.namelist():
  assert changes[k]['before']==sha(z.read(k)) and changes[k]['after']!=changes[k]['before']
assert set(k for k in changes if k.startswith('src/'))=={'src/batches.mjs','src/box-stream.mjs','src/scene.mjs'}
assert all(h(P(k))==val for k,val in load(v/'baseline.json')['hashes'].items() if k.startswith('kit/') and k.endswith('.nexus') and k in report['retainedProducers'])
assert len(report['retainedProducers'])>=100
# Validate full RGBA equality including thin details. Compare the same camera,
# settings and state on each frame, never lossy captures.
totals=[0,0]
for name in ('high','medium','low','portrait','shadow'):
 r=load(d/('pixels-'+name+'.json'))
 assert (r['original'],r['build'])==(origin,game),name
 for frame in r['frames']:
  assert frame['before']==frame['after'] and frame['changed']==frame['peak']==0
  assert frame['pixels']==frame['buffer'][0]*frame['buffer'][1]
  totals[0]+=1;totals[1]+=frame['pixels']
assert totals==[report['screens']['frames'],report['screens']['pixels']]
bench=load(d/'bench.json')
assert bench['builds']==[baseline,origin,game] and not bench['errors']
for name,q in bench['segments'].items():
 assert q['equalBuffers'] and q['equalState60'] and q['equalPositions53'],name
 assert all(len(v)==48 for v in q['frames'])
 assert all(a[3:8]==b[3:8]==c[3:8] and b[1:]==c[1:] for a,b,c in zip(*q['frames']))
assert bench['combined'][2]['medianMs']<bench['combined'][0]['medianMs']
moving=load(d/'high-motion.json')
assert moving['builds']==bench['builds'] and not moving['errors']
assert moving['segments'].keys()==bench['segments'].keys()
for name,q in moving['segments'].items():
 assert q['equalBuffers'] and q['equalState60'] and q['equalPositions53'],name
 assert all(len(v)==24 for v in q['frames'])
 assert all(a[3:8]==b[3:8]==c[3:8] and b[1:]==c[1:] for a,b,c in zip(*q['frames']))
 assert all(r[3:5]==[640,360] and r[11]==2 and r[9]=='play' for v in q['frames'] for r in v)
other=load(d/'reverse.json')
assert other['builds']==[game,baseline] and not other['errors']
assert other['runs'][0]['medianMs']<other['runs'][1]['medianMs']
live=load(d/'live-pairs.json')
assert live['builds']==[game,baseline] and not live['errors']
assert [s['page'] for s in live['samples']]==[0,1,1,0,1,0,0,1]
assert all(s['count']==96 for s in live['summary'])
high=load(d/'high-static.json')
assert high['builds']==[baseline,game] and not high['errors']
assert all(a[3:]==b[3:] for a,b in zip(*[q['frames'] for q in high['runs']]))
rt=load(d/'realtime.json')
assert [v['build'] for v in rt['runs']]==[baseline,game] and not rt['errors']
assert [v['hash'] for v in load(d/'isolate.json')['results']]==[origin,game]
assert all(not v['errors'] for v in load(d/'controls.json'))
subprocess.run(['node','tests/perf/stream.mjs'],check=True)
subprocess.run(['node','--input-type=module','-e',"import {gate} from './.agent/skydash-kit/gate.mjs';gate()"],check=True)
print('PASS',game,'RGBA',totals,'suites',len(checks),'passes',len(ledger))
