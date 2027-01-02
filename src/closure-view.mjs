import {Circuit} from './profiles.mjs'
// Reuse the instanced circuit solids and their curved-roof transform.
// All positions below are relative to the same plane as shoulder contact.
export function closureView(r,solid){
 const g=r.closure,{line,opening,depth,spacing}=Circuit.closures
 const ink=0x0b203a,iron=0x28465b,signal=0xff3e28,orange=0xff7b26,cyan=0x23fff4,white=0xe0fffa
 const leaves=[]
 function panel(x,h,u,w,height,d,color,shear=0){
  const o=solid(x,line+u,g.y+h,w,height,d,color)
  if(shear)o.matrix.elements[4]=shear
  leaves.push([o,o.matrix.elements[13],height,shear])
 }
 const face=-depth/2
 for(const side of [-1,1]){
  const edge=g.x+side*opening/2,w=32-side*edge,mid=edge+side*w/2
  // Slatted construction screens keep the skyline visible above the Xs.
  panel(mid,1.31,0,w,2.62,depth-.12,ink)
  panel(mid,1.53,face+.045,w,1.92,.05,iron)
  panel(mid,.34,face+.031,w,.33,.06,orange)
  panel(mid,2.62,0,w,.14,depth,signal)
  for(let j=0;j<6;j++)panel(mid,3.04+j*.83,.04,w,.16,.21,j===5?signal:iron)
  for(let x=.14;x<w;x+=4.4){
   panel(edge+side*x,3.64,0,.23,7.28,depth,x<1?ink:iron)
   panel(edge+side*x,2.87,0,.28,.37,depth+.08,orange)
  }
  panel(edge+side*.092,1.26,face,.17,2.52,.095,cyan)
  panel(edge+side*.092,3.76,face,.17,1.68,.095,cyan)
  for(let j=0;j<Math.min(14,w-.55);j+=1.08)panel(edge+side*(.34+j),.34,face-.018,.49,.33,.055,ink,side*.28)
  // Outline the clear channel and point forward inside it. No reliance on hue alone.
  solid(edge-side*.08,line-3.12,g.y+.075,.135,.038,6.8,cyan)
  for(let j=0;j<3;j++){
   const u=line-1.07-j*1.62
   solid(g.x+side*.62,u,g.y+.074,.5,.04,1.02,ink,-side*1.11)
   solid(g.x+side*.62,u,g.y+.108,.31,.04,.95,cyan,-side*1.11)
  }
 }
 for(let k=-1;k<=1;k++){
  if(k===g.lane)continue
  const x=k*spacing
  panel(x,1.51,face-.006,2.58,1.88,.059,ink)
  for(const f of [-1,1]){
   panel(x,1.5,face-.06,.51,1.73,.06,signal,f*1.76)
   panel(x,1.5,face-.099,.17,1.49,.026,white,f*1.52)
  }
 }
 // Lower the screen behind the runner so the chase camera keeps its view.
 // Reverse movement brings it back up before contact becomes possible.
 let previous=1
 return s=>{
  const u=Math.max(0,Math.min(1,(s.z-g.back)/2.8)),h=1-u*u*(3-2*u)
  if(previous===h)return
  previous=h
  for(const [o,y,d,dx] of leaves){
   o.visible=h>.005
   const m=o.matrix.elements
   m[13]=g.y+(y-g.y)*h;m[5]=d*h;m[4]=dx*h
  }
 }
}
