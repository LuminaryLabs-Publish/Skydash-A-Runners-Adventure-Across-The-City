import {createEngine} from './engine-runtime.mjs'
import {advance,neutral,fresh} from './rules.mjs'
export function makeRun(kit=0,course='shift',day,readInput){
 const s=fresh(kit,course,day),engine=createEngine({tick:{maxDelta:420}}),input=neutral()
 engine.scheduler.addSystem('simulate',(_world,{delta})=>advance(s,delta,input,readInput))
 return {s,engine,input,frame:seconds=>engine.tick(seconds)}
}
