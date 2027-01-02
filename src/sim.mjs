import {checkpoint,archZ,levelOf} from './campaign.mjs'
import {support} from './crossings.mjs'
import {beginCircuit} from './circuit.mjs'
import {Performance} from './profiles.mjs'
import {connectTown,places,newCity} from './city-state.mjs'
import {createDataKit,createSpatialKit,createWorldDomain,createProceduralGenerationKit,createLandmarkGuidanceKit,createPersistenceKit,createEngine,createPresentationKit,createUIKit,createAudioKit,createAnimationKit} from './engine-runtime.mjs'
import {advance,neutral,fresh,courseRoof,deck} from './rules.mjs'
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
 // The UI requests the circuit for new City and Endless runs. Existing kit
 // consumers can still create the canonical unmodified atlas for inspection.
 if(s.endless&&options.circuit){
  if(!options.resume)s.circuit=beginCircuit(s.town?.length||0)
  else if(s.circuit===undefined)s.nextCircuit=true
  // Old input tapes predate diversions and explicitly carry a null seed.
  if(!s.town)s.circuit.laneSeed=options.laneSeed===undefined?s.seed:options.laneSeed
 }
 if(s.endless&&options.circuit===false&&!options.resume)s.circuit=false
 if(s.town?.linear&&!options.resume){
  const point=checkpoint(memory)
  if(point?.roof>=0){
   const z=archZ(point.roof),r=courseRoof(s,point.roof)
   s.z=z;s.y=support(s,r,0,z)?.y??deck(r,z)
   s.town.peak=z;s.notice='Checkpoint  /  Level '+levelOf(point.node)
   if(s.circuit)s.circuit=beginCircuit(s.town.length+z)
  }
  s.meters=s.town.length+s.town.peak
 }
 engine.scheduler.addSystem('simulate',(_world,{delta})=>advance(s,delta,input,readInput))
 return {s,engine,input,frame:seconds=>engine.tick(seconds)}
}
