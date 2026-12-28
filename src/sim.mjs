import {connectTown,places,newCity} from './city-state.mjs'
import {createDataKit,createSpatialKit,createWorldDomain,createProceduralGenerationKit,createLandmarkGuidanceKit,createPersistenceKit,createEngine,createPresentationKit,createUIKit,createAudioKit,createAnimationKit} from './engine-runtime.mjs'
import {advance,neutral,fresh} from './rules.mjs'
export function makeRun(kit=0,course='shift',day,readInput,options={}){
 const memory=options.memory||newCity()
 const living=course==='city'?[createDataKit(),createSpatialKit(),createWorldDomain(),createPersistenceKit(),
 createProceduralGenerationKit({seed:memory.seed,width:32,height:24,pointCount:60,regionCount:10}),
 createLandmarkGuidanceKit({landmarks:places.map((p,i)=>({...p,reached:memory.seen.includes(i),completed:Object.keys(memory.homes).some(k=>Math.floor(+k/6)===i)}))})]:[]
 const s=fresh(kit,course,day),engine=createEngine({kits:[createPresentationKit(),createUIKit(),createAudioKit(),createAnimationKit(),...living],tick:{maxDelta:420}}),input=neutral()
 engine.n.ui.setDescriptor('hud','run',{panel:[32,48],border:1,showXp:true,runLabel:'RUN',localLabel:'HERE',rescue:'#b4ff7c'})
 engine.n.animation.setDescriptor('poses','rescue',{
  reach:2.38,hang:2.91,stagger:.79,torsoWidth:.823,bodyDepth:.884,
  armDrive:1.17,kneeDrive:1.31,tuck:1.96,compression:.145,
  twist:.265,stride:.91,anticipation:.185,slideLean:1.16,kickLean:.54,
  crewWidth:.79,airWidth:1.26,crewScale:.88,panic:2.08,wave:2.38,
  wallLean:.91,wallDrive:1.14,landingRebound:.037,crewCadence:.18,cheerLift:.31,
  flightSpread:.44,flightSweep:.28,clearance:1.09,laneRelief:.24,leadWidth:1.93,footReach:.57,scarfLift:.34
 })
 engine.n.audio.setDescriptor('mix','city',{districtPairs:5,fade:1.4,boost:.68})
 s.presentation={ui:engine.n.ui.getDescriptors('hud').run,poses:engine.n.animation.getDescriptors('poses').rescue,mix:engine.n.audio.getDescriptors('mix').city}
 if(course==='city')connectTown(s,engine,{...options,memory})
 engine.scheduler.addSystem('simulate',(_world,{delta})=>advance(s,delta,input,readInput))
 return {s,engine,input,frame:seconds=>engine.tick(seconds)}
}
