import assert from 'node:assert/strict'
import * as T from 'three'
import fs from 'node:fs'
import {towerProfile,attachTower,frontage} from '../src/towers.mjs'
import {panelSet} from '../src/precinct.mjs'
const set=new Set()
let max=0,placements=0,highest=0,lowest=Infinity
for(let ward=0;ward<60;ward++)for(let i=0;i<20;i++)for(const side of [-1,1]){
 const p=towerProfile(ward,i,side)
 max=Math.max(max,p.boxes.length)
 if(!set.has(p)){
  set.add(p);assert(p.depth>=9 && p.boxes[0][3]===p.depth)
  for(const a of p.boxes){
   assert(a[0]-a[3]/2>=6.72&&Math.abs(a[2])+a[5]/2<=.5001)
   for(const b of p.boxes){
    if(a===b)continue
    for(let axis=0;axis<3;axis++)for(const d of [-1,1]){
     const plane=q=>q[axis]+d*q[axis+3]/2
     if(Math.abs(plane(a)-plane(b))>.00001)continue
     assert(![0,1,2].every(k=>k===axis||Math.abs(a[k]-b[k])<(a[k+3]+b[k+3])/2-.00001),JSON.stringify([a,b]))
    }
   }
  }
 }
 highest=Math.max(p.top,highest);lowest=Math.min(p.top,lowest)
 const g=new T.Group()
 g.userData.supports=[]
 for(const city of [false,true]){
  const r=Object.freeze({i,y:2,base:i*34})
  const t=attachTower(g,r,side,p,city,(x,y,z,w,h,d)=>{
   assert(Math.abs(x)-w/2>=(city?27.79:13.99))
   assert(Math.abs(z+r.base+12)+d/2<10)
   g.userData.supports.push(1)
  },ward)
  assert(t.end-t.first===p.boxes.length)
  assert(!t.bounds.containsPoint(new T.Vector3(12.55,2,-r.base-6)))
  assert(frontage(ward,i,city,false)===frontage(ward,i,city,false))
  if(!i)assert(!frontage(ward,i,city,false))
  assert(!frontage(ward,i,false,true))
  placements++
 }
}
let placed=0
for(let ward=0;ward<60;ward++)for(let i=0;i<20;i++){
 const d=frontage(ward,i,true,false)
 assert([-1,0,1].includes(d))
 if(d){placed++;assert(!frontage(ward,i+1,true,false))}
}
assert(placed>320&&placed<=420)
assert.equal(set.size,120);assert.equal(placements,4800)
assert(12*max<=768)
const receipt={placements,placed,addresses:1200,profiles:set.size,highest,lowest,max}
console.log(receipt)
fs.writeFileSync('proof/v48/towers.json',JSON.stringify(receipt,null,2))
