// Optional collection for the Supporter Edition. Reads finished simulation ticks
// and writes a 12-bit local record. It never affects movement, hazards, XP or scores.
export const stamps=[
 ['First flight','Jump once.',s=>s.stats.jumps>0],
 ['Low profile','Slide once.',s=>s.stats.slides>0],
 ['Off the wall','Kick away from a wall.',s=>s.stats.kicks>0],
 ['Second wind','Use Double jump in the air.',s=>s.kit===1&&s.stats.uses>0],
 ['Passenger','Board a vehicle or lift in Endless.',s=>s.stats.boardings>0],
 ['Updraft','Board a rising platform in Endless.',s=>s.stats.airlifts>0],
 ['Back together','Pick up a stranded runner.',s=>s.stats.returns>0],
 ['Crowd control','Gather ten runners in a single line.',s=>s.best>=10],
 ['New skyline','Travel 680 meters in Endless.',s=>s.endless&&s.meters>=680],
 ['Night shift','Finish a shift with 60 rescues.',s=>s.course==='shift'&&s.mode==='win'],
 ['Last lift','Win Sky Escape.',s=>s.course==='escape'&&s.mode==='win'],
 ['Against time','Win a Daily run.',s=>s.course==='daily'&&s.mode==='win']
]
const key='skydash.trials.v1',max=(1<<stamps.length)-1
export function readStamps(){
 try{const n=Number(localStorage.getItem(key));return Number.isInteger(n)&&n>=0&&n<=max?n:0}catch{return 0}
}
export function tally(n){
 let count=0
 while(n){n&=n-1;count++}
 return count
}
export function earned(n,s){
 if(n===max)return n
 for(let i=0;i<stamps.length;i++)if(!(n&(1<<i))&&stamps[i][2](s))n|=1<<i
 return n
}
export function trackStamps(n,s){
 const after=earned(n,s)
 if(n!==after)try{localStorage.setItem(key,String(after))}catch{}
 return after
}
export function journal(n){
 return '<details class="trials"><summary>Rooftop trials &nbsp; '+tally(n)+' / '+stamps.length+'</summary><ol>'+
 stamps.map(([label,goal],i)=>{
  const done=n&(1<<i)
  return '<li class="'+(done?'complete':'')+'"><b>'+(done?'Done':String(i+1).padStart(2,'0'))+'</b><div><strong>'+label+'</strong><br>'+goal+'</div></li>'
 }).join('')+'</ol></details><details class="trials"><summary>Opening route guide</summary>'+
 '<p>In Endless, cross the side bridge during the first five meters. Jump from the lip around 9 m. Take the pink car on the left or the orange H deck on the right. Release forward to ride. Jump forward to the far roof and rejoin the middle around 25–29 m.</p>'+
 '<p>For a high route, continue out to the balcony, then climb the tower. For a big rescue, stay on the middle roof. Moving decks have room for only four followers at once.</p>'+
 '<p>Ten runners delivered together earn 1,900 base points. Two groups of five earn 1,400. In the last minute of a shift, both amounts double.</p></details>'
}
