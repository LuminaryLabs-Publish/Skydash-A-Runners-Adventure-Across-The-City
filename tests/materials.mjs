// Inspect the exact model bytes embedded in the candidate through the production mesh loader.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {BackSide} from 'three'
import {finishKit} from '../src/finish.mjs'
import {templates} from '../src/mesh.mjs'
const html=fs.readFileSync('index.html'),build=createHash('sha256').update(html).digest('hex')
assert.equal(build,JSON.parse(fs.readFileSync('proof/candidate.json')).game)
const pack=html.toString().match(/id="assets">([^<]+)<\/script>/)[1]
const assets={textContent:gunzipSync(Buffer.from(pack,'base64')).toString()}
globalThis.document={getElementById(k){assert.equal(k,'assets');return assets}}
const finish=finishKit(),models=templates(finish),surfaces={},counts={},icons=[],groups={}
delete globalThis.document
for(const [id,model] of Object.entries(models)){
 if(id.startsWith('ui-'))icons.push(id)
 assert.ok(model.children.length>0,id)
 for(const mesh of model.children){
  const m=mesh.material,g=mesh.geometry,hull=mesh.children.find(c=>c.userData.ink)
  assert.ok(m.isMeshStandardMaterial&&m.map&&m.normalMap&&m.aoMap&&m.roughnessMap===m.aoMap&&m.metalnessMap===m.aoMap,id)
  assert.ok(hull&&hull.material.side===BackSide&&hull.geometry===g&&hull.material.uniforms.impact===finish.impact,id)
  assert.ok(hull.material.uniforms.weight.value>0&&hull.material.uniforms.width.value>0)
  assert.equal(g.attributes.position.count,g.attributes.uv.count)
  for(const k of ['uv','hullNormal'])assert.ok(g.attributes[k].array.every(Number.isFinite),id+' '+k)
  counts[m.name]=(counts[m.name]||0)+1
  groups[id]=(groups[id]||0)+1
 }
}
for(const [kind,maps] of Object.entries(finish.surfaces)){
 const images={}
 for(const [name,map] of Object.entries(maps)){
  assert.equal(map.image.data.length,128*128*4)
  const dat=map.image.data
  const distinct=[0,1,2].map(q=>new Set(dat.filter((v,i)=>i%4===q)).size)
  assert.ok(distinct[0]>1,kind+' '+name)
  if(name!=='map')assert.ok(distinct[1]>1,kind+' '+name)
  images[name]=distinct
 }
 surfaces[kind]=images
}
assert.equal(Object.keys(groups).length,2320)
assert.equal(Object.keys(surfaces).length,5)
assert.equal(icons.length,30)
const n=Object.values(counts).reduce((a,b)=>a+b,0)
const report={build,models:Object.keys(groups).length,icons:icons.length,coatedMeshes:n,invertedHulls:n,counts,distinctChannelValues:surfaces}
fs.writeFileSync('proof/materials.json',JSON.stringify(report,null,2))
console.log('Validated',n,'mapped mesh parts and inverted hulls across 2320 models including 30 icons.',counts)
