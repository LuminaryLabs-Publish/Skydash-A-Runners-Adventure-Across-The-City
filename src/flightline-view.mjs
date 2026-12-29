// All dimensions are relative to the collision chord. Nothing here changes contact.
export function detail52(build,p,profile,index,wall){
 const {w,d,side,kind,tag}=p,[style,,light]=profile
 const ink=0x122945,gold=0xffbe33,ice=0xd0fff3
 if(tag==='step'){
  // Consecutive treads share their corners. Keep the handrail continuous
  // on the outer stringer with entrances on both sides of each landing.
  const x=side*(w/2-.07)
  build(x,.425,0,.074,.86,.084,ink)
  build(x,.854,0,.116,.105,d-.009,gold)
  build(x,.426,0,.052,.062,d-.009,ice)
  build(0,.014,-d*.41,w-.34,.026,.102,gold)
  build(0,-.246,0,w-.08,.095,d-.07,ink)
  return
 }
 if(kind==='balcony'&&tag){
  const x=side*(w*.5-.1)
  for(const v of [-1,1])build(x,.45,v*(d/2-.09),.105,.91,.1,ink)
  build(x,.9,0,.13,.14,d-.09,gold)
  build(0,-.546,0,w-.3,.22,.21,ink)
  if(tag==='turn'){
   // Anchor the midway landing to the tower, below running height.
   const span=Math.abs(p.x)-w*.5-2
   build(-side*(w*.5+span*.5-.06),-.385,0,span+.29,.18,d*.71,ink)
   for(const v of [-1,1])build(-side*(w*.5+span*.5-.06),-.245,v*d*.31,span+.18,.084,.107,gold)
  }
  for(const v of [-1,1])build(v*(w/2-.41),-.374,0,.19,.37,.26,gold)
  return
 }
 if(kind==='slim'&&d>6){
  // Different exposed facades for each block, below the playable lip.
  for(const f of [-1,1]){
   const x=f*(w*.5-.037)
   for(let j=0;j<3;j++)build(x,-1.39,(j-1)*d*.295,.068,1.39,d*.223,(index+j)%7===2?0xffbe52:0x52a2c2)
   build(x,-.467,0,.075,.128,d-.3,light)
  }
 }
 if(kind!=='shaft')return
 // A distinct tower crown on each roof, off the running face.
 const n=tag==='return'?1:-1
 if(style==='radio'){
  build(0,.85,0,.53,1.7,.54,ink)
  build(0,2.83,0,.135,2.47,.135,gold)
  for(let k=0;k<3;k++)build(0,1.65+k*.66,0,2.3-k*.57,.116,.16,ice)
  build(0,4.12,0,.4,.34,.4,light)
 }else if(style==='aviary'){
  for(const f of [-1,1])build(f*w*.32,1.13,0,.28,2.26,d*.52,wall)
  build(0,2.27,0,w*.87,.27,d*.62,light)
  build(0,2.52,0,w*.72,.21,d*.53,ink)
 }else if(style==='lantern'){
  for(let j=0;j<4;j++)build(0,.5+j*.82,0,w*(.92-j*.17),.84,d*(.86-j*.13),[ink,light,wall,ice][j])
 }else if(style==='sawtooth'){
  for(let j=-1;j<=1;j++){
   const h=2+j*n
   build(j*w*.3,h*.5,0,w*.24,h,d*.56,wall)
   build(j*w*.3,h+.064,0,w*.25,.13,d*.58,light)
  }
 }else{
  for(let j=0;j<3;j++)build(0,.42+j*.78,0,w*.87,.77,d*.73,j%2===0?ink:light)
  build(0,2.49,0,w*.95,.21,d*.86,ice)
 }
 for(const f of [-1,1]){
  const x=f*(w/2-.024)
  for(let j=0;j<3;j++)build(x,-1.57,(j-1)*d*.288,.073,1.65,d*.222,0x6bc0e3)
  build(x,-2.55,0,.11,.117,d-.35,ink)
 }
}
