// Boot the saved 5.2 layout to keep its regression tests independently runnable.
import {makeRun as run} from '../src/sim.mjs'
export function makeRun(...args){
 const r=run(...args)
 if(r.s.town&&!args[4]?.resume)r.s.town.skyline=52
 return r
}
