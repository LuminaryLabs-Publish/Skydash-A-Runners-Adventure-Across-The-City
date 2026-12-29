import assert from 'node:assert/strict'

export function flightline(doc){
 const {blocks,span,street}=doc
 assert.equal(blocks.length*span,680)
 let tower=0
 const rows=blocks.map(([name,center,left,right,lift],i)=>{
  const plates=[],entry=i===0||doc.hubs.includes(i-1),exit=doc.hubs.includes(i)
  const profile=doc.profiles[center==='split'?(tower++ +2)%doc.profiles.length:(i+Math.floor(i/5)*2)%doc.profiles.length]
  // Grades interpolate against the city height at stream time. The same
  // chords feed the visible surfaces, movement, saves and follower path.
  function add(kind,side,start,end,x0,x1,w,y=0,grade=0,tag=''){
   assert(start>=0&&end>start&&end<=span&&w>0&&grade>=0&&grade<=1)
   plates.push({kind,side,start,end,x:(x0+x1)/2,slope:(x1-x0)/(end-start),w,y,grade,tag})
  }
  if(entry)add('hub',0,0,7.6,0,0,15.2)
  if(exit)add('haven',0,23.4,34,0,0,15.2,0,1)
  const turn=(i%2?1:-1)*(doc.turn??.78)
  if(center==='split'){
   // Two physical faces meeting at a shallow corner. Only exterior edges
   // block entry. Both have real roof tops and the same height at the join.
   const a=entry?9:5.2,c=exit?22.2:28.8,mid=(a+c)/2
   const width=[5.62,6.04,5.78,5.44][i%4]
   add('shaft',0,a,mid,0,turn,width,lift,0,'front')
   add('shaft',0,mid,c,turn,0,width,lift,0,'return')
   for(const d of [-1,1])add('perch',d,mid,c,turn+d*(width/2+1.03),d*(width/2+1.03),2,3.86,1)
  }else if(center==='crown'||center==='cut'){
   const cut=center==='cut'
   add(cut?'island':'crown',0,cut?11.9:9,cut?18.8:21.9,0,0,cut?3.38:4.35,cut?.39:lift)
  }else{
   add('run',0,7.6,18.9,0,0,4.76)
   for(let k=0;k<5;k++)add('run',0,18.9+.9*k,k===4?23.4:18.9+.9*(k+1),0,0,4.76,0,(k+1)/5)
  }
  for(const side of [-1,1]){
   const path=side<0?left:right
   assert(['roof','rise','stair','skip'].includes(path))
   const axis=side*(5.35+(i%3)*.21)
   const far=side*(6.52+.42*((i+side+2)%3)+(doc.splay?.[i]??0)),neck=side*5.22
   const width=3.44+(i%3)*.16+(doc.width??0)
   const put=(kind,a,b,x,z,y=0,h=0,w=width,tag='')=>add(kind,side,a,b,x,z,w,y,h,tag)
   // Side roofs remain distinct all the way to the next shelter.
   if(!entry)put('slim',0,7.6,neck,axis)
   if(!exit)put('slim',23.4,34,axis,neck,0,1)
   if(path==='stair'){
    const y=-1.26
    put('balcony',7.6,9,axis,axis,0,0,3.21,'start')
    for(let j=0;j<5;j++)put('escape',9+j*.84,9+(j+1)*.84,axis+(far-axis)*j/5,axis+(far-axis)*(j+1)/5,y*(j+1)/5,0,2.68,'step')
    put('balcony',13.2,14.96,far,far,y,0,3.16,'turn')
    for(let j=0;j<9;j++)put('escape',14.96+j*.79,14.96+(j+1)*.79,far+(axis-far)*j/9,far+(axis-far)*(j+1)/9,y*(8-j)/9,(j+1)/9,2.68,'step')
    put('balcony',22.07,23.4,axis,axis,0,1,3.21,'finish')
   }else if(path==='rise'){
    const xs=[axis,far,far,axis,axis]
    for(let k=0;k<4;k++)put('stepRoof',7.6+k*3.95,k===3?23.4:7.6+(k+1)*3.95,xs[k],xs[k+1],[.81,1.56,2.16,1.02][k]*(doc.elevation??1),k/3)
   }else if(path==='skip'){
    put('slim',7.6,12.65-(doc.gap??0),axis,far)
    put('slim',16.25+(doc.gap??0),23.4,far,axis,.16,1)
   }else{
    put('slim',7.6,15.5,axis,far,0,0,width+.2)
    put('slim',15.5,23.4,far,axis,0,1,width+.2)
   }
   if(entry)put('catwalk',1.3,5.85,0,0)
   if(exit)put('catwalk',25.6,29.5,0,0,0,1)
  }
  return {name,center,left,right,plates,profile,entry,exit,flight:true}
 })
 return {state:{span,street,rows}}
}

export function downtown(doc){
 const {blocks,span,knots}=doc
 assert.equal(blocks.length*span,680)
 assert.equal(knots.length,21)
 const rows=blocks.map(([title,left,right],i)=>{
  const curves=[0,1,2].map(axis=>{
   const k=j=>knots[j][axis]*(axis===1?-1:1)
   function handle(j){
    if(j===0||j===20)return 0
    const l=k(j)-k(j-1),r=k(j+1)-k(j)
    return l*r<=0?0:2*l*r/(3*(l+r))
   }
   const c=[k(i),k(i)+handle(i),k(i+1)-handle(i+1),k(i+1)]
   if(axis)assert(c.every(x=>Math.abs(x)>=12))
   return c
  })
  return {id:'central-'+i,title,left,right,curves}
 })
 return {state:{span,rows}}
}
