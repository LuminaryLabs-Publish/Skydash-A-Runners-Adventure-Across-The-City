import assert from 'node:assert/strict'
import {makeRun} from '../../src/sim.mjs'
import {fresh,pause} from '../../src/rules.mjs'
import {selectExit,drink,routeChoice} from '../../src/city-state.mjs'
import {hydrateRun,freezeRun} from '../../src/city-save.mjs'
import {equip} from '../../src/powers.mjs'
import {cutDepth} from '../../src/sight.mjs'
import {rescueCue} from '../../src/rescue-cue.mjs'
const rig=(mode='city')=>makeRun(0,mode)
for(const mode of ['city','endless','shift','escape','daily']){
 const a=rig(mode),s=a.s
 for(let i=0;i<5;i++){
  a.input.swap=i;a.input.unlockedXP=0;a.frame(1/60)
  assert.equal(s.kit,s.endless?i:0)
 }
 s.cd=125
 assert(equip(s,1,9999));assert.equal(s.cd,125)
 s.doubleSpent=true;assert(!equip(s,2,9999))
 s.doubleSpent=false;s.rope={};assert(!equip(s,3,9999))
}
for(let exit=0;exit<4;exit++){
 const a=rig(),s=a.s
 for(let n=0;n<55;n++)a.frame(1/60)
 const active=s.active;pause(s);s.cd=69
 assert(!drink(s));s.town.water=true;assert(drink(s));s.cd=80;assert(!drink(s))
 assert(selectExit(s,exit))
 a.frame(5);assert.equal(s.active,active);assert.equal(s.cd,80)
 const copy=()=>JSON.parse(JSON.stringify(freezeRun(s)))
 const bad=copy();bad.town.preferred=99;assert(!hydrateRun(bad))
 const {s:k}=makeRun(0,'city',undefined,undefined,{resume:hydrateRun(copy()),memory:s.town.memory})
 assert.equal(k.active,active);assert.equal(k.town.preferred,exit===3?null:exit)
 const next=k.town.exits[exit===3?1:exit]
 k.z=668;k.x=0;k.score=321;k.link=2;k.chain=[];k.town.walk=[]
 const turn=()=>routeChoice(k,{},()=>fresh(k.kit,'city'))
 turn();k.z=679;turn()
 assert.equal(k.town.node,next);assert.equal(k.town.preferred,null)
 assert.equal(k.score,321);assert.equal(k.link,2);assert.equal(k.cd,80)
}
const eye={x:0,z:-10},tower={x:0,z:13,d:4,w:4,slope:0}
assert.equal(cutDepth(tower,20,eye,0),20)
assert(cutDepth({...tower,x:7},20,eye,0)<11)
let last=20
for(let i=0;i<=500;i++){
 const n=cutDepth({...tower,x:i/100},20,eye,0)
 assert(n<=last&&last-n<.15);last=n
}
const {s}=rig()
s.ttl=0;s.stranded.set(1,{x:s.x,z:s.z+3,y:s.y})
assert.match(rescueCue(s),/AHEAD/);s.z+=6;assert.match(rescueCue(s),/BACK/)
console.log('5 modes, swaps, water, saves, 4 turn choices, 501 sightline samples and recovery prompts passed')
