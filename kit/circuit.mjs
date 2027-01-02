// Register nested producers on the runbook's existing Engine resolver.
// No directory order, random rolls or second scheduler affect progression.
import assert from 'node:assert/strict'
const pieces=new Set(('open hurdle slide vault beam steps climb wall split fork rescue offset weave gap '+
 'swing twin train switch awning chute long barge lift hoist gust glide glass launch grid press beacon heli reach crumble').split(' '))
export function registerCircuit(operations,read,inputs){
 const master=read('Circuit'),plan=master.profile
 const bind=(doc,key,execute)=>{
  assert(!operations.has(doc.id),'Duplicate section '+doc.id)
  operations.set(doc.id,doc)
  const id=doc.id.replace('skydash-','skydash-bind-')
  operations.set(id,{id,inputs:doc.inputs,outputs:doc.outputs,version:'1',fingerprint:inputs['kit/'+key+'.nexus'],execute})
 }
 for(const step of master.steps.slice(0,-1)){
  assert(/^skydash-leg-[a-z-]+$/.test(step.use))
  const slug=step.use.slice('skydash-leg-'.length),key='circuit/'+slug
  const doc=read(key),p=doc.profile
  assert.equal(doc.id,step.use)
  assert.equal(p.id,slug)
  assert(p.name&&p.hint&&p.beats.length===15&&p.beats.every(b=>pieces.has(b)),slug)
  assert(p.width>=2&&p.width<=6.2)
  for(const key of ['sky','floor','trim'])assert(Number.isInteger(p[key])&&p[key]>=0&&p[key]<=0xffffff)
  for(const [key,value] of Object.entries(p)){
   if(!['id','name','hint','beats','next'].includes(key))assert(Number.isFinite(value)&&value>=0,slug+' '+key)
  }
  bind(doc,key,({state})=>({state:{...state,legs:[...(state.legs??[]),p]}}))
 }
 bind(master,'Circuit',({state})=>{
  const {legs,...rest}=state
  assert.equal(legs.length,20)
  assert.equal(plan.span,500)
  assert(plan.blend>0&&plan.blend<plan.span/2)
  const g=plan.closures
  assert(g.windows.length===3&&g.middleChance>=0&&g.middleChance<=1)
  let last=-2
  for(const [a,b] of g.windows){
   assert(Number.isInteger(a)&&Number.isInteger(b)&&a-last>=3&&a<=b&&b<19)
   last=b
  }
  assert(g.line>=31&&g.line<33&&g.warning<=g.line&&g.warning>=24)
  assert(g.depth>.5&&g.depth<=1&&g.shoulder>.25&&g.shoulder<.5)
  assert(g.opening>3.5&&g.spacing>g.opening/2&&g.spacing+g.opening/2<7.3)
  for(let i=0;i<legs.length;i++){
   const p=legs[i],next=legs[(i+1)%legs.length]
   assert.equal(p.next,next.id)
   assert.equal(p.beats.at(-1),next.beats[0],p.name+' exit must match '+next.name)
  }
  return {state:{...rest,Circuit:{...plan,legs}}}
 })
}
