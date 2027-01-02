import {configureStreet} from './city-state.mjs'
import {planClosures} from './closures.mjs'
import {attach} from './routes.mjs'
// 20 normal 34 m roofs form a 680 m district. Only the previous, current and
// upcoming districts remain resident. All collision and scene code read these
// same roof objects, including on backtracking and during a follower replay.
import signal from './signal.json' with {type:'json'}
const cfg=signal.course
export const sectionLength=cfg.span*cfg.roofs
export function journey(seed=Math.floor(Math.random()*4294967296)){
 return {endless:true,seed:seed>>>0,section:0,meters:0,intensity:0,backLimit:.52,regions:new Map()}
}
function mix(x){
 x=Math.imul(x^(x>>>16),0x7feb352d)
 x=Math.imul(x^(x>>>15),0x846ca68b)
 return (x^(x>>>16))>>>0
}
function generate(s,index,roof){
 const group=mix(s.seed+index),pool=cfg.choices,hard=s.town?s.intensity:index/(5+index)
 const level=s.town?.level??Math.min(4,index)
 const rows=[]
 for(let j=0;j<cfg.roofs;j++){
  const i=index*cfg.roofs+j,src=roof(i)
  const page=pool[mix(group+j)%pool.length],v=page[j]
  const gate=j===cfg.roofs-1||j%4===2
  const train=!gate&&i>2&&v[4]<9+24*hard
  const exit=gate?'bridge':i<2?'pad':v[5]<12*hard?'moving':cfg.exits[v[1]]
  const side=i===0?1:v[7]?1:-1
  const people=src.people.map(p=>({...p,x:p.x*src.side*side}))
  const main=i===0?'hurdle':cfg.rails[v[0]]
  rows.push(configureStreet(s,attach(s,{...src,main,gate,bonus:!gate&&j%5===1,exit,side,people,train,
   weak:!train&&!gate&&i>1&&v[6]<19+43*hard,level,encounter:i===0?0:v[2],phase:i===0?0:v[3],
   cadence:1-.24*hard,variant:mix(group+i)%3},mix(group+i+8273))))
 }
 if(s.circuit)planClosures(s,rows,index,mix)
 return rows
}
export function streamRoof(s,i,roof){
 i=Math.max(0,i)
 const sector=Math.floor(i/cfg.roofs)
 let rows=s.regions.get(sector)
 if(!rows){
  rows=generate(s,sector,roof);s.regions.set(sector,rows)
  if(s.regions.size>cfg.window){
   let oldest=null,dist=-1
   for(const k of s.regions.keys())if(k!==sector&&Math.abs(k-s.section)>dist){oldest=k;dist=Math.abs(k-s.section)}
   s.regions.delete(oldest)
  }
 }
 return rows[i%cfg.roofs]
}
export function advanceJourney(s,roof){
 s.z=Math.max(s.backLimit,s.z)
 s.meters=Math.max(s.meters,Math.floor(s.z))
 const n=Math.floor(s.meters/sectionLength)
 if(n===s.section)return false
 s.section=n;s.intensity=n/(n+5)
 s.backLimit=Math.max(.52,(n-1)*sectionLength+1.55)
 const floor=(n-1)*cfg.roofs
 for(const table of [s.broken,s.cleared,s.entered,s.aim,s.destroyed,s.cool]){
  for(const key of table.keys()){
   const index=typeof key==='number'?key:parseInt(key.slice(5),10)
   if(index<floor)table.delete(key)
  }
 }
 for(const k of s.taken)if(k<floor*6)s.taken.delete(k)
 for(const [k,p] of s.stranded)if(p.z<s.backLimit)s.stranded.delete(k)
 // Prize keys include several different units (meters, ticks, people and
 // roofs). Keep the most recent entries while older districts retire.
 while(s.rewarded.size>2048)s.rewarded.delete(s.rewarded.values().next().value)
 streamRoof(s,(n+1)*cfg.roofs,roof)
 return true
}
