// One-shot action effects. Same functions for browser and offline recording.
const designs={
 foot:[128,54,.083,.032],tapWall:[281,87,.105,.043],grab:[180,503,.16,.067],
 evade:[942,525,.113,.019],fatal:[392,49,.58,.11],gear:[272,48,.22,.042],
 rumble:[83,32,.78,.153],rail:[358,117,.52,.083],twist:[283,828,.37,.064],boost:[175,746,.29,.085],
 electric:[880,58,.27,.095],fan:[126,255,.41,.04],steam:[581,161,.44,.063],crane:[93,39,.34,.13],
 glass:[1750,460,.19,.05],drone:[1190,231,.2,.048],slick:[510,89,.29,.041],rotor:[82,327,.23,.08],
 debris:[113,57,.28,.1],barrel:[115,29,.49,.14],trip:[190,105,.1,.04],lost:[460,173,.22,.058],
 recover:[612,1624,.18,.066],reward:[821,1332,.14,.04],
 select:[442,591,.052,.043],drop:[218,52,.23,.16],
 jump:[211,486,.128,.042],spring:[154,789,.236,.061],kick:[181,438,.137,.061],land:[109,39,.135,.141],slide:[157,61,.386,.055],
 join:[779,1290,.099,.042],wall:[284,637,.218,.043],clear:[373,452,.069,.025],near:[411,1169,.186,.049],vault:[88,44,.089,.083],
 bank:[360,1360,.401,.083],crash:[190,38,.463,.191],break:[211,81,.287,.11],warning:[912,441,.33,.052],
 win:[371,1694,.79,.086],loss:[245,55,.702,.071],ability0:[160,903,.268,.113],ability1:[340,1217,.223,.069],ability2:[791,112,.911,.067],ability3:[190,716,.366,.081],ability4:[144,36,.77,.227]}
const buffers=new WeakMap()
export function sfx(ctx,e,t=ctx.currentTime,volume=1,stereo=true){
 const preset=designs[e.k]
 if(!preset||volume<=0)return
 const [a,b,d,g]=preset
 const pan=ctx.createStereoPanner(),amp=ctx.createGain(),o=ctx.createOscillator()
 pan.pan.setValueAtTime(stereo&&Number.isFinite(e.pan)?e.pan*.81:0,t);const bus=ctx.createGain();bus.gain.value=volume;pan.connect(bus);bus.connect(ctx.destination)
 o.type=['rumble','rail','crash','break','ability4','land','wall','slide'].includes(e.k)?'triangle':'sine'
 o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d)
 amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(g*(1+e.stage*.088),t+.009)
 amp.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(amp).connect(pan);o.start(t);o.stop(t+d+.01)
 if(!['clear','near','join','warning'].includes(e.k)){
  if(!buffers.has(ctx)){
   const buf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
   let seed=17
   const data=buf.getChannelData(0)
   for(let i=0;i<data.length;i++){seed=(seed*16807)%2147483647;data[i]=seed/1073741824-1}
   buffers.set(ctx,buf)
  }
  const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),v=ctx.createGain()
  src.buffer=buffers.get(ctx);f.type='bandpass';f.Q.value=.84
  f.frequency.setValueAtTime(e.k==='land'?261:e.k==='slide'?2600:1472,t);f.frequency.exponentialRampToValueAtTime(e.k==='kick'?2811:182,t+d)
  v.gain.setValueAtTime(g*1.28,t);v.gain.exponentialRampToValueAtTime(.0001,t+d)
  src.connect(f).connect(v).connect(pan);src.start(t);src.stop(t+d)
 }
}
