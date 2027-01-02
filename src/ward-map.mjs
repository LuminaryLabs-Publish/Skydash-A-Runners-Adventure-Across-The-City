// Stable v4 save slots retain the layout number they were suspended with.
// Only the next arrival picks up a newly compiled ward.
import atlas from './wards.json' with {type:'json'}
export const newLayout=node=>atlas.wards[node]?53:52
export const activeWard=s=>s?.town?.skyline===53&&s.town.layoutVersion===5?atlas.wards[s.town.node]:undefined
export function skyRow(s,i){
 const ward=activeWard(s)??(!s.town&&s.circuit?atlas.wards[Math.floor(i/20)%atlas.wards.length]:undefined)
 const row=ward?.[s.town?i:i%20]?.sky
 if(row&&!row.plates)row.plates=atlas.plates[row.set].map(([kind,side,start,end,x,slope,w,y,grade,tag])=>({kind,side,start,end,x,slope,w,y,grade,tag}))
 return row
}
