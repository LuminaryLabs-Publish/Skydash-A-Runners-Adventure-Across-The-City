import assert from 'node:assert/strict'
import * as T from 'three'
import fs from 'node:fs'
import {towerProfile,attachTower,towerSightline} from '../src/towers.mjs'
import {panelSet} from '../src/precinct.mjs'
const set=new Set(),check=towerSightline()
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
 const group=new T.Group(),support=[]
 group.userData.supports=support
 const y=ward/10,b=i*34
 group.matrixAutoUpdate=false
 group.matrix.set(1,0,.17,2,0,1,0,-2,0,0,1,0,0,0,0,1)
 group.updateMatrixWorld(true)
 const cap=panelSet(ward,i,side)?new T.Group():null
 const roof=Object.freeze({y,base:b})
 const tower=attachTower(group,roof,side,p,true,(x,h,z,w,height,length)=>{if(Math.abs(x)>8.23&&h-height/2<y+9.09)assert(h-height/2>=y+2.6&&-z-b+length/2<7.5);support.push({visible:true})},cap)
 max=Math.max(max,support.length)
 group.userData.towers=[tower]
 const point=x=>new T.Vector3(side*x,y+6,-b-11).applyMatrix4(group.matrixWorld)
 for(const [a,h,hidden] of [[0,5.88,false],[3,13,true],[26,24,false],[7,12,true],[14,2,true],[0,2,false]]){
  check(group,point(a),point(h))
  assert.equal(tower.hidden,hidden)
  assert(support.every(s=>s.visible!==hidden))
  if(cap)assert.equal(cap.visible,!hidden)
 }
 placements++
}
assert.equal(set.size,120);assert.equal(placements,2400)
assert(1024+12*max<=2304)
const receipt={placements,profiles:set.size,highest,lowest,max,visibilityCases:placements*6}
console.log(receipt)
fs.writeFileSync('proof/v47/towers.json',JSON.stringify(receipt,null,2))
