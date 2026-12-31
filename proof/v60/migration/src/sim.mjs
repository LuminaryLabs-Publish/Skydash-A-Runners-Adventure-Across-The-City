import {Performance} from './profiles.mjs'
import {connectTown,places,newCity} from './city-state.mjs'
import {createDataKit,createSpatialKit,createWorldDomain,createProceduralGenerationKit,createLandmarkGuidanceKit,createPersistenceKit,createEngine,createPresentationKit,createUIKit,createAudioKit,createAnimationKit} from './engine-runtime.mjs'
import {advance,neutral,fresh} from './rules.mjs'
export function makeRun(kit=0,course='shift',day,readInput,options={}){
 const memory=options.memory||newCity()
 const living=course==='city'?[createDataKit(),createSpatialKit(),createWorldDomain(),createPersistenceKit(),
 createProceduralGenerationKit({seed:memory.seed,width:32,height:24,pointCount:60,regionCount:10}),
 createLandmarkGuidanceKit({landmarks:places.map((p,i)=>({...p,reached:memory.seen.includes(i),completed:Object.keys(memory.homes).some(k=>Math.floor(+k/6)===i)}))})]:[]
 const s=fresh(kit,course,day),engine=createEngine({kits:[createPresentationKit(),createUIKit(),createAudioKit(),createAnimationKit(),...living],tick:{maxDelta:420}}),input=neutral()
 engine.n.ui.setDescriptor('hud','run',structuredClone(Performance.hud))
 engine.n.animation.setDescriptor('poses','rescue',structuredClone(Performance.poses))
 engine.n.audio.setDescriptor('mix','city',structuredClone(Performance.mix))
 s.presentation={ui:engine.n.ui.getDescriptors('hud').run,poses:engine.n.animation.getDescriptors('poses').rescue,mix:engine.n.audio.getDescriptors('mix').city}
 if(course==='city')connectTown(s,engine,{...options,memory})
 engine.scheduler.addSystem('simulate',(_world,{delta})=>advance(s,delta,input,readInput))
 return {s,engine,input,frame:seconds=>engine.tick(seconds)}
}
