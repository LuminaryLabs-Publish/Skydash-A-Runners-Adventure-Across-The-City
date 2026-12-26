import assert from 'node:assert/strict'
import * as THREE from 'three'
import fs from 'node:fs'
import {fresh,neutral,advance,roof,ground,supported,trainStep,followers,sweeper,shuttle} from '../src/rules.mjs'
import {danger,contact,playerHazard,blasts,destroy,names,prize} from '../src/hazards.mjs'
import {makeEffects,recipes,limits} from '../src/effects.mjs'
import courses from '../src/encounters.json' with {type:'json'}
const game=JSON.parse(fs.readFileSync('proof/candidate.json')).game
const cases=[],test=(name,fn)=>{fn();cases.push(name);console.log('PASS',name)}
const actor=(r,x,z)=>({x,z:r.base+z,y:ground(r.base+z),dist:2,h:0,skin:2,angle:0,vz:0})
function member(s,p){
 s.dist=3.52;s.history=[p];s.chain=[{key:104,skin:2}];s.taken.add(104)
}
const seen=new Set(),models=new Set()
test('All 100 layouts have a passable side, synchronized contact, a valid variant and a clear jump',()=>{
 for(const [j,c] of courses.entries()){
  const s=fresh(),r=roof(j)
  s.active=3600*Math.floor(j/20)
  s.tick=Math.round(c.period*1.61)-c.offset
  const q=danger(s,r)
  assert.equal(q.course,c.id);assert.ok(q.hot)
  assert.ok(fs.existsSync('kit/models/'+q.id+'.glb'));models.add(q.id)
  const p=actor(r,q.x,c.at)
  assert.ok(contact(q,p));assert.equal(contact(q,{...p,h:4}),'')
  const lane=-Math.sign(q.x)*2.52
  assert.ok(supported(s,r,lane,p.z)&&!contact(q,{...p,x:lane}))
  assert.equal(contact(q,{...p,wall:1}),'')
  if(['debris','steam','drone','electric'].includes(q.kind)){
   s.tick=Math.round(c.period*1.36)-c.offset
   assert.ok(danger(s,r).warn);assert.equal(contact(danger(s,r),p),'')
  }
 }
 assert.equal(models.size,30)
})
test('Each equipped kit faces the ten new hazards as leader and as an individual follower',()=>{
 for(let kit=0;kit<5;kit++)for(const kind in names){
  const j=courses.findIndex(q=>q.kind===kind),c=courses[j],r=roof(j),s=fresh(kit)
  s.active=3600*Math.floor(j/20);s.tick=Math.round(c.period*1.61)-c.offset
  const q=danger(s,r),p=actor(r,q.x,c.at)
  member(s,p);s.z=p.z+3;s.x=-4
  trainStep(s,0)
  if(['slick','fan'].includes(kind)){
   assert.ok(s.chain[0].stumble);assert.ok(followers(s)[0].stumble)
   for(let i=0;i<14;i++){s.tick++;trainStep(s,0)}
   assert.equal(s.chain[0].stumble,0)
  }else{
   assert.equal(s.stranded.size,1,kind);assert.equal(s.chain.length,0)
   const point=s.stranded.get(104);assert.ok(supported(s,r,point.x,point.z))
   assert.ok(!s.restart&&s.mode==='play')
   s.tick+=50;Object.assign(s,{x:point.x,z:point.z,y:point.y})
   trainStep(s,0);assert.equal(s.stranded.size,0);assert.equal(s.chain.length,1);assert.equal(s.stats.returns,1)
   const xp=s.xp;prize(s,'return104',75,'Comeback');assert.equal(s.xp,xp)
  }
  const lead=fresh(kit);lead.tick=s.tick
  Object.assign(lead,{x:q.x,y:q.base,z:q.z,vz:2})
  playerHazard(lead,q,q.z-.1);assert.equal(lead.stats.impacts,1,kind)
  playerHazard(lead,q,q.z);assert.equal(lead.stats.impacts,1)
  if(kind==='crane')assert.equal(contact(q,{...p,duck:1}),'')
  if(kind==='glass')assert.equal(contact(q,{...p,dash:1}),'shatter')
  seen.add(kind)
 }
})
test('A second barrel detonates at tick 12 only, with a single reward and no damage from an equipped pulse',()=>{
 const s=fresh(4);s.tick=104
 const q={key:1,kind:'barrel',age:-1,x:0,z:0,base:0}
 destroy(s,q,true);destroy(s,q,true);assert.equal(s.blasts.length,1)
 for(let i=1;i<=32;i++){s.tick++;blasts(s);assert.equal(s.stats.blasts,i<12?1:2)}
 assert.equal(s.score,600);assert.equal(s.blasts.length,0)
})
test('Nine original hazards still stop, interrupt or separate an affected member',()=>{
 for(const k of ['hurdle','slide','vault','sweeper','fracture','gap','bridge','shuttle','train']){
  for(let kit=0;kit<5;kit++){
   const s=fresh(kit),r=roof(({slide:1,vault:2,bridge:2,shuttle:3,fracture:1})[k]||0)
   s.tick=30;s.active=3601;s.time=.5;s.z=1
   const p=actor(r,0,14)
   if(k==='sweeper'){p.z=r.base+22;p.x=sweeper(s,r)}
   if(k==='fracture'){p.x=r.side*5;s.broken.set(r.i,-1)}
   if(k==='gap'||k==='bridge'||k==='shuttle'){p.z=r.base+31;p.x=k==='gap'?0:k==='bridge'?4:-Math.sign(shuttle(s,r))*4}
   if(k==='train'){p.x=0;p.z=s.z}
   member(s,p)
   if(k==='train'){advance(s,1/60,neutral());assert.equal(s.fail,'Train collision')}
   else for(let i=0;i<7;i++){s.tick++;trainStep(s,0)}
   if(k==='vault')assert.ok(s.chain[0].stumble)
   else assert.equal(s.stranded.size,1,k)
  }
  seen.add(k)
 }
 assert.equal(seen.size,19)
})
test('Off-camera member 36 can fall independently and rejoin on a safe roof',()=>{
 const s=fresh()
 s.tick=10;s.z=90;s.dist=90;s.chain=Array.from({length:36},(_,key)=>({key,skin:1}))
 s.history=Array.from({length:900},(_,i)=>({...actor(roof(1),0,6),dist:90-i*.1,h:4}))
 for(const p of s.history)if(p.dist<35.38){p.h=0;p.z=31}
 for(let j=0;j<6;j++)trainStep(s,0)
 assert.equal(s.chain.length,35);assert.equal(s.stranded.size,1)
 assert.ok(s.stranded.get(35).z<29)
})
test('200 nonempty presets respect all three pool ceilings, reduced motion clears the stream',()=>{
 const fx=makeEffects(new THREE.Scene()),all=Object.values(recipes).flat()
 assert.equal(all.length,200);assert.equal(new Set(all.map(q=>q.id)).size,200)
 const shots=all.map(q=>({q,x:0,y:0,z:0,t:0,scale:1}))
 for(const q of all){assert.ok(q.tracks.length>0);assert.ok(q.tracks.every(a=>a.length===9&&a.every(Number.isFinite)))}
 for(let i=0;i<3;i++){
  const m=fx.sample(Array(4).fill(shots).flat(),.045,i)
  assert.ok(m.n===limits[i]&&m.denied&&m.calls<=[6,10,16][i])
  const off=fx.frame(fresh(),[],i,false,[],'#fff')
  assert.ok(off.n===0&&off.calls===0)
 }
})
fs.mkdirSync('proof/v2',{recursive:true})
fs.writeFileSync('proof/v2/contact.json',JSON.stringify({game,cases,hazards:[...seen],kits:5,layouts:courses.length,models:models.size,limits},null,2))
