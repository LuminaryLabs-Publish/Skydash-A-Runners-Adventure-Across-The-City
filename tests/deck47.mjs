import * as T from 'three'
import assert from 'node:assert/strict'
import {partitionDeck} from '../src/deck47.mjs'
function area(g){
 const t=new T.Triangle()
 let a=0
 for(let i=0;i<g.index.count;i+=3){
  t.setFromAttributeAndIndices(g.attributes.position,...g.index.array.slice(i,i+3))
  a+=t.getArea()
 }
 return a
}
for(const dim of [[14,.458,10],[10.35,.458,8],[.11,.05,12]]){
 const g=new T.BoxGeometry(...dim).translate(0,-.233,2.45)
 const h=partitionDeck(g,false)
 for(let i=0;i<h.index.count;i+=3){const a=[0,1,2].map(j=>h.attributes.position.getZ(h.index.array[i+j]));assert(Math.max(...a)-Math.min(...a)<=3.01)}
 assert(Math.abs(area(g)-area(h))<.0001)
 g.computeBoundingBox();assert(h.boundingBox.equals(g.boundingBox))
 for(const a of Object.values(h.attributes))assert(a.array.every(Number.isFinite))
}
console.log('Deck area and bounds preserved')
