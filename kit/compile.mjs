// Author-time compilation. All trajectories use the pinned public particle API.
// With constant acceleration and no drag, one position + one velocity precisely
// reconstruct the rest of a particle's 60Hz track. Check every sample before packing.
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import * as esbuild from 'esbuild'
process.chdir(path.resolve(import.meta.dirname,'..'))
const pin='a671e5427b605448f72f4fadd4411ea7d4c13abf'
const root=path.resolve(process.env.NEXUS_ROOT||'../nexus007')
assert.equal(execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),pin)
execFileSync('git',['diff','--exit-code','HEAD','--','src','examples/factories/particles','package.json'],{cwd:root})
const read=p=>JSON.parse(fs.readFileSync(p))
const save=(file,value)=>fs.writeFileSync(file,JSON.stringify(value)+'\n')
const sha=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const pkg=read(root+'/package.json')
const use=k=>import(pathToFileURL(path.resolve(root,pkg.exports[k])))
const {createEngine}=await use('.')
const {createSimulationKit,createParticleSystemKit}=await use('./domains/simulation')
const {createDataKit}=await use('./domains/runtime/data')
const {createProceduralSpatialDomain,createVectorMathKit,spatial}=await use('./domains/spatial')
const render=await use('./domains/render')
const kits=['Contracts','Lifecycle','Device','Surface','Resource','Buffer','Geometry','Pipeline'].flatMap(key=>render['createRender'+key+'Domain']())
function make(){
 return createEngine({kits:[createSimulationKit(),...createProceduralSpatialDomain(),createVectorMathKit(),createParticleSystemKit({seed:'skydash',tickSeconds:1/60}),createDataKit(),...kits,...render.createRenderEffectsDomain()]})
}
// Bundle only documented entry points from the checked-out commit.
const entry = Object.entries({
 '.':['createEngine'],
 './domains/spatial':['createSpatialKit'],
 './domains/runtime/data':['createDataKit'],
 './domains/world/runtime':['createWorldDomain'],
 './domains/runtime/persistence':['createPersistenceKit'],
 './domains/world/generation':['createProceduralGenerationKit'],
 './domains/world/navigation/landmark-guidance':['createLandmarkGuidanceKit'],
 './domains/camera/adapters/camera-world-occlusion':['constrainCameraDescriptor'],
 './domains/camera/third-person':['createThirdPersonCameraDescriptor'],
 './domains/simulation/motion/locomotion':['advanceActionLocomotion'],
 './domains/presentation':['createPresentationKit'],
 './domains/presentation/ui':['createUIKit'],
 './domains/presentation/animation':['createAnimationKit'],
 './domains/presentation/audio':['createAudioKit'],
 './domains/physics/articulation':['jointLimit','articulationTree'],
 './domains/physics/constraints':['normalizeConstraintDescriptor']
}).map(([k,names])=>'export {'+names.join(',')+'} from '+JSON.stringify(pkg.exports[k])).join('\n')

await esbuild.build({stdin:{contents:entry,resolveDir:root},format:'esm',bundle:true,minify:true,platform:'browser',target:'es2022',banner:{js:'/*! NexusEngine 0.0.7 @ '+pin+' • MIT, see engine-LICENSE */'},outfile:'src/engine-runtime.mjs'})
const zero=[0,0,0]
const leaf=read('kit/factories/particle-leaf.nexus')
const parent=read('kit/Particles.nexus')
const out={},families={},proof={branch:'0.0.7',pin,packageVersion:pkg.version,runtime:sha('src/engine-runtime.mjs'),inputs:{},families,samples:0,children:0}
const field=spatial.field.vector({dimensions:3,components:[0,1.5,0].map(bias=>spatial.field.scalar({dimensions:3,bias}))}).descriptor
const range=(x,lo,hi,z)=>({min:[-x,lo,-z],max:[x,hi,z]})
let engine=make()
const trail=engine.n.renderTrailRender.evaluate(Array.from({length:14},(_,i)=>[0,0,i]),[1,0,0])
const fxFiles=['kit/Particles.nexus','kit/factories/particle-leaf.nexus','kit/factories/effects.nexus','kit/compile.mjs']
for(const f of fxFiles)proof.inputs[f]=sha(f)
const spec=read(fxFiles[2])
let num=0
for(const [family,rows] of Object.entries(spec.groups)){
 families[family]=0
 for(const [name,variants,palette,shape,qty,spread,up,gravity,size,life] of rows){
  out[name]=[]
  for(let v=0;v<variants;v++){
   if(num++%12===0)engine=make()
   const {n}=engine,api=n.particleSystem
   const id=name+'-'+v,wind=family==='weather'||name==='fan'||name==='steam'
   const w=spread*(1+.085*v),count=qty+v*2,ttl=life+2*v
   const base={id,emitters:[
    {id:'core',layer:1,count,lifetimeTicks:ttl,velocity:range(w,up*.13,up+v*.47,w*.8),acceleration:[0,gravity,0],...(wind?{field}:{})},
    {id:'flash',layer:2,count:1,lifetimeTicks:5+v}
   ]}
   const child={id:id+'-echo',emitters:[{id:'echo',count:Math.ceil(count*.45),layer:3,lifetimeTicks:ttl+6,velocity:range(w*.63,.2,Math.max(.4,up*.72),w*.76),acceleration:[0,gravity*.54,0]}]}
   const trigger={id:'echo',event:'death',emitter:'flash',delayTicks:1}
   const prod=await n.sequence.run({...parent,definitions:[leaf]},{base,child,trigger},{record:true})
   assert.deepEqual((await n.sequence.reproduce(prod.receipt)).outputs,prod.outputs)
   const cmd=id+'-'
   api.launch({operationId:cmd+'launch',definition:prod.outputs.definition,origin:zero})
   const tracks=[],map=new Map(),acc=[0,gravity+(wind?1.5:0),0,gravity*.54]
   for(let t=0;api.hasWork();t++){
    assert(t<96,id)
    api.advance({operationId:cmd+t})
    const rows=api.frame().particles
    if(t===0){
     const rendered=n.renderParticleRender.evaluate(rows.map(p=>({id:p.id,position:p.position,velocity:zero,birth:0,lifetime:1})),0)
     assert.deepEqual(rendered.map(p=>p.position),rows.map(p=>p.position))
    }
    for(const p of rows){
     if(p.ageTicks===1){
      map.set(p.id,p)
      if(p.layer===3)proof.children++
      tracks.push([t,p.lifetimeTicks,p.layer,...p.position.map(z=>Math.round(z*1000)),...p.velocity.map(z=>Math.round(z*100))])
     }
     const q=map.get(p.id),dt=p.ageTicks-1
     for(let j=0;j<3;j++){
      const test=q.position[j]+q.velocity[j]*dt/60+(j===1?acc[p.layer]*dt*(dt+1)/7200:0)
      assert(Math.abs(test-p.position[j])<1e-6,id)
     }
     proof.samples++
    }
   }
   assert(tracks.some(x=>x[2]===3))
   out[name].push({id,palette:palette.split(' '),shape,size:size*(1+v*.08),acc,tracks});families[family]++
  }
 }
 console.log(family,families[family])
}
assert.equal(num,200)
save('src/effect-atlas.json',{trail,fx:out})
proof.atlas=sha('src/effect-atlas.json')
save('kit/effect-receipt.json',proof)
console.log(proof)
