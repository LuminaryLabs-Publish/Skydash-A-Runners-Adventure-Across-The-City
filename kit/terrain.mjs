// Each authored plate enters the same public ground-query interface as its
// centre deck. Check both edges, the split and the approach for every recipe.
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
process.chdir(import.meta.dirname)
const root=path.resolve(process.env.NEXUS_ROOT||'../../nexus007')
const ref=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim()
assert.equal(ref,'a671e5427b605448f72f4fadd4411ea7d4c13abf')
execFileSync('git',['diff','--exit-code','HEAD','--','src','package.json'],{cwd:root})
const read=p=>JSON.parse(fs.readFileSync(p)),sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const pkg=read(root+'/package.json')
const use=k=>import(pathToFileURL(path.resolve(root,pkg.exports[k])))
const {createEngine}=await use('.'),p=await use('./domains/physics')
const {n}=createEngine({kits:['Contracts','Body','Shape','Material','Collider','Detection','Queries'].flatMap(k=>p['createPhysics'+k+'Domain']())})
const inputs={}
for(const f of ['terrain.mjs','districts.py','build.mjs','city.py','model.py','City.nexus','Terrain.nexus','Vehicles.nexus','Characters.nexus','Architecture.nexus','factories/traversal.nexus','factories/fleet.nexus','factories/rigging.nexus','factories/facades.nexus','factories/gear.nexus'])inputs[f]=sha(f)
const rows=read('factories/traversal.nexus').recipes
assert.equal(rows.length,50)
const plate=(id,x,z,w,d,y)=>({id,shape:{type:'box',id,halfExtents:[w/2,.25,d/2]},pose:{position:[x,y-.25,z]}})
let probes=0
for(const t of rows){
 assert.deepEqual(t.entry,[0,0]);assert.deepEqual(t.exit,[0,34])
 assert.ok(t.edge>3.35&&t.edge+t.width<7&&t.height<5.1)
 for(const side of [-1,1])for(const dy of t.kind==='timed'?[-.65,.65]:[0]){
  const y=t.height+dy
  const scene=[plate('entry',0,5,14,10,0),plate('spine',-side*1.825,14,10.35,8,0),plate('high',side*(t.edge+t.width/2),14,t.width,8,y),plate('rejoin',0,23.5,14,11,0)]
  for(const [x,z,h] of [[0,.1,0],[0,14,0],[0,28,0],[5.3,14,y],[3.55,14,null],[t.edge+.05,11,y],[t.edge+t.width-.05,17,y]]){
   const hit=n.physicsGroundQuery.query(scene,{origin:[side*x,8,z],maxDistance:9})
   assert(h===null?!hit:hit&&Math.abs(hit.point[1]-h)<1e-5,t.id)
   probes++
  }
 }
}
fs.writeFileSync('../src/terrain.json',JSON.stringify(rows)+'\n')
fs.writeFileSync('terrain-receipt.json',JSON.stringify({ref,inputs,probes,sha256:sha('../src/terrain.json')},null,2)+'\n')
console.log('Nexus ground queries',probes)
