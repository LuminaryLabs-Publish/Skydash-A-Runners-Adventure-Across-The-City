import {createEngine,createPresentationKit,createUIKit,createAudioKit,createAnimationKit} from './engine-runtime.mjs'
import {advance,neutral,fresh} from './rules.mjs'
export function makeRun(kit=0,course='shift',day,readInput){
 const s=fresh(kit,course,day),engine=createEngine({kits:[createPresentationKit(),createUIKit(),createAudioKit(),createAnimationKit()],tick:{maxDelta:420}}),input=neutral()
 engine.n.ui.setDescriptor('hud','run',{panel:[32,48],border:1,showXp:true})
 engine.n.animation.setDescriptor('poses','rescue',{reach:2.38,hang:2.91,stagger:.79})
 engine.n.audio.setDescriptor('mix','city',{districtPairs:5,fade:1.4,boost:.68})
 s.presentation={ui:engine.n.ui.getDescriptors('hud').run,poses:engine.n.animation.getDescriptors('poses').rescue,mix:engine.n.audio.getDescriptors('mix').city}
 engine.scheduler.addSystem('simulate',(_world,{delta})=>advance(s,delta,input,readInput))
 return {s,engine,input,frame:seconds=>engine.tick(seconds)}
}
