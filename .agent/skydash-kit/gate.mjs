import assert from 'node:assert/strict'
import {walk,write,json,kit,reports,mark,hash,digest,fingerprint,assertInputs} from './common.mjs'
export const fingerprint53=()=>digest(JSON.stringify(fingerprint(['package-lock.json','build.mjs','kit/runbook.mjs','kit/Skydash.nexus','kit/Circuit.nexus','kit/circuit.mjs',...walk('kit/circuit'),'kit/Motion.nexus','kit/Rescue.nexus','kit/Performance.nexus','kit/DistrictArt.nexus','kit/Lens.nexus','tests/drive52.mjs','tests/film45.py','tests/profile.py','tests/preview.py',...walk('src').filter(x=>x!=='src/wards.json'),...walk(kit).filter(p=>p.endsWith('.mjs')&&!p.endsWith('run.mjs')||p.endsWith('/options.json')||p.endsWith('/capture.py')||p.endsWith('/review.py'))])))
const artifacts=['pilot-generator.json','pilot-paths.json','pilot-geometry.json','canaries.json','central-capture.json','central-costs.json','central.jpg','ward-0-corner.json','ward-0-corner-events.json']
function proof(){
 const read=n=>json(reports+'/'+n+'.json')
 const g=read('pilot-generator'),p=read('pilot-paths'),a=read('pilot-geometry'),v=read('central-costs')
 assert(g.count===1&&g.meters===680&&p.results.ok&&p.routes.length===32&&p.routes.every(r=>r.ok))
 assert(a.count===0&&a.views>0&&v.frames>=12&&v.maxPositionError<.25&&read('canaries').accepted)
 assert.equal(a.build,v.build);assert.equal(p.build,v.build)
 return {ward:g.signatures[0],build:v.build,config:fingerprint53(),checks:fingerprint(artifacts.map(n=>reports+'/'+n))}
}
export function certify(){
 const r=assertInputs()
 assert.equal(r.count,1)
 const pilot=proof()
 assert.equal(r.signatures[0],pilot.ward);assert.equal(hash('index.html'),pilot.build)
 write(reports+'/gate.json',pilot)
 mark(4,'verified',{report:'central-costs.json',screenshot:'central.jpg',evidence:'gate.json',build:pilot.build})
}
export function gate(){
 const ref=json(reports+'/gate.json')
 assert.deepEqual(proof(),ref,'Pilot inputs changed. Re-run pilot before expanding.')
 assert.equal(assertInputs().signatures[0],ref.ward)
 return ref
}
