// Check conservative rejection against exact triangle winding, independent of
// bucket membership. Check every welded vertex against the original ink input.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import * as T from 'three'
import {finishKit} from '../src/finish.mjs'
import {templates} from '../src/mesh.mjs'
import {viewCuts} from '../src/visibility.mjs'
import {historyAt,writeSample} from '../src/history.mjs'
import {shiftDriver,summarize} from '../src/profile.mjs'
import {makeRun} from '../src/sim.mjs'
const html=fs.readFileSync('index.html','utf8')
const unpack=id=>gunzipSync(Buffer.from(html.split('id="'+id+'">')[1].split('<')[0],'base64')).toString()
const assets={textContent:unpack('assets')}
globalThis.document={getElementById:()=>assets}
const models=templates(finishKit()),pack=JSON.parse(unpack('mobilePack'))
delete globalThis.document
const cuts=viewCuts(models,pack)
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),point=new T.Vector3()
const world=new T.Matrix4().makeScale(-1.5,.95,1.2)
let inputs=0,rejected=0,hulls=0,nodes=0
for(const model of Object.values(models)){
 for(const part of model.children){
  const g=part.geometry,line=part.children[0].geometry,src=g.index.array
  nodes++
  assert.equal(src.length,line.index.count)
  for(let i=0;i<src.length;i++){
   const orig=src[i],weld=line.index.array[i]
   if(orig===weld)continue
   for(const k of ['position','hullNormal']){
    const attr=g.attributes[k]
    if(!a.fromBufferAttribute(attr,orig).equals(b.fromBufferAttribute(attr,weld)))throw Error('Ink mismatch '+k)
   }
   hulls++
  }
  const position=g.attributes.position
  for(let i=0;i<8;i++){
   const local=new T.Vector3(i&1?42:-42,i&2?45:-45,i&4?44:-44)
   const eye=local.clone().applyMatrix4(world)
   assert.equal(cuts.select(g,eye,world,true),g)
   const reduced=cuts.select(g,eye,world,false).index.array
   let k=0
   for(let j=0;j<src.length;j+=3){
    inputs++
    if(src[j]===reduced[k]&&src[j+1]===reduced[k+1]&&src[j+2]===reduced[k+2]){k+=3;continue}
    rejected++
    a.fromBufferAttribute(position,src[j]);b.fromBufferAttribute(position,src[j+1]);c.fromBufferAttribute(position,src[j+2])
    if(b.sub(a).cross(c.sub(a)).dot(point.copy(local).sub(a))>=0)throw Error('Visible triangle removed')
   }
   assert.equal(k,reduced.length)
  }
 }
}
assert.equal(nodes,2871);assert.ok(hulls>100000&&rejected>300000)
const s={history:[]}
for(let i=0;i<2600;i++){s.dist=i;writeSample(s)}
assert.equal(s.history.length,850)
for(let i=0;i<850;i++)assert.equal(historyAt(s,i).dist,2599-i)
assert.equal(historyAt(s,850),undefined)
assert.equal(summarize([1000/60,1000/60,1000/30]).estimatedMissed60Hz,1)
assert.equal(summarize(Array(120).fill(1000/60)).fps,60)
const route=JSON.parse(fs.readFileSync('proof/routes.json'))[0]
assert.deepEqual(JSON.parse(fs.readFileSync('src/shift-inputs.json')),route.moves)
for(const hz of [7,60,90,120]){
 const run=makeRun(0,'shift',undefined,shiftDriver())
 for(let i=0;i<=300*hz&&!run.s.ended;i++)run.frame(1/hz)
 assert.equal(run.s.mode,'win')
 for(const name of ['safe','xp','score','crashes'])assert.equal(run.s[name],route.outcome[name])
}
const result={build:createHash('sha256').update(html).digest('hex'),models:Object.keys(models).length,nodes,weldedCorners:hulls,triangleChecks:inputs,rejected,frontFacesRemoved:0,historyWraps:3,benchmarkHz:[7,60,90,120]}
fs.mkdirSync('proof/v31',{recursive:true})
fs.writeFileSync('proof/v31/geometry.json',JSON.stringify(result,null,2)+'\n')
console.log('PASS',result)
