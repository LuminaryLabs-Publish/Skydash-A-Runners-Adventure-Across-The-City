import {scheme} from './express.mjs'
import score from '../soundtrack/score.json' with {type:'json'}

// The host only decodes the current district pair. AudioContext time schedules
// ramps, while the run clock supplies movement, district and pause decisions.
export function cityMix(ctx){
 let active=null,district=-1,serial=0,lastFoot=-1,lastMix='',lastStage=-1
 const cache=new Map(),blocked=new Set()
 const bus=ctx.createGain(),wind=ctx.createGain(),filter=ctx.createBiquadFilter()
 const bed=ctx.createBufferSource(),buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
 const data=buf.getChannelData(0)
 let seed=981
 for(let i=0;i<data.length;i++){seed=seed*16807%2147483647;data[i]=seed/1073741824-1}
 bed.buffer=buf;bed.loop=true;filter.type='lowpass';filter.frequency.value=440
 wind.gain.value=bus.gain.value=0;bed.connect(filter).connect(wind).connect(ctx.destination);bed.start()
 bus.connect(ctx.destination)
 function ramp(p,v,seconds){
  const now=ctx.currentTime
  p.cancelScheduledValues(now);p.setValueAtTime(p.value,now);p.linearRampToValueAtTime(v,now+seconds)
 }
 function retire(duration){
  if(!active)return
  const end=ctx.currentTime+duration+.03
  for(const {src,g} of active){ramp(g.gain,0,duration);src.stop(end)}
  active=null
 }
 function buffer(i){
  if(!cache.has(i)){
   const el=document.getElementById('track-'+i)
   const bytes=Uint8Array.from(atob(el.textContent),c=>c.charCodeAt(0))
   cache.set(i,ctx.decodeAudioData(bytes.buffer))
  }
  return cache.get(i)
 }
 async function change(next,fade){
  const id=++serial
  district=next;lastMix=''
  for(const key of cache.keys())if(Math.floor(key/2)!==next)cache.delete(key)
  if(next<0||blocked.has(next)){retire(.1);root().dataset.track=next<0?'off':'unavailable';return}
  try{
   const pair=await Promise.all([buffer(next*2),buffer(next*2+1)])
   if(id!==serial)return
   retire(fade)
   const at=ctx.currentTime+.025
   active=pair.map((track,j)=>{
    const src=ctx.createBufferSource(),g=ctx.createGain()
    src.buffer=track;src.loop=true;src.connect(g).connect(bus);g.gain.value=0
    src.onended=()=>{src.disconnect();g.disconnect()}
    src.start(at);return {src,g}
   })
   root().dataset.track=score[next*2].title
   lastMix=''
  }catch{
   if(id===serial){blocked.add(next);retire(.1);root().dataset.track='unavailable'}
  }
 }
 function root(){return document.documentElement}
 function update(s,save,playing,cue){
  const run=playing&&s&&save.sound
  const d=run?scheme(s):-1,config=s?.presentation?.mix
  const goal=save.music?d:-1
  if(goal!==district)change(goal,config?.fade??1.4)
  if(d!==lastStage){
   lastStage=d;lastFoot=-1
   if(d<0){ramp(wind.gain,0,.08);ramp(bus.gain,0,.08);root().dataset.track='off'}
  }
  if(!run)return
  const speed=Math.min(1,Math.hypot(s.vx,s.vz)/12)
  const bustle=s.town?Math.min(4,Math.ceil(s.town.population/12)):0
  const rush=Math.round(Math.min(1,speed*.38+s.combo*.06+(s.dash||s.flow?config.boost:0))*10)
  const key=bustle*4000000+(((save.music*101+save.ambience)*11+rush)*6+Math.round(speed*5))*2+Number(!!active)
  if(lastMix!==key){
   ramp(wind.gain,save.ambience*(.00014+speed*.00073+bustle*.000027),.32)
   ramp(filter.frequency,310+speed*920+bustle*86,.27)
   ramp(bus.gain,save.music*.0039,.26)
   if(active){
    const v=rush*Math.PI/20
    ramp(active[0].g.gain,Math.cos(v),config.fade)
    ramp(active[1].g.gain,Math.sin(v),config.fade)
   }
   lastMix=key;root().dataset.mix=rush
  }
  const foot=Math.floor(s.step/Math.PI)
  if(foot!==lastFoot&&speed>.22&&(!s.h||s.wall)&&!s.duck&&!s.restart){
   cue(s.wall?'tapWall':'foot',foot%2?.16:-.16)
  }
  lastFoot=foot
 }
 function stop(){update(null,{},false);lastMix=''}
 return {update,stop}
}
