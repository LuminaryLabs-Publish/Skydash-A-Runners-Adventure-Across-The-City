"""Drive real DOM keys and the browser presentation clock. The game receives no state edits."""
import json,hashlib,sys,base64,statistics
from preview import *
from pathlib import Path
routes=json.load(open('proof/routes.json'))
game=Path('index.html')
digest=hashlib.sha256(game.read_bytes()).hexdigest()
assert digest==json.load(open('proof/candidate.json'))['game']
def act(p,a):
 p.evaluate("(a)=>{let b=document.querySelector('[data-action='+a+']');if(!b||b.disabled)throw Error('Unavailable '+a);b.click()}",a)
 if a in ("title","play") and p.locator(".confirm").count():act(p,"accept")
 if a in ("play","accept") and not p.locator("#arrive").is_hidden():act(p,"skip")
def controls(p):
 p.evaluate("""()=>{const can=document.createElement('canvas');can.width=view.width;can.height=view.height;
 const ctx=can.getContext('2d',{alpha:false,willReadFrequently:true})
 let last='',tick=0
 window.visit=([n,move,cap])=>{
   step((n-tick)*1000/60);tick=n
   if(move){
    const [t,now,taps]=move
    const key=(type,k)=>window.dispatchEvent(new KeyboardEvent(type,{bubbles:true,code:({w:'KeyW',s:'KeyS',d:'KeyD',a:'KeyA',j:'Space',e:'KeyE',c:'KeyC'})[k]}))
    for(const k of last)if(!now.includes(k))key('keyup',k)
    for(const k of now)if(!last.includes(k))key('keydown',k)
    last=now
    for(const k of taps){key('keydown',k);key('keyup',k)}
   }
   let jpg=''
   if(cap){ctx.drawImage(view,0,0,can.width,can.height);ctx.drawImage(ink,0,0,can.width,can.height);jpg=can.toDataURL('image/jpeg',.917).split(',')[1]}
   return [ink.dataset.safe,ink.dataset.line,ink.dataset.clock,jpg]
 }
}""")

def loop(p,k,full=False,sample=None,tag=None):
 route=routes[k];name=tag or str(k)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 folder=Path('media')/name
 folder.mkdir(exist_ok=True)
 compact='--compact' in sys.argv and not sample
 if not full:p.set_viewport_size({'width':800 if sample else 384 if compact else 640,'height':450 if sample else 216 if compact else 360});p.evaluate("window.dispatchEvent(new Event('resize'));step(0)")
 if k:
  act(p,'locker');act(p,'kit'+str(k))
  if sample:shot(p,'ability-'+str(k))
 act(p,'play')
 controls(p)
 if sample:p.set_viewport_size({'width':384,'height':216});p.evaluate("window.dispatchEvent(new Event('resize'))")
 cmds={c[0]:c for c in route['moves']}
 checkpoints={t:(x,n) for t,x,n,sc in route['checks']}
 keys=set(cmds)|set(checkpoints)|{0,18000}
 if full:keys.update(range(0,18000,5))
 if sample:keys.update(range(sample[0]*60,sample[1]*60,5))
 times=[];start=time.time();images=0;pc=0
 # Submit small command groups in verification mode. Every input and HUD checkpoint still
 # runs in the original order, with an independent browser frame for each command.
 pending={}
 order=sorted(keys)
 for index,tick in enumerate(order):
  capture=(full or sample and sample[0]*60<=tick<sample[1]*60) and tick<18000
  if sample and tick in (sample[0]*60, sample[1]*60,18000):
   p.set_viewport_size({'width':384 if tick==sample[1]*60 else 800,'height':216 if tick==sample[1]*60 else 450});p.evaluate("window.dispatchEvent(new Event('resize'))")
  t0=time.time()
  if not full and not sample:
   if tick not in pending:
    group=order[index:index+5]
    batch=p.evaluate("entries=>entries.map(visit)",[[at,cmds.get(at),False] for at in group])
    pending.update(zip(group,batch))
    if index%60==0:p.evaluate("()=>view.getContext('webgl2').readPixels(0,0,1,1,6408,5121,new Uint8Array(4))")
   rescued,crew,clock,jpg=pending.pop(tick)
  else:
   rescued,crew,clock,jpg=p.evaluate("args=>visit(args)",[tick,cmds.get(tick),bool(capture)])
  if full or sample:times.append(time.time()-t0)
  if jpg:
   data=base64.b64decode(jpg)
   (folder/('%04d.jpg'%(tick//5))).write_bytes(data)
   images+=1
  if tick in checkpoints:
   assert (int(rescued),int(crew))==checkpoints[tick],(k,tick,clock,rescued,crew,checkpoints[tick])
   pc+=1
  if tick%900==0:print(name,'at',tick//60,'seconds.',images,'images.',rescued,'rescued.',round(time.time()-start,1),'s elapsed',flush=True)
 for k2 in 'wasd':p.keyboard.up(k2)
 result=p.locator('body').inner_text()
 shot(p,'result-'+name)
 out=route['outcome']
 assert 'CITY SAFE' in result and str(out['score']) in result.replace(',','') and 'XP' not in result and not errors,(result,errors)
 saved=p.evaluate("JSON.parse(localStorage.getItem('skydash.v1'))")
 assert saved['kit']==k
 for r in saved.get('records',{}).values():
  r['samples']=len(r.pop('track',[]))
 rendered=p.evaluate('view.dataset.drawn.split(",")')
 report={'sha256':digest,'expected':out,'browserResult':result,'checkpoints':pc,'viewport':p.viewport_size,'touch':p.evaluate("navigator.maxTouchPoints>0"),'drawn':rendered,'saved':saved,'samples':images,'medianMs':round(statistics.median(times)*1000,2) if times else None,'browserErrors':errors}
 Path('proof/play-'+name+'.json').write_text(json.dumps(report,indent=2))
 print(name,'verified',len(rendered),'assets drawn',saved,flush=True)
 act(p,'title')
 return report
if __name__=='__main__':
 with sync_playwright() as pw:
  Path('media').mkdir(exist_ok=True)
  b=browser(pw);p=openpage(b,width=800,height=450,touch=sys.argv[1]=='verify')
  p.set_default_timeout(300000)
  p.evaluate('step(1340)')
  shot(p,'intro')
  if sys.argv[1]=='full':
   loop(p,0,full=True)
   p.reload();p.wait_for_function('document.body.dataset.ready',polling=40);p.evaluate('step(0)');act(p,'locker')
   assert p.locator('[data-action=kit1]').is_enabled()
   act(p,'play');p.evaluate('step(0)');shot(p,'restart')
   assert p.evaluate('ink.dataset.safe')=='0'
  elif sys.argv[1]=='verify':
   # Six real shifts, every route command and HUD checkpoint, no frame export.
   for i,tag in [(0,'seed'),(1,'1'),(1,'extra'),(2,'2'),(3,'3'),(4,'4')]:
    summary=loop(p,i,tag=tag)
   assert (set(json.load(open('proof/catalog.json')))|set(json.load(open('proof/expansion-catalog.json'))))<=set(summary['drawn'])
   assert set(summary['drawn'])-(set(json.load(open('proof/catalog.json')))|set(json.load(open('proof/expansion-catalog.json'))))=={'gear-0'}
   p.reload();p.wait_for_function('document.body.dataset.ready',polling=40);p.evaluate('step(0)');act(p,'locker')
   assert p.locator('button.wide:disabled').count()==0 and p.locator('.selected').get_attribute('data-action')=='kit4'
   act(p,'play');p.evaluate('step(0)')
   assert p.evaluate('ink.dataset.safe')=='0' and p.evaluate('ink.dataset.clock')=='05:00'
   print('Six shifts, full course roster, reload, all abilities and clean restart passed.')
  else:
   # Build an actual save through earlier shifts, then use it to select the other four kits.
   loop(p,0,tag='seed')
   loop(p,1,sample=(15,24))
   loop(p,1,tag='extra')
   loop(p,2,sample=(26,35))
   loop(p,3,sample=(24,33))
   loop(p,4,sample=(24,33))
  b.close()
