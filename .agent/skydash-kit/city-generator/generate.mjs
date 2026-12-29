// Compile the existing Downtown and Flightline documents with per-ward
// parameters. Keep one provider implementation for both generations.
import assert from 'node:assert/strict'
import {parseProducerDocument as parse,createFactoryService} from '../../../kit/Engine/src/core-domains/factory/services.js'
import {downtown,flightline} from '../../../kit/parcours.mjs'
import {read,json,write,hash,digest,kit,reports,mark,designInputs} from '../common.mjs'
const source=n=>parse(read('kit/'+n+'.nexus').toString())
const base=source('Flightline'),lanes=source('Downtown'),styles=source('WallRuns').styles
const names=['Quay','Furnace','Airfield','Northstar','Breakwater','Freight','Orchard','Lantern','Sanctuary','Skyline']
const presets=['radio','aviary','sawtooth','lantern','arcade']
const motions=['rise','stair','roof','skip']
const round=n=>+n.toFixed(3)
export function options(id){
 const cfg=json(kit+'/city-generator/options.json')
 assert.equal(cfg.schema,1)
 for(const key of Object.keys(cfg.wardOverrides))assert(/^(?:0|[1-9]\d?)$/.test(key)&&+key<60,'Unknown ward '+key)
 const opt={...cfg,...cfg.wardOverrides[id]}
 for(const [key,lo,hi] of [['seed',0,4294967295],['density',5,11],['difficulty',0,1],['elevation',.8,1.12],['styleOffset',0,4],['bend',.55,1.15]]){
  assert(Number.isFinite(opt[key])&&opt[key]>=lo&&opt[key]<=hi,key+' outside design limits')
  if(['seed','styleOffset','density'].includes(key))assert(Number.isInteger(opt[key]))
 }
 return opt
}
function random(seed){
 let x=seed>>>0
 return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}
}
async function produce(doc,fn){
 const text=JSON.stringify(doc)
 const provider={id:doc.steps[0].use,version:'1',inputs:{state:'object'},outputs:{state:'object'},fingerprint:digest(text),execute:()=>fn(doc)}
 const factory=createFactoryService(id=>id===provider.id?provider:null)
 return (await factory.openDocument(text).produce({state:{}})).outputs.state
}
export async function ward(id,fixes={}){
 assert(Number.isInteger(id)&&id>=0&&id<60)
 const opts=options(id),b=id%10,row=Math.floor(id/10),key=opts.seed+7919*id
 const run=structuredClone(base),route=structuredClone(lanes)
 const roll=random(key),rank=Math.min(1,opts.difficulty*.7+row*.06)
 const [dark,body,accent]=styles[b]
 const style=(opts.styleOffset+id+row)%5
 run.profiles=presets.map((_,k)=>[presets[(k+style)%5],parseInt(k%3?dark:body,16),parseInt(accent,16)])
 run.turn=.62+.055*((id+3)%5)
 run.elevation=round(opts.elevation*(.94+.03*(id%4)))
 run.gap=round(.32*(rank-.4));run.width=round(.21-.39*rank)
 run.splay=Array.from({length:20},(_,i)=>round((roll()-.38)*.69))
 // Preserve the landing at the origin and all six shelter addresses.
 const order=[2,5,9,14,17,...[3,6,7,10,11,13,15,16,18].map(j=>[j,roll()]).sort((a,b)=>a[1]-b[1]).map(x=>x[0])]
 const towers=new Set(order.slice(0,opts.density))
 const bias=id%2?-1:1
 route.knots=lanes.knots.map(([x,l,r],i)=>{
  if(i===0||i===20)return [0,13.6,13.6]
  const dx=1.9*Math.sin(i*.83+id)+1.6*(roll()-.5)
  return [round(bias*opts.bend*(x*.77+dx)),round(Math.max(13.6,l*.76+4.35+roll())),round(Math.max(13.6,r*.76+4.35+roll()))]
 })
 run.blocks=run.blocks.map(([name,old,l,r,h],i)=>{
  const prng=random(key+i*2399+41)
  const mid=towers.has(i)?'split':i===0||i===1?'hurdle':i===19?'vault':i%4===0?old==='split'?'slide':old:prng()<.46?'cut':'crown'
  const sides=[-1,1].map((sign,j)=>{
   if(i===0||i===2)return j?'roof':'stair'
   if(i===19)return j?'stair':'roof'
   const q=prng()
   return q<.11+.27*rank?'skip':motions[(i+b+j+row+Math.floor(prng()*3))%3]
  })
  if(sides[0]===sides[1])sides[1]=sides[0]==='stair'?'rise':'stair'
  if([5,9,14,17].includes(i))sides[(i+id)%2]='stair'
  for(const [k,side] of ['left','right'].entries()){
   const chosen=fixes[i]?.[side]??opts.blocks?.[i]?.[side]
   if(chosen!==undefined){assert(motions.includes(chosen));sides[k]=chosen}
  }
  const height=mid==='split'?round((9.6+5.6*prng())*opts.elevation):mid==='crown'?round(1.74+.78*prng()):0
  const title=i===0?names[b]+' Gate':i===19?'Terminus':name
  return [title,mid,...sides,height]
 })
 const [flight,path]=await Promise.all([produce(run,flightline),produce(route,downtown)])
 assert.equal(flight.span*flight.rows.length,680)
 const rows=flight.rows.map((sky,i)=>{
  const r=path.rows[i]
  for(const [k,c] of r.curves.entries()){
   assert(c.every(Number.isFinite))
   if(i){const prev=path.rows[i-1].curves[k];assert.equal(c[0],prev[3]);assert(Math.abs(c[1]-c[0]-(prev[3]-prev[2]))<1e-6)}
  }
  return {...r,id:'ward-'+id+'-'+i,sky}
 })
 return rows
}
export const signature=rows=>digest(JSON.stringify(rows))
export function pack(list){
 const plates=[],index=new Map()
 const wards=list.map(rows=>rows.map(({sky,...r})=>{
  const key=JSON.stringify(sky.plates)
  if(!index.has(key)){index.set(key,plates.length);plates.push(sky.plates.map(q=>[q.kind,q.side,q.start,q.end,q.x,q.slope,q.w,q.y,q.grade,q.tag]))}
  const {plates:skip,...rest}=sky
  return {...r,sky:{...rest,set:index.get(key)}}
 }))
 return {schema:53,span:34,wards,plates}
}
export function persist(list,repairs={},verify=false){
 const payload=JSON.stringify(pack(list))+'\n'
 const receipt={version:53,service:json('kit/Engine/pinned-source.json').ref,inputs:designInputs(),count:list.length,
  blocks:list.length*20,curves:list.length*60,meters:list.length*680,plates:list.flat().reduce((n,q)=>n+q.sky.plates.length,0),
  signatures:list.map(signature),repairs,sha256:digest(payload)}
 assert.equal(new Set(receipt.signatures).size,list.length)
 if(verify){
  assert.equal(receipt.sha256,hash('src/wards.json'))
  assert.deepEqual(receipt,json('kit/wards-receipt.json'))
 }else{
  write('src/wards.json',payload);write('kit/wards-receipt.json',receipt)
  write(reports+'/'+(list.length===1?'pilot':'city')+'-generator.json',receipt)
  if(list.length===1)mark(2,'verified',{report:'pilot-generator.json',ward:receipt.signatures[0]})
 }
 return receipt
}
export async function regenerate(){
 const r=json('kit/wards-receipt.json'),list=[]
 for(let id=0;id<r.count;id++)list.push(await ward(id,r.repairs[id]))
 return persist(list,r.repairs,true)
}
