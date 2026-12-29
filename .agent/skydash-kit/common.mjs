import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve,relative} from 'node:path'
import assert from 'node:assert/strict'
export const root=resolve(import.meta.dirname,'../..'),kit='.agent/skydash-kit',reports=kit+'/reports'
export const file=p=>resolve(root,p),read=p=>fs.readFileSync(file(p)),json=p=>JSON.parse(read(p))
export const digest=v=>createHash('sha256').update(v).digest('hex'),hash=p=>digest(read(p))
export function write(p,v){
 const f=file(p),tmp=f+'.'+process.pid+'.tmp'
 fs.writeFileSync(tmp,typeof v==='string'?v:JSON.stringify(v,null,2)+'\n')
 fs.renameSync(tmp,f)
}
export const spine=()=>json(kit+'/spine.json')
export function mark(phase,state,details){
 const current=spine()
 const p=current.v53.phases[phase-1]
 assert.equal(phase,p.phase)
 Object.assign(p,{state,...details})
 write(kit+'/spine.json',current)
}
export function fingerprint(names){return Object.fromEntries(names.map(f=>[f,hash(f)]))}
export const walk=p=>fs.readdirSync(file(p),{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).map(x=>relative(root,resolve(x.parentPath,x.name))).sort()
export const designInputs=()=>fingerprint(['kit/Flightline.nexus','kit/Downtown.nexus','kit/WallRuns.nexus','kit/Towers.nexus','kit/parcours.mjs','kit/Engine/pinned-source.json',kit+'/city-generator/generate.mjs',kit+'/city-generator/options.json'])
export function assertInputs(atlas=json('src/wards.json')){
 const receipt=json('kit/wards-receipt.json')
 assert.deepEqual(designInputs(),receipt.inputs,'Generation inputs changed. Run npm run kit -- pilot and then expand.')
 assert.equal(hash('src/wards.json'),receipt.sha256)
 assert([1,60].includes(atlas.wards.length)&&atlas.wards.length===receipt.count)
 assert.equal(atlas.wards[0].length,20)
 return receipt
}
