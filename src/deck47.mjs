import * as T from 'three'

// Partition long deck triangles once so faces spanning the eye plane
// cannot project across the foreground. Interpolate original UVs and hulls.
export function partitionDeck(g,hull=false,terrace=false){
 const names=Object.keys(g.attributes),values=Object.fromEntries(names.map(n=>[n,[]]))
 const read=i=>names.flatMap(n=>{const a=g.attributes[n];return Array.from(a.array.subarray(i*a.itemSize,(i+1)*a.itemSize))})
 const z=names.slice(0,names.indexOf('position')).reduce((s,k)=>s+g.attributes[k].itemSize,0)+2
 function clip(poly,edge,d){
  const out=[]
  let a=poly.at(-1)
  for(const b of poly){
   if((a[z]-edge)*(b[z]-edge)<0){
    const f=(edge-a[z])/(b[z]-a[z])
    out.push(a.map((x,i)=>i===z?edge:x+(b[i]-x)*f))
   }
   if((b[z]-edge)*d>=0)out.push(b)
   a=b
  }
  return out
 }
 const index=[]
 function emit(poly){
  let base=values.position.length/3
  for(const v of poly){
   let j=0
   for(const k of names){const size=g.attributes[k].itemSize;values[k].push(...v.slice(j,j+size));j+=size}
  }
  for(let i=2;i<poly.length;i++)index.push(base,base+i-1,base+i)
 }
 for(let i=0;i<g.index.count;i+=3){
  let poly=[0,1,2].map(j=>read(g.index.array[i+j]))
  // The concrete and bottom lip overlap inside the slab. Exclude underside
  // and inner joints. Preserve the exterior silhouette and lane paint.
  const ys=poly.map(v=>v[1]),zs=poly.map(v=>v[2]),xs=poly.map(v=>v[0])
  const top=Math.max(...ys),bottom=Math.min(...ys)
  if(terrace&&top<-.35 && top===bottom)continue
  const edgeFace=Math.max(...zs)===Math.min(...zs)&&Math.abs(zs[0])>8.9||
    Math.max(...xs)===Math.min(...xs)&&Math.abs(xs[0])>=6.98
  if(hull&&!edgeFace)continue
  if(terrace&&bottom<-.35&&top!==bottom&&!edgeFace)continue
  for(const edge of [-6,-3,0,3,6]){
   if(poly.some(v=>v[z]<edge)&&poly.some(v=>v[z]>edge)){
    emit(clip(poly,edge,-1));poly=clip(poly,edge,1)
   }
  }
  emit(poly)
 }
 const out=new T.BufferGeometry()
 for(const k of names)out.setAttribute(k,new T.Float32BufferAttribute(values[k],g.attributes[k].itemSize))
 out.setIndex(index);out.computeBoundingBox();out.computeBoundingSphere()
 return out
}

// Reuse the same attributes for the trimmed draw. Only exclude the rear
// strip when its complete bounding box is outside the view frustum.
const cache=new WeakMap(),rear=new T.Box3()
export function trimDeck(deck,frustum){
 for(const part of [deck,deck.children[0]]){
  let pair=cache.get(part.geometry)
  if(!pair){
   const full=part.geometry,short=new T.BufferGeometry(),indices=[]
   for(const name in full.attributes)short.setAttribute(name,full.attributes[name])
   const a=full.index.array,z=full.attributes.position
   for(let i=0;i<a.length;i+=3)if(Math.min(z.getZ(a[i]),z.getZ(a[i+1]),z.getZ(a[i+2]))<6)indices.push(a[i],a[i+1],a[i+2])
   short.setIndex(indices);short.boundingSphere=full.boundingSphere;short.boundingBox=full.boundingBox
   pair={full,short};cache.set(full,pair);cache.set(short,pair)
  }
  rear.copy(pair.full.boundingBox);rear.min.z=6
  rear.applyMatrix4(part.matrixWorld).expandByScalar(.03)
  part.geometry=frustum.intersectsBox(rear)?pair.full:pair.short
 }
}
