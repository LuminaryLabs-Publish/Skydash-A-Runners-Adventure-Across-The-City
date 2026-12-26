"""Verify the completed release evidence against a single standalone candidate."""
import json, hashlib, sys
from pathlib import Path
def read(p):
 return json.loads(Path(p).read_text())
def proof(p):
 return read('proof/'+p+'.json')
def digest(p):
 return hashlib.sha256(Path(p).read_bytes()).hexdigest()
candidate=proof('candidate')
game=digest('index.html')
assert game==candidate['game']==read('spine.json')['build']['game']
assert digest('src/engine-runtime.mjs')==candidate['engine']
assert digest('src/effect-atlas.json')==read('kit/effect-receipt.json')['atlas']
assert candidate['nexus']==read('kit/effect-receipt.json')['pin']=='a671e5427b605448f72f4fadd4411ea7d4c13abf'
assert digest('kit/express-receipt.json')==candidate['express']
assert digest('src/express.json')==read('kit/express-receipt.json')['sha256']
assert all(digest(k)==v for k,v in proof('rebuild')['verifiedByteMatches'].items())
assert proof('v21/calendar')['wins']==366
assert len(proof('v21/tests')['rows'])==10
assert len(proof('v21/browser')['checks'])>=19
assert len(proof('v21/fallback')['checks'])==6
assert proof('v21/escape-audio')['results']['0']['eventCount']>0
assert proof('perf')['game']==game
for run in proof('v21/browser')['runs'].values():
 assert run['checkpoints']==12 and run['safe']>=12 and run['trainRides']>=1
assert proof('v21/escape-audio')['candidate']==game
assert proof('v21/escape-audio')['sfxSource']==digest('src/sound.mjs')
for name in ['v21/browser','v21/fallback','v21/tests','v21/calendar','v21/performance','rules','browser','menus','ui','mobile/checks','mobile/touch-shift','mobile/currentAfter','materials','portable','surfaces','rebuild']:
 r=proof(name)
 assert r['build']==game and not r.get('errors') and not r.get('browserErrors'),name
assert proof('v2/gallery')['game']==proof('v2/contact')['game']==game
assert set(proof('v2/gallery')['drawn'])==set(proof('expansion-catalog'))
assert len(proof('v2/gallery')['rows'])==100 and len(set(proof('v2/gallery')['ids']))==200
assert len(proof('ui')['icons'])==30
assert all(r['coverage'][0]<r['coverage'][1]<r['coverage'][2] for r in proof('surfaces')['results'])
t=proof('mobile/touch-shift')
assert t['checks']==60 and t['touchRestart'] and t['saved']['wins']==1
runs=proof('runs')
assert len(runs)==5
names=set(proof('catalog'))|set(proof('expansion-catalog'))
xp=0
for n,(key,k) in enumerate([('seed',0),('1',1),('extra',1),('2',2),('3',3),('4',4)]):
 row=proof('play-'+key)
 expected=runs[k]
 assert row['sha256']==game and row['expected']==expected and row['checkpoints']==60
 assert not row['browserErrors'] and expected['mode']=='win' and expected['ticks']==18000
 xp+=expected['xp']
 assert xp==row['saved']['xp'] and row['saved']['wins']==n+1
 assert set(proof('expansion-catalog'))<=set(row['drawn'])
assert set(row['drawn'])==names and len(names)==280
print('Verified',game,'with six browser shifts,',xp,'earned XP and',len(names),'in-game GLBs plus 30 icons.')
if '--escape' in sys.argv:
 v=proof('v21/video')
 assert v['build']==game and v['seconds']==60 and v['sourceFrames']==720
 assert digest('Skydash-Sky-Escape.mp4')==v['digest']
 print('Verified 60s Sky Escape browser capture and stereo cues.')
if '--media' in sys.argv:
 short=proof('showcase')
 long=proof('uncut')
 assert short['build']==long['build']==game==proof('audio')['candidate']==proof('play-0')['sha256']
 assert proof('audio')['sfxSource']==digest('src/sound.mjs')
 assert short['sourceFrames']==720 and short['seconds']==60 and short['restart']
 assert proof('play-0')['samples']==3600 and proof('play-0')['checkpoints']==60
 assert long['digest']==digest('Skydash-Full-Run.mp4')
 assert proof('perf')['game']==game
 print('Verified recordings, sound source and frame timing report.')
if '--live' in sys.argv:
 live=proof('mobile/live')
 assert live['sha256']==game and live['status']==200 and not live['errors']
 print('Verified deployment evidence for',live['url'])
