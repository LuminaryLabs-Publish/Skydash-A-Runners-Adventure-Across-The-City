import {audit,canary} from '../visual-inspector/geometry.mjs'
import {solve,play,choose} from './solve.mjs'
import {ward,signature,regenerate} from '../city-generator/generate.mjs'
import {hash,json,write,mark,reports,assertInputs} from '../common.mjs'
import assert from 'node:assert/strict'
export async function trial(){
 const generator=assertInputs()
 assert.equal(generator.count,1)
 await regenerate()
 const {out,sample}=audit(0)
 const results=solve(0,true,sample)
 const routes=[]
 for(let i=0;i<32;i++){
  const route='0'+Array.from({length:5},(_,j)=>i&(1<<j)?'L':'R').join('')
  const q=play(0,route,i%3-1,i%5)
  routes.push({route,ok:q.ok,safe:q.safe,ticks:q.active,ward:q.ward,error:q.error})
 }
 const build=hash('index.html')
 write(reports+'/pilot-paths.json',{build,results,routes})
 write(reports+'/pilot-geometry.json',{build,...out})
 assert(results.ok&&routes.every(q=>q.ok),JSON.stringify(routes.filter(q=>!q.ok)))
 assert(!out.count,JSON.stringify(out.issues.slice(0,2)))
 canary()
 const experiment=await ward(0),attempts=[]
 for(const q of experiment[2].sky.plates)if(q.side===-1&&q.tag==='step')q.x-=26
 const fixed=await choose(0,experiment,attempts)
 assert(attempts.length&&fixed.result.ok&&fixed.rows[2].sky.plates.every(q=>Math.abs(q.x)<15))
 assert.deepEqual(fixed.rows[1],experiment[1])
 write(reports+'/canaries.json',{coplanar:'caught',experiment:'Offset fourteen steps by 26m, then solve and repair in memory',accepted:fixed.result.ok,repairs:attempts,corrected:signature(fixed.rows)})
 mark(3,'verified',{report:'pilot-paths.json',routes:routes.length,checks:results.checks,mechanism:'canaries.json'})
 console.log('Pilot 32 fork combinations and four reference runs passed. Repair verified.')
}
