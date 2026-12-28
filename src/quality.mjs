// Adapt the world buffer only. Scale is a ceiling. Never infer phone temperature from timers.
export const labels=['Auto','Low','Medium','High']
export function qualityPlan(mode=0,ceiling=100){
 const auto=mode===0
 let tier=mode?mode-1:1
 let limit=ceiling/100,ratio=Math.min(limit,mode===1?.83:1)
 let elapsed=0,count=0,slow=0,fast=0,lastDraw=-Infinity,nextDraw=0
 function reset(){
  elapsed=count=slow=fast=0;lastDraw=-Infinity;nextDraw=0
 }
 function sample(dt){
  if(mode===3||!Number.isFinite(dt)||dt<=0||dt>=1)return false
  elapsed+=dt;count++
  if(elapsed<1.08||count<5)return false
  const average=elapsed*1000/count
  elapsed=0;count=0
  // Two slow windows to downshift, six healthy windows to recover.
  slow=average>(mode===1?37:22)?slow+1:0
  fast=average<18.6?fast+1:0
  const old=ratio,was=tier
  if(slow>=2){
   ratio=Math.max(Math.min(limit,.66),ratio-(average>49?.105:.055))
   if(auto&&average>34)tier=0
   slow=0
  }else if(fast>=6){
   ratio=Math.min(mode===1?Math.min(limit,.83):limit,ratio+.05)
   if(auto&&ratio>=limit-1e-6)tier=Math.min(2,tier+1)
   fast=0
  }
  return old!==ratio||tier!==was
 }
 function draw(now,urgent){
  // Carry fractional intervals through 90/120/144 Hz RAFs. Reset on a
  // discontinuity. Only the explicitly selected Low mode is capped at 30.
  const interval=1000/(mode===1?30:60)
  if(now<=lastDraw||now>=nextDraw+interval||lastDraw===-Infinity)nextDraw=now
  if(!urgent&&now<nextDraw-1.2)return false
  if(now>=nextDraw-1.2)nextDraw+=interval
  lastDraw=now
  return true
 }
 return {sample,reset,draw,get level(){return tier},get scale(){return ratio},get target(){return mode===1?30:60}}
}
