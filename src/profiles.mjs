import compiled from './runbook.json' with {type:'json'}
// Freeze shared data once, never store per-run state on these definitions.
function seal(v){
 if(v&&typeof v==='object'){for(const item of Object.values(v))seal(item);Object.freeze(v)}
 return v
}
export const {Motion,Rescue,Lens,Performance,DistrictArt,Circuit}=seal(compiled)
