import {Motion} from './profiles.mjs'
import {prize} from './hazards.mjs'
// The contact owner resolves rewards before clearing aerial state.
// Award once per block. Repeated attempts still count toward technique stats.
export function landAction(s,r,emit){
 const spin=s.trick,precision=!!s.brace
 const move=Motion.tricks[s.style]||Motion.tricks[0]
 const clean=precision&&s.tick-(s.braceTick??-100)<=Motion.tightWindow
 const fresh=spin&&!s.rewarded.has('flip'+r.i)
 if(spin){
  s.stats.tricks++
  prize(s,'flip'+r.i,s.style?move.points:Motion.trickPoints,move.name)
  if(!precision&&s.flip>Motion.spin*.54&&s.town){
   s.recoverStep=Motion.latePenalty
   s.vz*=.90
   s.notice='Short rotation';s.ttl=37
  }
 }
 if(precision){
  s.stats.precision++;s.flow=Motion.flow+(clean?Motion.extraFlow:0)
  prize(s,'precision'+r.i,Motion.precisionPoints,'Precision')
  emit(s,clean?'perfect':'boost',s.x,.32,'rush')
 }
 if(spin||precision){
  if(fresh&&precision){
   s.link=s.tick<=(s.linkUntil||0)?Math.min(Motion.linkCeiling,(s.link||0)+1):1
   s.linkUntil=s.tick+Motion.comboDuration
   if(s.link>1)prize(s,'link'+r.i,Motion.chainStep*(s.link-1),'Linked landing')
   s.stats.bestLink=Math.max(s.stats.bestLink||0,s.link)
  }else if(!precision)s.link=0
  s.technique={at:s.tick,spin:spin?move.name:'',grade:clean?'Perfect':precision?'Precision':s.recoverStep?'Short':'',link:fresh&&precision?s.link:0}
 }
 clearAir(s)
}
export function clearAir(s){
 s.trick=false;s.flip=0;s.brace=0;s.braceTick=-100;s.style=0
}

export function aerialInput(s,dx,emit){
 if(s.vy<0&&s.h<Motion.triggerHeight){
  if(!s.brace){s.brace=Motion.brace;s.braceTick=s.tick}
 }else if(s.h>Motion.spinHeight&&!s.trick){
  s.style=dx===0?0:dx>0?1:2
  s.flip=Motion.spin;s.trick=true
  emit(s,'twist',s.x,.18,'rush')
 }
}
