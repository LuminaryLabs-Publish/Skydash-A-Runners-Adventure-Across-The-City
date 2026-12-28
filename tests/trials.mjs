import assert from "node:assert/strict"
import {fresh} from "../src/rules.mjs"
import {stamps,earned,trackStamps,readStamps,tally,journal} from "../src/trials.mjs"
const state=fresh(0,'endless')
assert.equal(earned(0,state),0)
const play=(s,fields)=>Object.assign(s,fields)
const cases=[
 {stats:{jumps:1}}, {stats:{slides:1}},{stats:{kicks:1}},{stats:{uses:1},kit:1},{stats:{boardings:1}},
 {stats:{airlifts:1}},{stats:{returns:1}},{best:10},{meters:680},
 {mode:"win",course:"shift"},{mode:"win",course:"escape"},{mode:"win",course:"daily"}
]
let memory
globalThis.localStorage={setItem(k,v){memory=v},getItem(k){return memory}}
for (const [i,input] of cases.entries()){
 const s=play(fresh(0,'endless'),input)
 const original=JSON.stringify(s)
 assert.equal(earned(0,s),1<<i,stamps[i][0])
 const next=trackStamps(readStamps(),s)
 assert.equal(tally(next),i+1)
 assert.equal(JSON.stringify(s),original)
 assert.equal(trackStamps(next,s),next)
}
assert.equal((journal(readStamps()).match(/class="complete"/g)||[]).length,12)
memory="broken";assert.equal(readStamps(),0)
delete globalThis.localStorage
assert.equal(trackStamps(0,play(state,cases[0])),1)
console.log("12 trial predicates, accumulation, reload, corrupt and unavailable storage, idempotency and state isolation passed")
