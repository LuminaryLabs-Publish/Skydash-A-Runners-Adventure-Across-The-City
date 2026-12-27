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
assert proof('v31/parkour')['pairs']==proof('v31/parkour')['highLines']==250
assert len(proof('v31/browser-city')['tracks'])==5
assert len(proof('city3-catalog'))==160
gallery=proof('v31/city-gallery')
assert gallery['build']==game and len(gallery['rows'])==50
assert set(gallery['drawn'])==set(proof('city3-catalog'))
assert all(digest('proof/v31/'+k)==v for k,v in gallery['images'].items())
assert sum(row['falls'] for row in gallery['rows'])==20
assert proof('audio')['candidate']==game and proof('audio')['sfxSource']==digest('src/sound.mjs')
assert candidate['terrain']==digest('kit/terrain-receipt.json')
assert candidate['city']==digest('kit/city-receipt.json')
assert candidate['glbs']==770 and candidate['playable']==digest('kit/playable-receipt.json')
assert read('kit/terrain-receipt.json')['cityProbes']==3800
assert proof('rebuild')['recoveredGLBs']==770
assert proof('portable')['reopened']==770 and proof('portable')['mappedParts']==971
assert proof('v31/city-run')['sha256']==game
clarity=proof('v31/clarity')
assert clarity['baseline']['build']==read('spine.json')['v31']['baselineHtml']
assert clarity['candidate']['build']==game and clarity['candidate']['counts']==clarity['baseline']['counts']
assert clarity['baseline']['changed'][0]>0 and clarity['candidate']['changed'][0]==0 and clarity['candidate']['changed'][1]>0
play=proof('v31/playable')
assert play['build']==game and play['models']==300 and play['peak']==3
assert play['decks']==31200 and play['rides']==3600 and play['seams']==1800 and len(play['kinds'])==8
art=proof('v31/playable-gallery')
assert art['build']==game and set(art['drawn'])==set(proof('playable-catalog'))
assert len(art['rows'])==90 and len(art['images'])==9
assert all(digest('proof/v31/'+k)==v for k,v in art['images'].items())
rides=proof('v31/rides')
assert rides['build']==game and len(rides['shots'])==10 and not rides['errors']
assert [r['surface'] for r in rides['shots']]==['car','car','air','roof','heli','heli','air','roof','tower','tower']
touch=proof('v31/touch-city')
assert touch['build']==game and not touch['errors']
assert [r['surface'] for r in touch['runs']]==['car','roof','heli','roof']

assert candidate['music']==[digest(f'soundtrack/{i}.mp3') for i in range(10)]
assert len(set(candidate['music']))==10
wedge=proof('v31/wedge')
assert wedge['build']==game and len(wedge['checks'])==40 and not wedge['errors']
soak=proof('v31/soak')
assert soak['build']==game and len(set(r['seed'] for r in soak['samples']))==64
assert all(r['peak']<=3 and r['distance']>=4760 and not r['failure'] for r in soak['samples'])
citypair=proof('v31/city/paired')
assert citypair['before']==read('spine.json')['v31']['baselineHtml'] and citypair['after']==game
for name in ('portrait','landscape'):
 for row in ('before','after'):
  assert len(citypair['runs'][name][row]['rawMs'])==32
 for tag in ('a','b'):
  assert Path(f'proof/v31/city/{tag}-{name}-wall.png').stat().st_size>10000
paired=proof('v31/paired')
assert paired['before']==read('spine.json')['v31']['baselineHtml']==proof('v31/logic')['baseline']
assert paired['after']==game==proof('v31/logic')['game']
for name in ('portrait','landscape'):
 for row in ('before','after'):
  assert len(paired['runs'][name][row]['rawMs'])==32
for image in ('title','portrait','portrait-wall','landscape','landscape-wall'):
 for tag in ('a','b'):assert Path(f'proof/v31/{tag}-{image}.png').stat().st_size>10000
assert proof('v31/realtime')['result']=='win'
assert proof('v31/realtime')['build']==game
assert len(proof('v21/tests')['rows'])==10
assert len(proof('v21/browser')['checks'])>=19
assert len(proof('v21/fallback')['checks'])==6
assert proof('v21/escape-audio')['results']['0']['eventCount']>0
assert proof('perf')['game']==game
for run in proof('v21/browser')['runs'].values():
 assert run['checkpoints']==12 and run['safe']>=12 and run['trainRides']>=1
assert proof('v21/escape-audio')['candidate']==game
assert proof('v21/escape-audio')['sfxSource']==digest('src/sound.mjs')
for name in ['v21/browser','v21/fallback','v21/tests','v21/calendar','v31/parkour','v31/browser-city','rules','browser','menus','ui','mobile/checks','mobile/touch-shift','mobile/final31','materials','portable','surfaces','rebuild']:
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
assert set(row['drawn'])==names|{'gear-0'} and len(names)==280
print('Verified',game,'with six browser shifts,',xp,'earned XP, 280 timed assets, 30 icons, 160 city models and 300 playable-city models.')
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
