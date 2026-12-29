import assert from 'node:assert/strict'
import {makeRun} from './legacy51.mjs'
import {courseRoof,neutral,advance} from '../src/rules.mjs'
import {street} from '../src/skyline.mjs'
import fs from 'node:fs'
const {s}=makeRun(0,'city')
const step=(q={})=>advance(s,1/60,{...neutral(),...q})
const reset=(x,z,y,vy=0)=>{
 Object.assign(s,{x,z,y,vx:0,vy,vz:8.5,wall:0,hang:0,kick:0,grip:null,facade:false,ride:null,h:.4,grab:0,surface:'air',dash:0,chain:[],focus:0,flow:0,fall:0,rope:null,history:[],historyHead:undefined})
}
const out={sha:JSON.parse(fs.readFileSync('proof/candidate.json')).game,walls:0,landings:0,fronts:0,grates:0}
for(let i=0;i<20;i++){
 const r=courseRoof(s,i)
 for(const p of r.city.surfaces.filter(q=>q.sky)){
  reset(p.x,p.z,p.y+.039,-5)
  step();assert.equal(s.h,0,[i,p.key,p.kind,s.h].join(' '));assert(Math.abs(s.y-p.y)<.08,[i,p.key,p.kind,s.y,p.y].join(' '))
  out.landings++
  if(p.kind==='escape')out.grates++
 }
 if(!r.core||r.core.kind!=='shaft')continue
 const p=r.core
 reset(0,p.z-p.d/2-.04,r.y+.4)
 step({up:1});assert(s.z<p.z-p.d/2);assert.equal(s.vz,0);out.fronts++
 for(const side of [-1,1]){
  const keys={up:1,[side===1?'left':'right']:1}
  reset(side*(p.w/2+.15),r.base+11,r.y+1.68,1)
  for(let j=0;j<8;j++)step(keys)
  assert.equal(s.wall,-side);assert(s.vz>6)
  step({up:1,jump:true});assert.equal(s.wall,0);assert(s.vx*side>6);assert(s.vy>5)
  reset(side*(p.w/2+.15),r.base+11,r.y+1.68,1)
  step(keys);step({up:1,[side===1?'right':'left']:1});assert(!s.wall&&s.vx*side>0)
  out.walls++
 }
}
reset(9.5,14,0,-1);s.vz=0
for(let i=0;i<110&&!s.restart;i++){step();if(!s.restart)assert(s.y>street)}
assert.equal(s.fail,'Street contact');assert.equal(s.y,street)
for(let i=0;i<60;i++)step()
assert.equal(s.mode,'loss')
console.log('PASS',out)
fs.writeFileSync('proof/v51/edges.json',JSON.stringify(out))
