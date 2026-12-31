"""Check the packaged pass history and evidence against the local game."""
from pathlib import Path as P
import hashlib,json,zipfile
d=P('proof/v60')
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p):return json.loads(p.read_bytes())
game=sha(P('index.html').read_bytes())
assert read(d/'delivery.json')['standalone']==game
assert read(d/'web.json')['standalone']==game
for path in ['atlas','migration','loading','import53','validation']:
 assert read(d/(path+'.json'))['build']==game,path
entries=read(d/'passes.json')
assert [p['id'] for p in entries]==[f'M{m:02d}.{i}' for m in range(20) for i in range(1,6)]
states={}
with zipfile.ZipFile(d/'changes.zip') as z:
 assert z.testzip() is None
 for p in entries:
  assert p['changes']
  for path,change in p['changes'].items():
   if path in states:assert states[path]==change['before'],path
   assert change['before']!=change['after']
   assert sha(z.read(p['id']+'/'+path))==change['after'],path
   states[path]=change['after']
for path,h in states.items():
 assert sha(P(path).read_bytes())==h,path
assert not read(d/'atlas.json')['summary']['failed']
checks=(d/'checks.log').read_text().splitlines()
assert len(checks)==19 and all(line.startswith('PASS ') for line in checks)
print('Verified',len(entries),'passes',len(states),'tracked paths',len(checks),'suites',game)
