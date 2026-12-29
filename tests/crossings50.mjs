import {run} from './drive50.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const cases=[],fail=[]
for(let i=1;i<=19;i++){
 for(const from of [-1,0,1])for(const to of [-1,0,1]){
  if(to===from)continue
  const q=run({0:from,[i]:to},0,0)
  const row={block:i,from,to,ward:q.ward,safe:q.safe,trace:q.branches[i]?.[1]??null}
  cases.push(row)
  if(!q.ward||row.trace!==to)fail.push({...row,reason:q.fail,z:q.maxZ})
 }
 console.log(i,cases.length,fail.length)
}
const game=JSON.parse(fs.readFileSync('proof/candidate.json')).game
fs.writeFileSync('proof/v50/crossings.json',JSON.stringify({game,cases,fail},null,2))
console.log(fail.slice(0,4))
assert.equal(fail.length,0)
