import assert from 'node:assert/strict'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {root,reports,kit,mark,write,hash,json,assertInputs} from './common.mjs'
import {ward,signature,persist,regenerate} from './city-generator/generate.mjs'
import {gate,certify} from './gate.mjs'
process.chdir(root)
const op=process.argv[2]
const run=(exe,args,env={})=>execFileSync(exe,args,{env:{...process.env,PYTHONPATH:'tests',PYTHONDONTWRITEBYTECODE:1,...env},stdio:'inherit'})
const build=()=>run(process.execPath,['build.mjs'])
const step=(cmd)=>run(process.execPath,[kit+'/run.mjs',cmd])
const view=kit+'/visual-inspector/'
const noCapture='Run npm run kit -- pilot before expanding.'
async function expand(){
 const ref=gate()
 const {choose}=await import('./pathway-solver/solve.mjs')
 const rows=[],repairLog=[],repairs={}
 const base=await ward(0)
 assert.equal(signature(base),ref.ward,noCapture)
 rows.push(base)
 mark(5,'generating',{verifiedPilot:ref.build,batches:0})
 for(let b=0;b<6;b++){
  for(let id=Math.max(1,b*10);id<(b+1)*10;id++){
   const candidate=await ward(id)
   assert.equal(signature(candidate),signature(await ward(id)))
   const path=reports+'/compile-'+id+'.json'
   const old=fs.existsSync(path)?json(path):null
   let q
   if(old?.config===ref.config&&old?.source===signature(candidate)&&old.ok){
    q={rows:await ward(id,old.fixes),fixes:old.fixes}
    assert.equal(signature(q.rows),old.verified)
    repairLog.push(...old.attempts)
   }else{
    const attempts=[]
    try{q=await choose(id,candidate,attempts)}catch(err){
     write(reports+'/rejected.json',{id,attempts})
     mark(5,'rejected',{id,reason:err.message});throw err
    }
    repairLog.push(...attempts)
    write(path,{source:signature(candidate),verified:signature(q.rows),config:ref.config,fixes:q.fixes,attempts,ok:q.result.ok})
   }
   if(Object.keys(q.fixes).length)repairs[id]=q.fixes
   rows.push(q.rows)
   console.log('Solved',id,'repairs',Object.keys(q.fixes).length)
  }
  mark(5,'generating',{batches:b+1,solved:rows.length})
 }
 write(reports+'/repairs.json',repairLog)
 const receipt=persist(rows,repairs)
 assert.equal(receipt.signatures[0],ref.ward)
 build();mark(5,'compiled',{build:hash('index.html'),wards:receipt.count})
 step('verify')
}
async function verify(){
 const ref=gate()
 const receipt=await regenerate()
 assert.equal(receipt.count,60)
 const {solve}=await import('./pathway-solver/solve.mjs')
 const {audit}=await import('./visual-inspector/geometry.mjs')
 const build=hash('index.html'),list=[]
 assert.equal(json('proof/candidate.json').game,build)
 for(let id=0;id<60;id++){
  const {out,sample}=audit(id)
  const result=solve(id,id>0&&id<=4,sample)
  list.push({id,...result,geometry:out})
  if(!result.ok||out.count)console.error('Inspect ward',id,result.ok,out.count,out.issues.slice(0,1))
  if(id%10===9){
   const batch=(id+1)/10
   write(reports+'/audit-'+batch+'.json',{batch,build,rows:list.slice(-10)})
   console.log('Checked',id+1,'wards on',build.slice(0,12))
  }
 }
 const sum=(v,f)=>v.reduce((s,x)=>s+f(x),0),routes=list.flatMap(x=>x.runs)
 const failures=list.filter(x=>!x.ok||x.geometry.count).map(x=>x.id)
 const total={build,pilot:ref.build,wards:list.length,meters:receipt.meters,blocks:receipt.blocks,curves:receipt.curves,failed:failures,
  routes:routes.length,deliveries:sum(routes,r=>r.safe),ticks:sum(routes,r=>r.active),
  checks:Object.fromEntries(['landings','stairs','stairsWalked','transfers','grateRecovery'].map(k=>[k,sum(list,x=>x.checks[k])])),
  graphics:Object.fromEntries(['views','rays','transforms','cuts','count'].map(k=>[k,sum(list,x=>x.geometry[k])])),
  fixes:receipt.repairs,matchingSignatures:receipt.signatures.length}
 write(reports+'/totals.json',total)
 const prior=json(kit+'/spine.json').v60.phases[4]
 const state=failures.length?'issues':prior.state==='complete'&&prior.build===build?'complete':'simulation verified'
 mark(5,state,{build,summary:'totals.json',failures})
 console.log(JSON.stringify(total));assert.deepEqual(failures,[])
}
switch(op){
 case 'foundation':(await import('./foundation.mjs')).foundation();break
 case 'pilot':{
  step('foundation')
  const q=await ward(0)
  assert.equal(signature(q),signature(await ward(0)))
  persist([q]);build();step('trial')
  run('python3',[view+'capture.py','central',reports+'/ward-0-corner.json','0','960','120','544'],{MARKS:'594,612,630',SPARSE:''})
  run('python3',[view+'review.py','central','960'])
  certify();break
 }
 case 'trial':await (await import('./pathway-solver/pilot.mjs')).trial();break
 case 'expand':await expand();break
 case 'verify':await verify();break
 case 'capture':{
  const [tag,route,end='960',stride='120',size='640']=process.argv.slice(3)
  assert(/^[a-z0-9-]+$/.test(tag)&&/^ward-\d+-(?:west|east|weave|corner)$/.test(route))
  run('python3',[view+'capture.py',tag,reports+'/'+route+'.json','0',end,stride,size])
  run('python3',[view+'review.py',tag,end]);break
 }
 default:throw Error('Expected foundation, pilot, expand, verify or capture')
}
