// Exhaust all Living City addresses using production placement and real GLB bounds.
// Headless 2D stubs only support text metrics. Visual sign inspection is separate.
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import * as T from 'three'
import {templates} from '../src/mesh.mjs'
import {makeRun} from './legacy50.mjs'
import {courseRoof} from '../src/rules.mjs'
import {cityDetail} from '../src/city-detail.mjs'
import {cityBlock,surfaceModel,visualLength} from '../src/city-view.mjs'
import {avenue} from '../src/avenues.mjs'
import {panelSet} from '../src/precinct.mjs'
import {passingRoom,crewRelief} from '../src/batches.mjs'
import {cueFor,routeInk} from '../src/art-direction.mjs'
const json=p=>JSON.parse(fs.readFileSync(p))
const pack=fs.readFileSync('index.html','utf8').split('id="assets">')[1].split('<')[0]
const asset={textContent:gunzipSync(Buffer.from(pack,'base64')).toString()}
globalThis.document={getElementById:()=>asset,createElement(){return {getContext:()=>({fillRect(){},fillText(){}})}}}
const models=templates({prepare(){}})
const all=Object.values(json('kit/avenues-receipt.json').outputs.state).flatMap(s=>Object.keys(s.files))
const uses=Object.fromEntries(all.map(id=>[id,0]))
let sites=0,checks=0,origins=0,distinct=0
const faces=new Map()
let lowerBraceOverhangs=0
for(let node=0;node<60;node++){
 const {s}=makeRun(0,'city',undefined,undefined,{node})
 const wall=[null,null]
 for(let i=0;i<20;i++){
  const r=courseRoof(s,i),g=new T.Group()
  g.userData.facades=[]
  const seen=[]
  const put=(g,id)=>{
   assert(models[id],id)
   if(id in uses)uses[id]++
   const o=new T.Group();o.name=id
   const part=models[id].children[0].clone(false);o.add(part);g.add(o)
   return o
  }
  const place=(id,x,z,y,k=1,rot=0)=>{
   const o=put(g,id);o.position.set(x,y,-z);o.rotation.y=rot;o.scale.setScalar(k)
   assert(o.position.toArray().every(Number.isFinite),id)
   return o
  }
  const before=JSON.stringify(r.city.surfaces)
  const block=cityDetail(s,r,g,place,()=>new T.Object3D())
  for(const side of [-1,1]){
   const w=+(side>0),a=avenue(node,i,side)
   if(panelSet(node,i,side)){
    const x=place(a.wall,7.12*side,13.12,r.y+4.11,1,-side*Math.PI/2)
    const bounds=new T.Box3().setFromObject(x)
    assert(side===1?bounds.min.x>6.44:bounds.max.x< -6.44)
    assert.notEqual(a.wall,wall[w]);wall[w]=a.wall;distinct++
   }else{
    // A standard wall actually occupies this address. Include it when
    // testing adjacent placement rather than skipping to the next canopy.
    assert.notEqual(wall[w],'standard');wall[w]='standard'
   }
  }
  cityBlock(s,r,g,(g,id)=>{const o=put(g,id);seen.push(o);return o})
  let k=0
  for(const p of r.city.surfaces){
   const o=seen[k++];assert.equal(o.name,surfaceModel(p,node)[0])
   if(p.kind==='roof'&&!p.index)k++
   if(p.kind==='passage'&&(p.index===0||p.index===3))assert.equal(seen[k++].name,'arrow')
   if(p.kind==='bridge'){
    const box=new T.Box3().setFromObject(o),loss=p.d-visualLength(p)
    assert(Math.abs(loss-.024)<1e-8)
    // Diagonal braces can extend below and past the nominal GLB. Test the
    // actual end-cap vertices in world space, then bound those lower braces.
    const geom=o.children[0].geometry,pts=geom.attributes.position
    let min=Infinity,max=-Infinity
    for(let v=0;v<pts.count;v++){
     const z=pts.getZ(v)
     if(Math.abs(z)>2.50001){assert(pts.getY(v)<-.34);lowerBraceOverhangs++}
     if(Math.abs(Math.abs(z)-2.5)>.00001)continue
     const pt=new T.Vector3().fromBufferAttribute(pts,v).applyMatrix4(o.children[0].matrixWorld)
     min=Math.min(min,-pt.z);max=Math.max(max,-pt.z)
    }
    assert(Math.abs(min-(p.z-.5*p.d)-.012)<.00002)
    assert(Math.abs(max-(p.z+.5*p.d)+.012)<.00002)
    if(!p.index){assert(Math.abs(min-r.base-.012)<.00002);origins++}
    if(!faces.has(o.name))faces.set(o.name,Math.round(1e5*(box.max.y-p.y))/1e5)
    checks++
   }
  }
  assert.equal(JSON.stringify(r.city.surfaces),before)
  block?.dispose?.();sites++
 }
}
const missing=all.filter(id=>!uses[id]);assert.deepEqual(missing,[])
assert.equal(sites,1200);assert.equal(checks,4800);assert.equal(origins,2400)
const line=Array.from({length:11},(_,i)=>({x:0,z:14-i*.4,h:0,angle:0}))
const motion=makeRun().s.presentation.poses,base=crewRelief(line,0,0,motion)
assert(Math.abs(passingRoom(line,0,0,motion))>Math.abs(base))
for(const flag of ['grab','ride','rope','wall','duck','stumble']){
 line[0][flag]=1
 assert.equal(passingRoom(line,0,0,motion),crewRelief(line,0,0,motion))
 delete line[0][flag]
}
for(const [id,mat,role] of [['hurdle','ff5635','jump'],['slide','7c45df','slide'],['marker','ffca32','rescue'],['gate','b3ff45','shelter'],['arrow','fff5d8','route'],['sweeper','ff5635','moving']])assert.equal(cueFor(id+'-0',mat),role)
assert.equal(new Set(Object.values(routeInk)).size,Object.keys(routeInk).length)
const r={build:json('proof/candidate.json').game,sites,checks,origins,lowerBraceOverhangs,distinctWallPlacements:distinct,models:all.length,uses,topAboveContact:Object.fromEntries(faces)}
fs.writeFileSync('proof/v45/placement.json',JSON.stringify(r,null,2))
console.log('PASS',sites,'addresses,',checks,'bridge transforms,',all.length,'new assets, zero missing')

