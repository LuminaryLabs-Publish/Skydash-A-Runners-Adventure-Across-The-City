// All adjacent combinations of the left flank, right flank and any
// physically open middle. Nine non-teleporting runs cover the graph.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {drive} from './drive51.mjs'
const groups=JSON.parse(fs.readFileSync('src/skyline.json')).rows.map(row=>row.center==='split'?'LR':'LR0')
const expected=new Set(),passed=new Set()
const out={game:JSON.parse(fs.readFileSync('proof/candidate.json')).game,replays:[],fail:[]}
for(let n=1;n<groups.length;n++)for(const a of groups[n-1])for(const b of groups[n])expected.add(n+'-'+a+b)
for(let a=0;a<3;a++)for(let b=0;b<3;b++){
 const route=groups.map((set,i)=>set[(i%2?b:a)%set.length]).join('')
 const q=drive(route)
 const failures=[]
 for(let j=0;j<20;j++){
  const x=q.seen[j]?.[2]
  if(!Number.isFinite(x)||(route[j]==='L'?x>-2.5:route[j]==='R'?x<2.5:Math.abs(x)>2.5))failures.push(j)
 }
 if(failures.length||!q.ward){
  out.fail.push({route,failures,where:q.near,cause:q.fail,trace:q.trace.slice(-3)})
  continue
 }
 for(let j=1;j<20;j++)passed.add(j+'-'+route.slice(j-1,j+1))
 out.replays.push({route,ward:q.ward,safe:q.safe,ticks:q.active,observed:q.seen})
}
out.expected=expected.size;out.confirmed=passed.size
out.missing=[...expected].filter(k=>!passed.has(k))
fs.writeFileSync('proof/v51/joins.json',JSON.stringify(out,null,2))
console.log(out.expected,out.confirmed,out.fail)
assert.deepEqual(out.fail,[])
assert.deepEqual(out.missing,[])
