// Fixed-address landmarks behind all collision roofs.
export function crown(box,x,y,z,w,{crown,base,lit,glass}){
 const cap=(u,h,l,b,c=base,d=.74)=>box(x+w*u,y+h,z,w*l,b,d*4.6,c)
 switch(crown){
 case 'setback':
  for(let i=0;i<3;i++)cap(0,1+i*1.47,.85-i*.21,1.52,i===1?glass:base,.79-i*.13)
  cap(0,5.5,.054,3.3,lit);break
 case 'stacks':
  for(let i=-1;i<=1;i++){cap(i*.29,2,.16,4.4);cap(i*.29,3.54,.17,.51,lit)}
  break
 case 'radar':
  cap(0,1,.22,2.9);cap(0,3,.85,1.51,glass);cap(0,3.99,.9,.44);cap(.23,5.17,.045,2.03,lit);break
 case 'blade':
  for(const f of [-1,1]){cap(f*.211,1.84,.31,f>0?6:4,glass);cap(f*.35,2,.06,f>0?6:4,lit)}
  break
 case 'crane':
  cap(-.23,2.5,.12,5,lit);cap(.15,4.74,1.69,.53,lit);cap(.76,3.34,.034,2.55);cap(.76,2,.21,.82,glass);break
 case 'saw':
  for(let i=0;i<4;i++){cap(-.36+i*.24,.25+i*.43,.226,.7+i*.86);cap(-.36+i*.24,.71+i*.86,.23,.22,lit)}
  break
 case 'garden':
  for(let i=-1;i<=1;i++){cap(i*.305,.58,.06,1.25);cap(i*.305,i?1.7:2.21,.34,i?1.75:2.48,i?glass:lit)}
  break
 case 'pagoda':
  for(let i=0;i<3;i++){cap(0,.55+i*1.53,.61-i*.14,1.11);cap(0,1.28+i*1.53,1-i*.17,.34,lit)}
  break
 case 'clinic':
  cap(0,2,.78,4);cap(0,2,.18,3,lit,.8);cap(0,2,.55,1.05,lit,.81);break
 case 'span':
  for(const f of [-1,1])cap(f*.36,2.56,.19,5.3)
  cap(0,4,.62,.8,lit);cap(0,2.4,.62,.57,glass)
 }
}

// One complete detail group per type per block: 6 + 8 + 4 + 10.
export function bays(build,p,style,i,details){
 const {w,d}=p
 if(['slim','island','stepRoof'].includes(p.kind)&&d>3.4&&details.span>0){
  details.span--
  for(const f of [-1,1]){
   build(f*(w*.5-.025),-2.92,0,.105,.21,d*.96,0x102342)
   build(f*(w*.5-.01),-3.14,0,.12,.112,d*.92,style.glass)
   if(w>2)build(f*(w*.5-.19),-1.41,-d/2+.009,.13,2.32,.114,style.base)
  }
 }
 if((p.kind==='haven'||p.kind==='hub')&&d>3.3&&details.landing>0){
  details.landing--
  for(const f of [-1,1]){
   build(f*1.76,.012,0,.046,.021,d*.73,0x668ea5)
   for(let k=0;k<3;k++)build(f*(w*.5-.72),.045,d*.35-k*.34,.61,.026,.19,k===0?0xf6faf1:style.base)
  }
 }
 if((p.kind==='escape'||p.kind==='balcony')&&d>3.8&&p.tag!=='step'&&details.escape>0){
  details.escape--
  for(const f of [-1,1]){
   build(0,-.56,f*d*.29,w*.88,.24,.15,0x122945)
   build((p.side||1)*(w*.5-.21),-.68,f*d*.29,.16,.15,.17,0xffbe33)
  }
 }
 if(p.kind==='shaft'&&details.shaft>0){
  details.shaft--
  for(const f of [-1,1]){
   const x=f*(w*.5+.012)
   for(let j=0;j<3;j++){
    const z=d*(j-1)*.302
    build(x,-4.14,z,.067,2.4,d*.23,(i+j)%5===0?style.lit:style.glass)
    if(j===1)build(x,-4.61,z,.093,.093,d*.245,style.base)
   }
   build(x,-5.59,0,.12,.23,d*.96,style.base)
  }
 }
}
