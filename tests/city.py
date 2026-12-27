"""Replay the seeded 680 m keyboard pilot on the exact HTML, then exercise
the audio adapter, disposal, persistence and blocked-codec path in Chromium."""
from preview import *
import hashlib,json
dst=Path('proof/v31')
plan=json.loads((dst/'keyboard.json').read_text())
digest=hashlib.sha256(Path('index.html').read_bytes()).hexdigest()
assert plan['build']==digest
report={'build':digest,'checkpoints':[],'tracks':[],'errors':[]}
with sync_playwright() as pw:
 b=browser(pw)
 p=openpage(b,True,768,432)
 p.on('pageerror',lambda e:report['errors'].append(str(e)[:300]))
 def step(dt=0):p.evaluate('dt=>step(dt)',dt)
 def act(k):p.evaluate('k=>document.querySelector("[data-action="+k+"]").click()',k)
 def snap(name):p.screenshot(path=str(dst/(name+'.jpg')),type='jpeg',quality=92)
 step(1012)
 p.evaluate("""seed=>{
  const random=Math.random
  try{Math.random=()=>seed/4294967296;document.querySelector('[data-action=endless]').click()}
  finally{Math.random=random}
  if(!arrive.hidden)document.querySelector('[data-action=skip]').click()
  document.getAnimations().forEach(a=>a.finish());step(0)
 }""",plan['seed'])
 p.keyboard.down('w')
 moves=dict(plan['moves'])
 marks={at:[m,safe] for at,m,safe in plan['marks']}
 last=0
 for t in sorted(set(moves)|set(marks)):
  step(1000*(t-last)/60);last=t
  if t in marks:
   r=p.evaluate("[parseInt(ink.dataset.clock),+ink.dataset.safe,+ink.dataset.district,view.dataset.terrain]")
   assert r[:2]==marks[t],(t,r,marks[t])
   report['checkpoints'].append(r)
   if t in (1200,3000,last if t>4500 else -1):snap('at-'+str(r[0]))
   print('Endless',r,flush=True)
  if t in moves:p.keyboard.press('Space' if moves[t]=='jump' else 'c')
 p.keyboard.up('w')
 assert r[2]==2
 p.keyboard.press('p');step(1)
 assert p.evaluate("document.documentElement.dataset.track==='off'&&ink.hidden")
 act('title');act('accept');step(0)
 act('play');act('skip');step(1)
 score=json.loads(Path('soundtrack/score.json').read_text())
 for i in range(5):
  if i:step(60001)
  p.wait_for_function("v=>document.documentElement.dataset.track===v",arg=score[i*2]['title'],polling=120,timeout=35000)
  step(1)
  report['tracks'].append(p.evaluate('document.documentElement.dataset.track'))
 p.keyboard.press('p');act('settings');act('tab1');step(0)
 for field,num in [('music',23),('ambience',13),('volume',40)]:
  p.locator('[data-value='+field+']').evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",num)
 act('back');act('resume');step(4)
 p.reload();p.wait_for_function("document.body.dataset.ready==='true'",polling=50)
 settings=p.evaluate("JSON.parse(localStorage.getItem('skydash.v1'))")
 assert [settings[k] for k in ('music','ambience','volume')]==[23,13,40]
 p.evaluate("()=>{AudioContext.prototype.decodeAudioData=()=>Promise.reject(Error('unsupported'))}")
 step(1230);act('play');act('skip');step(12)
 assert p.evaluate("document.documentElement.dataset.track==='unavailable'&&ink.dataset.mode==='play'")
 p.keyboard.down('w');step(870);assert int(p.evaluate('ink.dataset.line'))>0
 assert not report['errors'],report
 report.update(mixerReload=True,blockedCodec=True,method='Playwright keyboard, seeded course draw and manual RAF clock. No live state overrides.')
 (dst/'browser-city.json').write_text(json.dumps(report,indent=2))
 print('PASS 680 m seed, five soundtrack pairs, volume save and codec failure',flush=True)
 b.close()
