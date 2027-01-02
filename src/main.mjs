import {routeLabel,sectionAt,metres} from './circuit.mjs'
import {rescueCue} from './rescue-cue.mjs'
import {journal,readStamps,trackStamps,tally} from './trials.mjs'
import {vault,hydrateRun} from './city-save.mjs'
import {downtownBlock} from './bezier.mjs'
import {fresh,courseRoof} from './rules.mjs'
import {nameOf,boroughs,stops,projects,hubs,jobAt,navigate,selectExit,drink} from './city-state.mjs'
import {cityProgress,exitLabel,bonusAvailable,citySummary,cityMoment,firstDelivery,wardScore,wardCount} from './city-progress.mjs'
import {planner,startingWards,defaultJobs,cityPause,transit,cityResult} from './city-screen.mjs'
import {cityMix} from './music.mjs'
import {makeSignalUI} from './signal-ui.mjs'
import {profiler,shiftDriver} from './profile.mjs'
import {looks,dateKey,daily,personal,mission,segment} from './express.mjs'
import {makeFloating,home} from './floating.mjs'
import {makeRun} from './sim.mjs'
import {recover,settle,neutral,skills,pause,zone,districts} from './rules.mjs'
import {sfx} from './sound.mjs'
import {makeScene} from './scene.mjs'
import {makeOptions,resetOptions,keymap,keyName} from './options.mjs'
const $=id=>document.getElementById(id),view=$('view'),layer=$('overlay'),ink=$('ink'),ctx=ink.getContext('2d')
const badge=$('arrive'),key='skydash.v1'
let deck=null,app=null,run=null,last=0,menu='boot',mixer=null,audio=null,fx=null,pointer=null,stash=true,anim=0,save=recover('{}'),tab=0,listen='',intro=-1,impact=false,confirm='',fatalState=false
const profileMode=new URLSearchParams(location.search).get('profile'),automated=profileMode==='shift'
let telemetry=null,stamps=readStamps(),startStamps=stamps
let raw=null
try{raw=localStorage.getItem(key)||localStorage.getItem('relay.v2');if(raw)save=recover(raw)}catch{stash=false}
if(!raw&&matchMedia('(prefers-reduced-motion: reduce)').matches)save.reduced=true
if(automated)save=recover('{}')
let endlessKit=save.kit
let storage
try{storage=localStorage}catch{}
const world=vault(storage)
const params={node:world.memory.seen.at(-1)??0,ability:endlessKit,goal:0,plan:0,overwrite:false}
params.plan=defaultJobs[params.node%10]
function archive(s,keep=true){
 if(!s?.town)return
 if(!world.commit(s,keep)){s.ttl=130;s.notice=world.conflict?'Newer save in another tab':'Session only · storage full'}
}
function launchCity(resume=false){
 wake();clear()
 const rc=resume?hydrateRun(world.run):null
 run=makeRun(rc?.kit??params.ability,'city',undefined,undefined,{...params,circuit:save.circuit,memory:world.memory,resume:rc})
 if(!rc)personal(run.s,save)
 startStamps=stamps;impact=false
 skillButton.dataset.kit=run.s.kit;params.overwrite=false
 archive(run.s)
 if(!rc&&!save.reduced&&save.arrival){show('arrival');intro=performance.now();badge.querySelector('b').textContent='Ready';app.render(run.s,0,[],0)}
 else{enter();app.render(run.s,run.s.time)}
}
function selectCity(a){
 if(a==='city'){if(!bonusAvailable(world.memory,params.goal))params.goal=0;run=null;params.ability=endlessKit;params.overwrite=false;show('planner');return true}
 if(menu!=='planner')return false
 if(a==='continueCity'&&world.run){launchCity(true);return true}
 if(a==='launchCity'){
  if(world.run&&!params.overwrite){params.overwrite=true;show('planner','launchCity');return true}
  launchCity();return true
 }
 if(/^place[0-9]$/.test(a)){
  const j=Number(a.slice(5))
  params.node=j<5?j:world.memory.seen.find(k=>k%10===j)??params.node
  params.plan=defaultJobs[j]
 }else if(a==='nextWard'){
  const list=startingWards(world.memory,params.node)
  params.node=list[(list.indexOf(params.node)+1)%list.length]??params.node
 }else if(a==='project')params.plan=(params.plan+1)%5
 else if(a==='task'){do{params.goal=(params.goal+1)%4}while(!bonusAvailable(world.memory,params.goal))}
 else return false
 params.overwrite=false;show('planner',a);return true
}
const signal=makeSignalUI(layer,$('cut'))
function store(){if(automated)return;try{localStorage.setItem(key,JSON.stringify(save))}catch{stash=false}}
function wake(){if(save.sound)try{audio??=new AudioContext();mixer??=cityMix(audio);audio.resume().catch(()=>{})}catch{}}
function cue(k,pan=0){if(audio&&save.sound&&save.volume)sfx(audio,{k,pan,stage:0},audio.currentTime,save.volume/100,save.spatial)}
function apply(){
 const b=document.body
 b.classList.toggle('reduce',save.reduced);b.classList.toggle('contrast',save.contrast)
 b.dataset.touch=save.buttons;b.classList.toggle('swap',save.swap)
 app.prefs(save.shadows,save.reduced,save);fx=null
}
const fmt=t=>[Math.floor(Math.ceil(t/60)/60),Math.ceil(t/60)%60].map(a=>String(a).padStart(2,'0')).join(':')
function button(action,label,cls=''){return '<button class="'+cls+'" data-action="'+action+'">'+label+'</button>'}
const held=new Map()
let swipe=null
function clear(){held.clear();if(run){delete run.input.swap;delete run.input.unlockedXP}swipe=null;if(run)Object.assign(run.input,neutral());pointer=null;$('pad').firstChild.style.transform=''}
function stat(v,t){return '<div><strong>'+v.toLocaleString('en-US')+'</strong>'+t+'</div>'}
function show(page,focus=''){
 const same=page===menu,prev=same?layer.querySelector('section')?.scrollTop||0:0
 if(!same&&menu!=='boot')signal.leave(save.reduced)
 if(page==='play'){
  $('pause').setAttribute('aria-label',run.s.town?'Water break':'Pause')
  $('pause').title=run.s.town?'Water break · B':'Pause · P'
 }
 if(!same){$('loadout').hidden=true;rack=''}
 menu=page
 if(page!=='play')mixer?.stop()
 const s=run?.s,ready=skills[s?.kit??save.kit],bind=keymap(save)
 let body='',mark='',actions='',foot=''
 layer.className='layer'+(page==='title'?' home':' modal')+(same?' same':'')
 layer.hidden=['play','arrival'].includes(page)
 $('hud').hidden=page!=='play';ink.hidden=page!=='play'
 badge.hidden=page!=='arrival'
 if(page==='arrival')badge.querySelector('.district').textContent=s?.town?nameOf(s.town.node):districts[0]
 if(layer.hidden){listen='';deck?.sync(page);return}
 clear()
 if(page==='title'){
  layer.innerHTML=home(save,stash,world.memory)
  deck.sync(page)
  if(focus)layer.querySelector('[data-action="'+focus+'"]')?.focus({preventScroll:true})
  return
 }else if(page==='planner'){
  body=planner(world,{...params,circuit:save.circuit})
 }else if(s?.town&&page==='pause'){
  mark='Water break　/　'+s.meters.toLocaleString()+' m'
  body=cityPause(s,world)
  actions=button('resume','Keep running','go')+button('shelve','Save & exit')+button('settings','Settings')+button('play','Restart')
 }else if(s?.town&&page==='loss'){
  mark='Living city　/　'+nameOf(s.town.node)
  body=cityResult(s)
  actions=button('play','Run again','go')+button('city','Choose ward')+button('title','Title')
 }else if(page==='dispatch'){
  const day=dateKey(),job=daily(day),look=looks[save.look]
  const best=k=>{
   const r=save.records[k]
   return r&&(k!=='daily'||r.day===day)?r.medal+' · '+r.score.toLocaleString('en-US'):'Unranked'
  }
  mark='Rush routes　 /　 60 seconds'
  body='<h2>Sky <span>Escape</span></h2><p>Outrun the falling tower. Deliver 12 runners at green arches and pass the lift on roof 12 before time runs out.</p>'
  body+='<div class="routes">'+button('escape','Sky Escape<small>Ride a train wall　·　'+best('escape')+'</small>','route')+
    button('daily','Daily run<small>'+job.mission[1]+' × '+job.mission[2]+'　·　'+best('daily')+'</small>','route')+'</div>'
  body+='<div class="stamp">Daily course　/　'+day+' UTC　 ·　 '+ready[0]+'</div>'
  body+='<div class="wardrobe">'+button('prevLook','‹')+'<strong style="--swatch:#'+look[1]+'">'+look[0]+'</strong>'+button('nextLook','›')+'</div>'
  body+='<div class="small">Jump toward the opposite wall to transfer. Tap Slide in the air to spin, then again just before landing for a boost.</div>'
  actions=button('title','Back')+button('echo','Ghost '+(save.echo?'on':'off'))+button('locker','Abilities')
 }else if(page==='records'){
  mark='Runner profile   /   Supporter Edition'
  body='<h2>City <span>records</span></h2><p>Endless best　<em>'+save.bestMeters.toLocaleString('en-US')+' m</em></p><div class="stats">'+stat(save.best,'BEST SCORE')+stat(save.runs,'SHIFTS')+stat(skills.filter(a=>a[1]<=save.xp).length,'SKILLS')+'</div><div class="stats">'+stat(save.wins,'WINS')+stat(save.evacuated,'RESCUED')+stat(save.record,'BEST LINE')+'</div><p>Five-minute shift　·　'+(save.records.shift?.medal||'Unranked')+'<br>Sky Escape　·　'+(save.records.escape?.medal||'Unranked')+'<br>Daily　·　'+(save.records.daily?.day===dateKey()?save.records.daily.medal:'Unranked')+'</p>'
  body+='<div class="cityLine"><b>Living City</b> · '+citySummary(cityProgress(world.memory))+'</div>'+journal(stamps)
  actions=button('title','Back')+button('locker','Abilities')+button('play','5 min shift','go')
 }else if(page==='locker'){
  mark='Timed abilities'
  body='<h2>Choose <span>one</span></h2>'+skills.map(([name,cost,cd,tip,c],i)=>'<button style="--c:'+c+'" class="wide '+(save.kit===i?'selected':'')+'" data-action="kit'+i+'" '+(save.xp<cost?'disabled':'')+'>'+name+'<span class="cost">'+(save.xp<cost? 'Locked':save.kit===i?'Equipped':'Equip')+'</span></button>').join('')+'<div class="small"><em>'+ready[0]+'　 /　 '+keyName(bind.act)+'　 /　 '+(save.kit===1?'On landing':ready[2]+'s')+'</em><br>'+ready[3]+'<br>Finish timed runs to unlock powers. Try any power in Endless.</div>'
  actions=button('play','5 min shift','go')+button('title','Back')
 }else if(page==='guide'){
  mark='How to play'
  body='<h2>Lead the <span>line</span></h2><div class="guide">'+[
   '<b>Open a shelter in all '+wardCount+' wards.</b> Collect gold + runners and lead the line through a green arch. The first person inside opens that ward. A fall ends your run. Residents and repairs stay. You can keep running after all wards have shelter.',
   '<b>'+[bind.up,bind.left,bind.down,bind.right].map(keyName).join(' / ')+' or arrows</b> steer. On touch, use the stick and buttons or swipe up to jump and down to slide. Jump over your own line to avoid a crash.',
   '<b>'+keyName(bind.jump)+'</b> jumps gaps and red rails. Jump beside teal walls to wall run and again to kick off. Sprint at blue crates to vault. <b>'+keyName(bind.slide)+'</b> slides under violet bars. In the air, press it to spin, steer to vary the trick and press again just before landing for a boost.',
   '<b>'+keyName(bind.act)+'</b> uses a power. Tap the power, press Q or use 1–5 to switch. Glowing hands and shoes mean ready. Timed modes need XP. Remapped keys take priority.',
   '<b>P pauses.</b> In Living City, B also takes a water break. Recharge a power after a delivery, transfer at an occupied arch or choose your next turn. Steer at each 680 m fork or walk back through the start to return.',
   '<b>Follow cyan arrows.</b> Gold fire escapes, car roofs and the H deck beside a helicopter can save your run. Avoid blades, orange machinery and cracked panels. Take side bridges for alternate routes.',
   '<b>10 km circuit.</b> Living City and Endless change every 500 m. Each lap gets harder. Turn off Circuit under Settings › Access for classic routes. Endless gives you one life and saves your best distance. Records tracks 12 trials.'
  ].map(text=>'<p>'+text+'</p>').join('')+'</div>'
  actions=button('city','Living City','go')+button('endless','Endless')+button('play','5 min shift')+button('title','Back')
 }else if(page==='pause'){
  mark='Paused　 /　 '+(s.circuit?routeLabel(s):districts[s.endless?s.section%5:zone(s)])
  body='<h2>'+(s.endless?s.meters+' <span>meters</span>':fmt(s.limit-s.active)+' <span>left</span>')+'</h2><p>Pause time left　<em id="lease"></em><br>Play resumes automatically at zero.</p><p>'+s.safe+' rescued　·　'+s.chain.length+' in line</p><p><em>'+ready[0]+'</em>　'+ready[3]+'</p>'
  actions=button('resume','Resume','go')+button('settings','Settings')+button('play','Restart')+button('title','Main menu')
 }else if(page==='confirm'){
  mark=s?.town?'Living city　/　Paused':'Paused　 /　 <span id="lease"></span>'
  body='<h2>'+(confirm==='title'?'Leave':'Restart')+' <span>run?</span></h2><p>'+(s.endless?'This distance will be discarded.':'This shift’s progress will be discarded.')+' Your earlier records stay safe.</p>'
  actions=button('cancel','Keep playing','go')+button('accept',confirm==='title'?'Leave run':'Restart')
 }else if(page==='settings'||page==='pausedSettings'){
  mark=page==='settings'?'Preferences':s?.town?'Living City · Paused':'Paused　<span id="lease"></span> until play resumes'
  body=makeOptions(save,tab,listen)
  actions=button('back','Done','go')+button('reset','Restore defaults')
 }else if(s.endless){
  mark='Endless　 /　 '+skills[s.kit][0]
  body='<h2>Signal <span>lost</span></h2><p>'+s.fail+'　 /　 District '+(s.section+1)+'</p><div class="stats">'+stat(s.meters,'METERS')+stat(s.safe,'RESCUED')+stat(save.bestMeters,'BEST M')+'</div><p>'+(s.personalBest?'<em>New best distance</em> · ':'')+'Only your best distance carries over.</p>'
  actions=button('play','Restart','go')+button('title','Main menu')
 }else{
  mark=(s.express?s.course==='daily'?'Daily run':'Sky Escape':'Shift complete')+'　 /　 '+skills[s.kit][0]
  body='<h2>'+(page==='win'?'City <span>safe</span>':s.express&&!s.lift?'Lift <span>missed</span>':'Rescue <span>shortfall</span>')+'</h2><p>'+s.safe+' of '+s.target+' rescued　·　'+s.crashes+' crash'+(s.crashes===1?'':'es')+'</p><div class="stats">'+stat(s.score,'POINTS')+stat(s.best,'BEST LINE')+stat(s.peak,'COMBO')+'</div>'
  const [statKey,label,quota]=mission(s)
  body+='<div class="award">'+(s.grade?s.grade+' medal　'+(s.personalBest?'Personal best':''):'')+'</div><div class="small">'+label+'　'+s.stats[statKey]+' / '+quota+(s.firstContract?'　+100 XP included':'')+(s.express?'　·　 Lift '+(s.lift?'reached':'missed'):'')+'</div>'
  const gained=skills.filter(([n,c])=>c>save.xp-s.xp&&c<=save.xp),next=skills.find(([n,c])=>c>save.xp)
  body+='<div class="small">'+(gained.length?'Unlocked '+gained.map(x=>x[0]).join(' • '):next?'Next unlock • '+next[0]:'Every ability unlocked')+'</div>'
  actions=button('play','Restart','go')+(s.express?button('dispatch','Routes'):button('locker','Abilities'))+button('title','Main menu')
 }
 if((page==='loss'||page==='win')&&stamps!==startStamps)body+='<div class="small trialNote">Rooftop trials &nbsp; +'+(tally(stamps)-tally(startStamps))+' &nbsp; / &nbsp; '+tally(stamps)+' of 12 &nbsp; · &nbsp; Open Records</div>'
 layer.innerHTML='<section class="'+page+'" aria-label="'+page+'"><div class="flag">'+mark+'</div>'+body+'<div class="actions">'+actions+'</div>'+foot+'</section>'
 deck.sync(page)
 lease()
 if(focus)layer.querySelector('[data-action="'+focus+'"]')?.focus({preventScroll:true})
 layer.firstChild.scrollTop=prev
}
function lease(){
 if(!$('lease'))return
 const n=run.s.lease
 $('lease').textContent=(n<=600?'Resuming　':'')+fmt(n)
 $('lease').style.color=n<=600?'#ff9567':'#caff45'
}
function enter(){
 intro=-1;last=performance.now()
 show('play');hud(run.s)
}
function begin(course='shift',day){
 startStamps=stamps
 wake();clear()
 if(automated){course='shift';save.kit=0;save.look=0;save.echo=false}
 run=makeRun(course==='endless'?endlessKit:save.kit,course,day,automated?shiftDriver():undefined,{circuit:save.circuit});personal(run.s,save);impact=false
 skillButton.dataset.kit=run.s.kit
 if(!save.reduced&&save.arrival){show('arrival');intro=performance.now();badge.querySelector('b').textContent='Ready';app.render(run.s,0,[],0)}
 else enter()
}
let rack=''
function loadout(s){
 const tray=$('loadout'),trigger=$('powers'),kit=skills[s.kit]
 const cd=s.doubleSpent?'LAND':s.cd?Math.ceil(s.cd/60)+' s':'READY'
 const offer=s.town?.offer,show=offer&&offer.until>s.tick&&offer.kit!==s.kit
 const id=s.kit+'|'+cd+'|'+Number(s.endless)+'|'+save.xp+'|'+(show?offer.kit:'')+'|'+tray.hidden+'|'+(view.clientWidth<=580)
 if(rack===id)return
 rack=id;skillButton.dataset.kit=s.kit
 trigger.style.setProperty('--power',kit[4])
 trigger.setAttribute('aria-label',kit[0]+' '+cd+' • Switch powers');trigger.title=kit[3]+' (Q)'
 trigger.setAttribute('aria-expanded',String(!tray.hidden))
 trigger.innerHTML=(view.clientWidth<=580?['Dash','Jump','Slow','Hook','Pulse'][s.kit]:kit[0]+'  ▾')+'<small>'+(show?'NEW':cd)+'</small>'
 if(tray.hidden)return
 const list=[s.kit,s.endless,save.xp,show?offer.kit:''].join('/')
 if(tray.dataset.list===list)return
 tray.dataset.list=list
 tray.innerHTML=skills.map(([name,xp,seconds,tip,color],i)=>{
  const lock=!s.endless&&xp>save.xp
  return '<button data-action="equip'+i+'" style="--power:'+color+'" aria-pressed="'+(s.kit===i)+'" '+(lock?'disabled':'')+' title="'+tip+'">'+(i+1)+'  '+name+'<small>'+(lock?xp+' XP':show&&offer.kit===i?'SHELTER PICK':i===1?'LAND TO RECHARGE':seconds+' SEC')+'</small></button>'
 }).join('')
}
function act(a){
 if(menu==='play'&&(a==='powers'||/^equip[0-4]$/.test(a))){
  if(a==='powers')$('loadout').hidden=!$('loadout').hidden
  else{
   run.input.swap=+a.at(-1);run.input.unlockedXP=save.xp
   $('loadout').hidden=true
   $('powers').focus({preventScroll:true})
  }
  rack='';loadout(run.s);return
 }
 if(!app||fatalState)return
 if(menu==='arrival'){if(a==='skip'){enter();app.render(run.s,0)}return}
 if(selectCity(a))return
 if(a==='drink'&&menu==='pause'&&run?.s.town){
  if(drink(run.s)){archive(run.s);cue('recover');show('pause','resume')}
  return
 }
 if(/^turn[0-3]$/.test(a)&&menu==='pause'&&run?.s.town){
  if(selectExit(run.s,+a.at(-1))){archive(run.s);show('pause',a)}
  return
 }
 if(a==='shelve'&&menu==='pause'&&run?.s.town){
  params.node=run.s.town.node;if(!bonusAvailable(world.memory,params.goal))params.goal=0;archive(run.s);run=null;show('planner');return
 }
 if(/^travel[0-9]+$/.test(a)&&menu==='pause'&&run?.s.town){
  const s=run.s
  if(transit(s).includes('data-action="'+a+'"')&&navigate(s,+a.slice(6),()=>fresh(s.kit,'city',s.day))){
   clear();archive(s);enter();app.render(s,s.time)
  }
  return
 }
 if(a==='play'||a==='title'){
  if(menu==='pause'&&run.s.active>0){confirm=a;show('confirm');return}
 }
 if(a==='accept'&&menu==='confirm'){a=confirm;confirm=''}
 if(a==='cancel'&&menu==='confirm'){confirm='';a='resume'}
 if(a==='endless'){begin('endless');return}
 if(a==='play'){
  if(run?.s.town){params.node=run.s.town.first;params.ability=run.s.kit;params.goal=run.s.town.goal;params.plan=run.s.town.plan;launchCity();return}
  begin(run?.s.course,run?.s.day);return
 }
 if(a==='dispatch'){run=null;show('dispatch');return}
 if(menu==='dispatch'){
  if(a==='escape'||a==='daily'){begin(a);return}
  if(['prevLook','nextLook','echo'].includes(a)){
   if(a==='echo')save.echo=!save.echo
   else save.look=(save.look+looks.length+(a==='nextLook'?1:-1))%looks.length
   store();show('dispatch',a);return
  }
 }
 if(a==='pause'||a==='resume'){
  if(!run||run.s.ended)return
  if(!run.s.lease){run.s.notice='Pause used up';run.s.ttl=66;return}
  pause(run.s);if(run.s.town){archive(run.s);last=performance.now()}show(run.s.mode);return
 }
 if(a==='locker'||a==='title'||a==='records'||a==='guide'){run=null;show(a);return}
 if(a.startsWith('kit')&&menu==='locker'){
  const n=+a.slice(3);if(skills[n]&&save.xp>=skills[n][1]){save.kit=n;endlessKit=n;store();show('locker',a)}return
 }
 if(a==='settings'){tab=0;listen='';show(run?'pausedSettings':'settings');return}
 if(a==='back'){listen='';show(run?'pause':'title');return}
 if(!['settings','pausedSettings'].includes(menu))return
 listen=''
 if(/^tab[0-3]$/.test(a))tab=+a[3]
 else if(a.startsWith('bind-'))listen=a.slice(5)
 else if(a==='fullscreen'){
  const change=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
  change.catch(()=>{if(menu.endsWith('ettings'))layer.querySelector('.options p').textContent='Fullscreen is unavailable in this window.'});return
 }
 else if(a==='testSound'){wake();cue('bank',.8);$('audioState').textContent=save.sound&&save.volume?'Rescue sound played.':'Turn on sound and raise the volume to preview.';return}
 else if(a==='reset')resetOptions(save)
 else if(a==='keyReset')save.bindings={}
 else if(a==='detail'){save.detail=(save.detail+1)%4;save.shadows=save.detail===3}
 else if(a==='buttons')save.buttons=(save.buttons+1)%3
 else if(['sound','spatial','shadows','reduced','swap','contrast','particles','arrival','circuit','menuFx'].includes(a))save[a]=!save[a]
 else return
 if(!a.startsWith('tab')&&!a.startsWith('bind-')){store();apply();if(a==='sound')wake()}
 show(menu,a)
}
document.addEventListener('fullscreenchange',()=>{if(menu.endsWith('ettings'))show(menu,'fullscreen')})
document.addEventListener('input',e=>{
 const k=e.target.dataset.value
 if(k&&['volume','music','ambience','scale','distance','hud'].includes(k)){
  save[k]=+e.target.value;e.target.nextElementSibling.value=save[k]+'%'
  if(!['volume','music','ambience'].includes(k))apply()
  store()
 }
})
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]');if(!b)return
 const a=b.dataset.action
 if(save.sound&&save.menuFx&&a!=='testSound'&&a!=='sound'){wake();cue('select')}
 act(a)
})
function which(code){
 const fixed={ArrowUp:'up',ArrowLeft:'left',ArrowDown:'down',ArrowRight:'right',ShiftRight:'slide'}
 if(fixed[code])return fixed[code]
 const map=keymap(save)
 return Object.keys(map).find(k=>map[k]===code)??(code==='ShiftLeft'?'slide':null)
}
addEventListener('keydown',e=>{
 if(e.repeat)return
 if(listen&&menu.endsWith('ettings')){
  e.preventDefault()
  if(e.code==='Escape'){listen='';show(menu);return}
  if(!/^(Key[A-OQ-Z]|Digit[0-9]|Space|ShiftLeft)$/.test(e.code)){
   $('listen').textContent='Reserved key. Try a letter, digit, Space or left Shift.';return
  }
  let bindings=keymap(save)
  const old=Object.keys(bindings).find(k=>bindings[k]===e.code)
  if(old)bindings[old]=bindings[listen]
  bindings[listen]=e.code;save.bindings=bindings;store()
  const changed=listen;listen='';show(menu,'bind-'+changed);return
 }
 if(menu==='arrival'){
  if(e.code==='Escape'||e.code==='KeyP'){enter();act('pause');e.preventDefault();return}
  if(['Enter','Space'].includes(e.code)){e.preventDefault();enter();return}
 }
 if(e.code==='Escape'||e.code==='KeyP'){
  if(menu==='play'&&e.code==='Escape'&&!$('loadout').hidden)act('powers')
  else if(menu==='play')act('pause')
  else if(menu==='pause')act('resume')
  else if(menu==='confirm')show('pause')
  else if(['settings','pausedSettings','guide','locker','records','dispatch','planner'].includes(menu))act('back')
  return
 }
 if(e.code==='Enter'&&['title','win','loss'].includes(menu)&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();act(menu==='title'?'city':'play');return}
 const k=which(e.code)
 if(menu==='arrival'&&k&&['up','down','left','right'].includes(k)){run.input[k]=1;e.preventDefault();return}
 if(menu!=='play')return
 if(e.code==='Enter'&&document.activeElement?.closest('.runTools'))return
 if(!k&&e.code==='KeyB'&&run.s.town){e.preventDefault();act('pause');return}
 if(!k&&(e.code==='KeyQ'||/^Digit[1-5]$/.test(e.code))){
  e.preventDefault();act(e.code==='KeyQ'?'powers':'equip'+(Number(e.code.at(-1))-1));return
 }
 if(k){e.preventDefault();if(['up','left','down','right'].includes(k))held.set(e.code,k);run.input[k]=1}
})
addEventListener('keyup',e=>{const k=which(e.code);held.delete(e.code);if(run&&k&&!['jump','slide','act'].includes(k)&&![...held.values()].includes(k))run.input[k]=0})
let insetTop=0
const pad=$('pad')
let padBounds=null
function viewportChanged(){
 insetTop=parseFloat(getComputedStyle($('hud')).paddingTop)||0
 if(pointer!==null||swipe)clear()
 padBounds=null
}
addEventListener('resize',viewportChanged)
window.visualViewport?.addEventListener('resize',viewportChanged)
viewportChanged()
function drag(e){
 if(pointer!==e.pointerId||menu!=='play')return
 const r=padBounds??pad.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5,m=Math.max(Math.hypot(x,y),.3)
 pad.firstChild.style.transform='translate('+x/m*75+'%,'+y/m*75+'%)'
 Object.assign(run.input,{left:+(x/m<-.425),right:+(x/m>.425),up:+(y/m<-.425),down:+(y/m>.425)})
}
pad.onpointerdown=e=>{
 if(menu!=='play'||pointer!==null)return
 e.preventDefault();pointer=e.pointerId;padBounds=pad.getBoundingClientRect()
 pad.setPointerCapture(pointer);drag(e)
}
pad.onpointermove=drag
function release(e){
 if(e.pointerId!==pointer)return
 pointer=null;padBounds=null;pad.firstChild.style.transform=''
 if(run)for(const k of ['left','right','up','down'])run.input[k]=+([...held.values()].includes(k))
}
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=release
document.querySelectorAll('[data-control]').forEach(b=>b.onpointerdown=e=>{e.preventDefault();if(menu==='play')run.input[b.dataset.control]=true})
// Only a drag started on the course can trigger a swipe. The other thumb can steer.
view.onpointerdown=e=>{
 if(menu!=='play'||e.pointerType!=='touch'||swipe)return
 swipe={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp}
 view.setPointerCapture(e.pointerId)
}
function gesture(e){
 if(e.pointerId!==swipe?.id)return
 const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y
 if(menu!=='play'||e.timeStamp-swipe.t>480){swipe=null;return}
 if(Math.abs(dy)>=34&&Math.abs(dy)>1.4*Math.abs(dx)){
  run.input[dy<0?'jump':'slide']=true;swipe=null
 }
}
view.onpointermove=gesture
view.onpointercancel=view.onlostpointercapture=e=>{if(e.pointerId===swipe?.id)swipe=null}
view.onpointerup=e=>{gesture(e);view.onpointercancel(e)}
function suspend(){if(run?.s.town&&!run.s.ended)archive(run.s);mixer?.stop();clear();if(menu==='arrival')enter();if(menu==='play')act('pause')}
addEventListener('blur',suspend);addEventListener('pagehide',suspend);addEventListener('pageshow',()=>{viewportChanged();app?.resize()});document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})

let lastPlate=''
const skillButton=$('touch').querySelector('[data-control=act]')
function hud(s){
 if(menu==='play'){
  loadout(s)
 }
 const pixels=Math.min(devicePixelRatio,2),w=Math.round(view.clientWidth*pixels),h=Math.round(view.clientHeight*pixels)
 const clock=s.endless?s.meters:Math.ceil((s.limit-s.active)/60)
 const readout=s.endless?s.meters+' m':fmt(s.limit-s.active)
 const express=s.express?(s.lift?'lift':s.wave<136&&s.z-s.wave<9?'falling':Math.floor(s.z/34)):''
 const glow=s.slow||s.charge||s.focus&&!save.reduced?s.focus?'focus':'skill':''
 const technique=s.technique&&s.tick-s.technique.at<56?s.technique:null
 const help=s.stranded.size?rescueCue(s):''
 const route=s.circuit?routeLabel(s).toUpperCase():''
 const city=s.town?cityProgress(s.town.memory):null
 const moment=city&&menu==='play'?cityMoment(s,city):''
 const guide=city&&!city.total&&s.z<=27.1&&menu==='play'?firstDelivery(s,courseRoof(s,0)):''
 const rest=s.town?.breakUntil>s.tick&&s.town.walk.length===0
 const key=moment+'|'+guide+'|'+route+'|'+(technique?.at??-1)+'|'+String(rest?Math.floor(s.tick/120):0)+(s.town?.offer?.until>s.tick?'offer':'')+help+(s.town?[s.town.node,s.town.exit,s.town.preferred,s.town.memory.total,s.town.walk.length].join(':'):'')+w+' '+h+' '+pixels+' '+insetTop+' '+save.hud+' '+save.contrast+' '+zone(s)+' '+s.kit+' '+!!s.cd+' '+s.safe+' '+s.target+' '+clock+' '+s.course+' '+s.mode+' '+s.chain.length+' '+s.xp+' '+glow+' '+express+' '+!!s.restart+' '+(s.ttl?s.notice:'')
 // Keep the native-resolution transparent canvas untouched on identical frames.
 if(key===lastPlate){if(s.mode==='pause')lease();return}
 lastPlate=key
 if(ink.width!==w||ink.height!==h){ink.width=w;ink.height=h}
 ctx.clearRect(0,0,w,h)
 const k=w/view.clientWidth,W=w/k,H=h/k,y=Math.max(insetTop+7,W<580?11:17),u=Math.min((W-126)/208,(W<580?.84:1)*save.hud/100)
 ctx.save();ctx.scale(k,k);ctx.textAlign='center';ctx.textBaseline='middle'
 function plate(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);ctx.strokeStyle='#20efff';ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,w-1,h-1)}
 function draw(t,x,y,n,c,font='Relay',max=Infinity){
  ctx.font=n+'px '+font;ctx.fillStyle=c
  if(Number.isFinite(max))ctx.fillText(t,x,y,max)
  else ctx.fillText(t,x,y)
 }
 const c=save.contrast?'#020716':zone(s)===4?'#ad3325ed':'#0a1732ed'
 const a=W*.5-104*u
 plate(a,y,208*u,42*u,c)
 draw(readout,a+46*u,y+21*u,readout.length>6?19*u:27*u,'#ffffff')
 draw('✚',a+99*u,y+21*u,15*u,'#caff41','DM')
 const cityUI=s.town&&s.presentation?.ui
 const rescued=cityUI?s.safe+' '+cityUI.runLabel:s.endless?s.safe+' SAFE':s.safe+' / '+s.target
 draw(rescued,a+151*u,y+14*u,(cityUI?18:20)*u,cityUI?.rescue||'#caff41')
 if(s.town&&menu==='play'){
  const t=s.town,idx=Math.floor(s.z/34),h=hubs.indexOf(idx),goal=s.z>637
  const line=t.walk.length?t.walk.length+' ARRIVING':s.chain.length?s.chain.length+' IN LINE':moment?city.wards[t.openedWard]+' HERE':city.settled+'/'+wardCount+' WARDS'
  draw(line,a+151*u,y+32*u,14*u,'#74e9ff','Relay',91*u)
  const status=help|| (t.walk.length?'ENTERING SHELTER':goal?exitLabel(city,t):
   h!==-1&&s.z%34>10&&s.z%34<28?projects[jobAt(t,idx)][0].toUpperCase()+'   /   '+(t.memory.homes[t.node*6+h]?.n||0)+' '+cityUI.localLabel:
   route||(courseRoof(s,idx).sky?.name??downtownBlock(s,idx)?.title??boroughs[t.node%10]).toUpperCase()+'   /   '+(680-Math.floor(s.z))+' m')
  if(moment){
   // The milestone uses simulation time. It crosses a ward boundary and
   // survives a pause without a cinematic, modal or second award.
   const x=W/2,cap=Math.min(W-14,316*u),top=y+46*u
   const detail=city.complete?'ALL '+wardCount+' WARDS SHELTERED':wardScore(city)+' WARDS'+(t.until>s.tick?'   /   '+t.announcement:'')
   plate(x-cap/2,top,cap,44*u,'#081e3bf7')
   draw(moment.toUpperCase(),x,top+14*u,21*u,'#d4ff52','Relay',cap-18)
   draw(detail,x,top+32*u,14*u,'#efffff','Relay',cap-12)
   ctx.fillStyle='#caff41';ctx.fillRect(x-cap/2,top+42*u,cap*city.settled/wardCount,2*u)
  }else if(guide||!s.ttl){
   const suggestion=t.offer?.until>s.tick&&!goal&&!help&&!t.walk.length?'TRY  '+skills[t.offer.kit][0].toUpperCase()+'  /  '+(t.offer.kit+1):''
   plate(W/2-104*u,y+44*u,208*u,21*u,c)
   const caption=guide.toUpperCase()||(rest&&!help&&!goal&&s.tick%240>=120?'WATER BREAK  /  Ⅱ':suggestion)||status
   draw(caption,W/2,y+54*u,(caption.length>23?13:15)*u,guide||goal?'#f6ff72':t.walk.length?cityUI.rescue:'#99f1ff','Relay',196*u)
  }
  ink.dataset.sheltered=city.settled;ink.dataset.cityGoal=city.complete?'restored':'rescue'
  ink.dataset.cue=moment||guide
  ink.dataset.ward=t.node;ink.dataset.residents=t.memory.total;ink.dataset.arriving=t.walk.length;ink.dataset.services=t.memory.open[t.node%10]
 }else if(s.presentation?.ui.showXp&&menu==='play')draw((s.endless?s.xp:save.xp+s.xp)+' XP',a+151*u,y+32*u,14*u,'#5cffff')
 if(!city&&ink.dataset.cityGoal){
  for(const field of ['cityGoal','sheltered','cue','ward','residents','arriving','services'])delete ink.dataset[field]
 }
 if(route&&menu==='play'){
  const at=sectionAt(metres(s))
  ink.dataset.section=at.profile.id;ink.dataset.lap=at.lap+1
  if(!s.town&&!s.ttl){
   plate(W/2-104*u,y+44*u,208*u,21*u,c)
   draw(route,W/2,y+54*u,(route.length>23?13:15)*u,'#99f1ff')
  }
  ctx.fillStyle='#102141';ctx.fillRect(a,y+40*u,208*u,3*u)
  ctx.fillStyle='#'+at.profile.trim.toString(16).padStart(6,'0')
  ctx.fillRect(a,y+40*u,208*u*(at.local/(at.local+at.remaining)),3*u)
 }else if(ink.dataset.section){delete ink.dataset.section;delete ink.dataset.lap}
 if(s.ttl&&!guide&&!moment){
  const text=s.notice.toUpperCase();let sz=W<540?18:23
  ctx.font=sz+'px Relay';sz=Math.min(sz,Math.floor(sz*(W-54)/Math.max(1,ctx.measureText(text).width)))
  ctx.font=sz+'px Relay';const width=ctx.measureText(text).width+37
  plate((W-width)/2,y+54,width,35,s.restart?'#d73f29ed':'#142440eb')
  draw(text,W/2,y+71,sz,'#ffffff')
 }
 if(s.express&&!s.ttl){
  const i=Math.max(0,Math.floor(s.z/34)),name=segment(s,i)?.name||'Sky lift'
  const status=s.lift?'LIFT SECURED':s.wave<136&&s.z-s.wave<9?'ROOF FALLING   •   RUN':i>=12?'NEXT GREEN ARCH':name.toUpperCase()+'   '+(i+1)+' / 12'
  const top=y+45*u
  plate(W/2-81*u,top,162*u,22*u,c)
  draw(status,W/2,top+11*u,15*u,s.lift?'#caff41':'#ffffff')
 }
 if(technique&&!s.restart&&!moment&&menu==='play'){
  const text=[technique.spin,technique.grade,technique.link>1?'×'+technique.link:''].filter(Boolean).join('   /   ').toUpperCase()
  const base=Math.min(H*.34,y+117)
  if(base>y+92){
   const size=Math.min(19,W/Math.max(10,text.length)*1.35)
   ctx.font=size+'px Relay'
   const width=Math.min(W-24,ctx.measureText(text).width+32)
   plate((W-width)/2,base-14,width,28,'#0d2145f2')
   draw(text,W/2,base,size,technique.grade==='Perfect'?'#caff43':'#8aeaff')
  }
 }
 ink.dataset.grade=technique?.grade??''
 ink.dataset.course=s.course
 if(s.slow||s.charge||s.focus&&!save.reduced){
  const fade=ctx.createRadialGradient(W/2,H/2,H*.26,W/2,H/2,Math.max(H,W)*.58)
  fade.addColorStop(0,'#00000000');fade.addColorStop(1,s.focus?'#ffbb4545':skills[s.kit][4]+'71')
  ctx.fillStyle=fade;ctx.fillRect(0,0,W,H)
 }
 ink.dataset.clock=readout;ink.dataset.uses=s.stats.uses;ink.dataset.district=s.endless?s.section+1:zone(s)+1;ink.dataset.safe=s.safe;ink.dataset.line=s.chain.length;ink.dataset.xp=s.xp;ink.dataset.mode=s.mode
 ink.setAttribute('aria-label',readout+' • '+s.safe+' rescued'+(city?' • '+s.chain.length+' in line • '+wardScore(city)+' wards sheltered • '+(moment||guide):''))
 skillButton.style.borderColor=s.cd?'#fff4':skills[s.kit][4]
 ctx.restore();lease()
}
const emptyEvents=[]
function frame(now){
 signal.update(now,save.reduced)
 if(fatalState)return
 if(document.hidden&&!run){requestAnimationFrame(frame);return}
 if(telemetry){
  if(menu==='play'&&run&&!run.s.ended)telemetry.begin(run.s)
  else telemetry.pause()
 }
 deck?.paint(now)
 if(menu==='arrival'){
  const t=Math.min(1,Math.max(0,(now-intro)/2100))
  if(!impact&&t>=.52){impact=true;cue('drop')}
  badge.querySelector('b').textContent=t<.57?'Ready':'Go!'
  app.render(run.s,0,[],t)
  if(t>=1){enter();last=now}
  requestAnimationFrame(frame);return
 }
 const dt=Math.max(0,(now-last)/1000);last=Math.max(now,last)
 let events=emptyEvents
 if(run){
  const {s}=run
  if(!s.ended){
   run.frame(dt);if(!automated&&s.active)stamps=trackStamps(stamps,s)
   if(s.events.length)events=s.events.splice(0)
   mixer?.update(s,save,menu==='play'&&!s.ended&&!document.hidden,cue)
   if(audio&&save.sound&&save.volume)for(const e of events)sfx(audio,e,audio.currentTime,save.volume/100,save.spatial)
   if(s.ended){if(settle(s,save))store();if(s.town){params.node=s.town.node;archive(s,false)}show(s.mode)}
   else if(s.town&&s.restart&&!s.town.retired){s.town.retired=true;archive(s,false)}
   else if(s.town&&(s.town.save||s.active-(s.town.lastSave||0)>=900)&&s.mode==='play'){s.town.lastSave=s.active;archive(s)}
   else if(s.mode==='play'&&menu!=='play')show('play')
   hud(s)
  }
  if(s.mode==='pause'&&fx===menu){requestAnimationFrame(frame);return}
 }
 if(!run||!run.s.ended||events.length||fx!==menu){
  anim=run?run.s.time:now/1000
  if(!run||menu!=='play'||app.pace(now,dt,events.length||fx!==menu)){
   const measure=telemetry&&run&&(menu==='play'||run.s.ended&&events.length)
   if(measure){telemetry.beginIfNeeded(run.s);telemetry.renderStart()}
   app.render(run?.s,anim,events)
   if(measure)telemetry.finish(run.s,now)
  }
 }
 fx=menu;requestAnimationFrame(frame)
}
function fatal(err){
 mixer?.stop();fatalState=true;$('floating').hidden=true;$('tooltip').hidden=true;badge.hidden=true;document.body.dataset.ready="error"
 console.error(err)
 layer.hidden=false;layer.className='layer modal';$('hud').hidden=true
 layer.innerHTML='<section><h2>Course unavailable</h2><p>Open the complete HTML in a browser with WebGL 2 enabled. If graphics were interrupted, reload to reconnect.</p><div id="error"></div><button class="wide" onclick="location.reload()">Reload</button></section>'
 $('error').textContent=String(err)
}
async function boot(){
 try{
  const assets=$('assets')
  if(!assets||assets.textContent.length<10000)throw Error('Incomplete model pack')
  function unpack(element){
   const archive=Uint8Array.from(atob(element.textContent),x=>x.charCodeAt(0))
   element.textContent=''
   return new Response(new Blob([archive]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
  }
  const [glbs,pack]=await Promise.all([unpack(assets),unpack($('mobilePack')),document.fonts.ready])
  $('boarding').textContent='Opening the city'
  await new Promise(resolve=>setTimeout(resolve,0))
  assets.textContent=glbs
  app=makeScene(view,JSON.parse(pack));apply();deck=makeFloating(app.models,app.finish,save)
  for(const canvas of [view,$('floating')])canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();suspend();fatal('Graphics context lost')})
  if(automated||profileMode==='1')telemetry=profiler(app.renderer,automated,()=>begin())
  app.render(null,0)
  show('title');document.body.dataset.ready='true';requestAnimationFrame(frame)
 }catch(err){fatal(err)}
}
boot()
