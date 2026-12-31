import {Performance} from './profiles.mjs'
// One-shot action effects. Same functions for browser and offline recording.
const designs=Performance.cues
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
