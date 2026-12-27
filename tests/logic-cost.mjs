// Compare identical scheduler input on the two source snapshots, without WebGL.
import fs from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {shiftDriver} from '../src/profile.mjs'
const reference=process.argv[2],old=await import(pathToFileURL(resolve(reference,'src/sim.mjs')))
const current=await import('../src/sim.mjs')
const game=JSON.parse(fs.readFileSync('proof/candidate.json')).game
assert.equal(game,createHash('sha256').update(fs.readFileSync('index.html')).digest('hex'))
const hash=JSON.parse(fs.readFileSync(resolve(reference,'proof/candidate.json'))).game
const v=process.argv.includes('--v31')?'v31':'v30',upgrade=process.argv.includes('--'+v)
assert.equal(hash,upgrade?JSON.parse(fs.readFileSync('spine.json'))[v].baselineHtml:'10990d3d702d647dec4d4d969b1a8a2ef994ba93678ec251e6ea92e1deb3072d')
const result={game,baseline:hash,method:'One warmup each then alternating full air dash shifts. CPU user + system time at 60 simulation ticks per second. JS heap after explicit GC with run alive. No rendering, DOM or sound. Node '+process.version,old:[],current:[]}
const round=x=>Math.round(x*100)/100
function benchmark(api){
 global.gc()
 const run=api.makeRun(),drive=shiftDriver(),s=run.s
 const start=process.cpuUsage()
 for(let n=0;n<18000;n++){
  drive(s,run.input);run.frame(1/60);s.events.length=0
 }
 const dt=process.cpuUsage(start)
 assert.deepEqual([s.mode,s.safe,s.crashes,s.score],['win',193,1,76000])
 global.gc()
 return {cpuMs:round((dt.user+dt.system)/1000),cpuUsPerTick:round((dt.user+dt.system)/18000),liveHeapMiB:round(process.memoryUsage().heapUsed/1048576),samples:s.history.length}
}
benchmark(old);benchmark(current)
for(let i=0;i<6;i++)for(const key of (i%2?['current','old']:['old','current'])){
 result[key].push(benchmark(key==='old'?old:current))
}
for(const key of ['old','current']){
 const values=result[key].map(row=>row.cpuUsPerTick).sort((a,b)=>a-b)
 result[key+'MedianUs']=round((values[2]+values[3])/2)
 console.log(key,result[key+'MedianUs'],'us per simulation tick')
}
fs.writeFileSync(upgrade?'proof/'+v+'/logic.json':'proof/v22/logic.json',JSON.stringify(result,null,2)+'\n')
