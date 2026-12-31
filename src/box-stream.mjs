import * as T from 'three'

// ANGLE can dispatch a 12-triangle box separately for every instance.
// Reuse a single indexed template across the city, crew and ink passes.
// The input remains a stock InstancedMesh so shadow passes keep that path.
export function boxStreams(scene,unit,limit){
 const vertices=unit.attributes.position.count,step=unit.index.count
 const attrs={}
 for(const [key,attr] of Object.entries(unit.attributes)){
  const src=attr.array
  // Unit cube UVs and face normals contain only -1, 0 and 1.
  const ArrayType=key==='normal'||key==='uv'?Int8Array:Float32Array
  const array=new ArrayType(src.length*limit)
  for(let i=0;i<limit;i++)array.set(src,i*src.length)
  attrs[key]=new T.BufferAttribute(array,attr.itemSize)
 }
 const indices=new Uint32Array(step*limit),base=unit.index.array
 for(let i=0;i<limit;i++)for(let j=0;j<step;j++)indices[step*i+j]=i*vertices+base[j]
 const index=new T.BufferAttribute(indices,1)
 // Pad neither the face list nor the draw range. Keep even grazing faces
 // in their original order so fine lettering, rails and cutaways rasterize identically.
 function bind(source,base,records){
  const g=new T.BufferGeometry()
  for(const [k,a] of Object.entries(attrs))g.setAttribute(k,a)
  g.setIndex(index)
  const material=base.clone()
  material.uniforms={...base.uniforms,boxRecords:records}
  // The final affine row is always 0,0,0,1. Store linear RGB in the three
  // zeros and restore that row before running the existing vertex shader.
  if(!base.vertexShader.includes('void main(){'))throw Error('Missing box shader entry')
  material.vertexShader='#define USE_INSTANCING_COLOR\n#define USE_INSTANCING\nuniform highp sampler2D boxRecords;\n'+base.vertexShader.replace('void main(){',`void main(){
   int slot=gl_VertexID / ${vertices};
   ivec2 addr=ivec2((slot%128)*4,slot/128);
   vec4 a0=texelFetch(boxRecords,addr,0);
   vec4 a1=texelFetch(boxRecords,addr+ivec2(1,0),0);
   vec4 a2=texelFetch(boxRecords,addr+ivec2(2,0),0);
   vec4 a3=texelFetch(boxRecords,addr+ivec2(3,0),0);
   mat4 instanceMatrix=mat4(vec4(a0.xyz,0.),vec4(a1.xyz,0.),vec4(a2.xyz,0.),a3);
   vec3 instanceColor=vec3(a0.w,a1.w,a2.w);`)
  const mesh=new T.Mesh(g,material)
  mesh.renderOrder=source.renderOrder;mesh.receiveShadow=source.receiveShadow
  mesh.frustumCulled=false;mesh.visible=false;mesh.onBeforeRender=source.onBeforeRender
  scene.add(mesh)
  return mesh
 }
 function show(mesh,source,n){
  // Match the original depth sort key. No recomputation of every vertex.
  if(!source.boundingSphere)source.computeBoundingSphere()
  mesh.geometry.boundingSphere=source.boundingSphere
  mesh.geometry.setDrawRange(0,n*step)
  source.visible=false
 }
 return function stream({solid,line,capacity},material){
  if(capacity>limit)throw Error('Box stream exceeds shared template')
  const records={value:null}
  const mesh=bind(solid,material,records)
  const outline=line?bind(line,line.material,records):null
  let data,slots=0
  return shadows=>{
   const n=solid.count
   mesh.visible=n>0&&!(shadows&&line)
   if(outline)outline.visible=mesh.visible
   if(!mesh.visible)return
   if(n>slots){
    slots=Math.min(Math.ceil(capacity/128)*128,Math.max(128,T.MathUtils.ceilPowerOfTwo(n)))
    data=new Float32Array(slots*16)
    records.value?.dispose()
    records.value=new T.DataTexture(data,512,slots/128,T.RGBAFormat,T.FloatType)
   }
   const m=solid.instanceMatrix.array,c=solid.instanceColor.array
   data.set(m.subarray(0,n*16))
   for(let i=0;i<n;i++){
    const p=i*16,q=i*3
    data[p+3]=c[q];data[p+7]=c[q+1];data[p+11]=c[q+2]
   }
   records.value.needsUpdate=true
   show(mesh,solid,n)
   if(line)show(outline,line,n)
  }
 }
}
