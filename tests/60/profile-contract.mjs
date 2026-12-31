import {compile} from '../../kit/runbook.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const a=await compile(false),b=await compile(false)
assert.deepEqual(a,b)
assert.deepEqual(a.stamp,JSON.parse(readFileSync('kit/runbook-receipt.json')))
assert.deepEqual(a.state,JSON.parse(readFileSync('src/runbook.json')))
const {Motion}=await import('../../src/profiles.mjs')
assert.throws(()=>{Motion.speed=0},TypeError)
console.log('Reproduced profile receipt',a.stamp.output)
