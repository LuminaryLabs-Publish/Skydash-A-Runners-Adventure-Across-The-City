// Check all four texture rows at their boundaries and every fallback mode without a renderer.
import * as T from 'three'
import assert from 'node:assert/strict'
import {boxStreams} from '../../src/box-stream.mjs'
const scene=new T.Scene(),unit=new T.BoxGeometry(),capacity=4096
const bind=boxStreams(scene,unit,capacity)
const make=()=>new T.ShaderMaterial({vertexShader:'void main(){gl_Position=vec4(position,1.);}'})
const solid=new T.InstancedMesh(unit,make(),capacity),line=new T.InstancedMesh(unit,make(),capacity)
scene.add(solid,line)
const flush=bind({solid,line,capacity},solid.material)
const [fill,ink]=scene.children.slice(2)
assert.equal(fill.material.uniforms.boxRecords,ink.material.uniforms.boxRecords)
const matrix=new T.Matrix4(),colour=new T.Color()
for(let i=0;i<capacity;i++){
 matrix.set(1+i*.0003,0,.045,i,0,.592,0,-i,0,0,2.13,i+.912,0,0,0,1)
 solid.setMatrixAt(i,matrix)
 solid.setColorAt(i,colour.setRGB(i/4096,.13,.947))
}
let prior=0,records=null
for(const n of [0,1,127,128,129,224,511,512,513,1780,3701,4096,130,0,11]){
 line.count=solid.count=n
 line.visible=solid.visible=!!n
 flush(false)
 assert.equal(fill.visible,!!n)
 assert.equal(ink.visible,!!n)
 assert(!solid.visible&&!line.visible)
 if(!n)continue
 assert.equal(fill.geometry.drawRange.count,n*36)
 assert.equal(ink.geometry.drawRange.count,n*36)
 assert.equal(ink.geometry.index,fill.geometry.index)
 const t=fill.material.uniforms.boxRecords.value
 if(n<=prior)assert.equal(t,records)
 records=t;prior=t.image.width*t.image.height/4
 assert(prior>=n&&prior<=capacity)
 for(const i of new Set([0,n-1,Math.min(128,n-1),Math.min(255,n-1)])){
  const packed=t.image.data.slice(16*i,16*(i+1))
  assert.deepEqual([packed[3],packed[7],packed[11]],Array.from(solid.instanceColor.array.slice(3*i,3*i+3)))
  packed[3]=packed[7]=packed[11]=0
  assert.deepEqual(packed,solid.instanceMatrix.array.slice(i*16,i*16+16))
  for(const k in unit.attributes){
   const src=unit.attributes[k].array
   assert.deepEqual(Array.from(fill.geometry.attributes[k].array.slice(src.length*i,src.length*(i+1))),Array.from(src))
  }
  assert.deepEqual(Array.from(fill.geometry.index.array.slice(i*36,(i+1)*36)),Array.from(unit.index.array,j=>j+24*i))
 }
 line.visible=solid.visible=true
 flush(true)
 assert(solid.visible&&line.visible&&!fill.visible&&!ink.visible)
}
assert.throws(()=>bind({solid,capacity:capacity+1},solid.material))
console.log('PASS · Full cube attributes and face order, lossless transform/color packing, 4096 slots, growth, reuse, zero count, shadow fallback and limits')
