import {drive} from './drive52.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const rows=[]
for(let i=0;i<32;i++){
 const route='0'+Array.from({length:5},(_,j)=>i&(1<<j)?'L':'R').join('')
 const r=drive(route,i%5,i%3-1)
 rows.push({route,ward:r.ward,exit:i%3,kit:i%5,safe:r.safe,top:r.near,ticks:r.active,fail:r.fail})
}
const errors=rows.filter(q=>q.ward!==[9,10,1][q.exit]||q.safe<=0)
console.log('routes',rows.length,'failed',errors.length,errors.slice(0,5))
fs.writeFileSync('proof/v52/paths.json',JSON.stringify(rows,null,2))
assert.equal(errors.length,0)
