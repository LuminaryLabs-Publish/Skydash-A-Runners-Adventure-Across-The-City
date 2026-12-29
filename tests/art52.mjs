import fs from 'node:fs'
import assert from 'node:assert/strict'
import {makeRun} from './legacy52.mjs'
import {courseRoof} from '../src/rules.mjs'
import {streetsAbove} from '../src/skyline-view.mjs'
import * as T from 'three'
const {s}=makeRun(0,'city')
const profiles=new Set(),boxes=[]
let transforms=0,trimmed=0,surfaces=0
for(let i=0;i<20;i++){
 const r=courseRoof(s,i)
 if(r.faces)profiles.add(r.sky.profile[0])
 const g=new T.Group()
 g.matrixAutoUpdate=false;g.matrix.set(1,0,-r.bend,r.origin,0,1,0,0,0,0,1,0,0,0,0,1)
 const {trim}=streetsAbove(s,r,()=>{const p=new T.Object3D();g.add(p);return p},()=>new T.Object3D())
 boxes.push(g.children.length)
 const check=()=>{
  const solids=new Set()
  for(const o of g.children)if(o.visible){
   const e=o.matrixWorld.elements
   assert(e.every(Number.isFinite)&&e[0]>0&&e[5]>0&&e[10]>0,[i,e])
   const key=e.map(n=>Math.round(n*1e5)).join('/')
   assert(!solids.has(key),[i,key]);solids.add(key)
   transforms++
  }else trimmed++
 }
 for(let k=0;k<=34;k+=.5){g.updateMatrixWorld(true);trim(r.base+k);check()}
 surfaces+=r.city.surfaces.filter(p=>p.sky).length
}
assert.equal(profiles.size,5)
const count=Math.max(...boxes.map((n,i)=>boxes.slice(i,i+4).reduce((a,v)=>a+v,0)))
assert(count<3072)
const data={sha:JSON.parse(fs.readFileSync('proof/candidate.json')).game,profiles:[...profiles],boxes,maxFourBlockSkyBoxes:count,transforms,trimmed,surfaces}
console.log(data);fs.writeFileSync('proof/v52/art.json',JSON.stringify(data,null,2))
