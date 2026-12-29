// Recreate the actual state flag of a suspended 5.0 run for the geometry
// fixtures that precede the Skyward layout. No change to production defaults.
import {makeRun as run} from '../src/sim.mjs'
export function makeRun(...args){
 const a=run(...args)
 if(a.s.town&&!args[4]?.resume)delete a.s.town.skyline
 return a
}
