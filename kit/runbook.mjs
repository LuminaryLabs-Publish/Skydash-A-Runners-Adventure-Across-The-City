import {registerCircuit} from './circuit.mjs'
// Compile once. Never resolve a producer inside a gameplay tick.
import {createFactoryService,parseProducerDocument} from './Engine/src/core-domains/factory/services.js'
import {fileURLToPath} from 'node:url'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const hash=s=>createHash('sha256').update(s).digest('hex')
const root=fileURLToPath(new URL('../',import.meta.url))
const profiles=['Motion','Rescue','Lens','Performance','DistrictArt']
export async function compile(write=true){
 const operations=new Map(),inputs={}
 function read(name){
  const path='kit/'+name+'.nexus',raw=fs.readFileSync(root+path,'utf8')
  inputs[path]=hash(raw)
  return parseProducerDocument(raw)
 }
 for(const name of profiles){
  const doc=read(name),id='skydash-bind-'+name.toLowerCase()
  assert.equal(doc.id,'skydash-'+name.toLowerCase())
  operations.set(doc.id,doc)
  operations.set(id,{id,version:'1',inputs:doc.inputs,outputs:doc.outputs,fingerprint:inputs['kit/'+name+'.nexus'],
   execute({state}){assert(!Object.hasOwn(state,name));return {state:{...state,[name]:doc.profile}}}})
 }
 inputs['kit/circuit.mjs']=hash(fs.readFileSync(root+'kit/circuit.mjs'))
 registerCircuit(operations,read,inputs)
 const job=createFactoryService(id=>operations.get(id)).open(read('Skydash'))
 const {outputs:{state},receipt}=await job.produce({state:{}})
 const {Motion:m,Rescue:r,Lens:l,Performance:p,DistrictArt:d}=state
 assert.deepEqual(Object.keys(state).sort(),[...profiles,'Circuit'].sort())
 for(const v of [m.gravity,m.speed,m.jump,m.spacing,l.follow,p.poses.reach])assert(Number.isFinite(v)&&v>0)
 assert(m.triggerHeight>0&&Number.isInteger(m.brace)&&m.brace>0&&m.brace<60)
 assert(r.skills.length===5&&r.skills.every(x=>x[2]>0)&&r.projects.length===5&&r.boroughs.length===10)
 assert(r.stops.length*r.boroughs.length===60&&r.tasks.length===4&&r.taskTargets.length===r.tasks.length)
 assert(r.taskTargets.every(n=>Number.isInteger(n)&&n>0)&&r.wardTicks>0&&r.finishTicks>=r.wardTicks)
 assert.deepEqual(r.hubs,[0,4,8,12,16,19],'Shelter identity is persistent')
 assert(l.rest>=35&&l.rest<=l.jog&&l.jog<l.run&&l.run<=l.burst&&l.burst<105)
 assert(d.wardSky.length===10&&Object.keys(p.cues).length>10)
 if(d.frontages){
  assert.equal(d.frontages.length,r.boroughs.length)
  assert.equal(new Set(d.frontages.map(x=>x.crown)).size,10)
  for(const {base,glass,lit,haze} of d.frontages)
   for(const color of [base,glass,lit,haze])assert(Number.isInteger(color)&&color>=0&&color<=0xffffff)
 }
 assert(l.near>0&&l.near<2&&l.far>=120)
 const data=JSON.stringify(state)+'\n'
 const stamp={inputs,compiler:hash(fs.readFileSync(import.meta.filename)),receipt,output:hash(data)}
 if(write){
  fs.writeFileSync(root+'src/runbook.json',data)
  fs.writeFileSync(root+'kit/runbook-receipt.json',JSON.stringify(stamp,null,2)+'\n')
 }
 return {state,stamp}
}
if(process.argv[1]===import.meta.filename)await compile()
