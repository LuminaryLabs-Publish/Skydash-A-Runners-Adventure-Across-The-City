import assert from 'node:assert/strict'
import * as e from '../../src/engine-runtime.mjs'
import {makeRun} from '../../src/sim.mjs'
import {json,read,hash,spine,mark,reports,write} from './common.mjs'
import {parseProducerDocument,createFactoryService} from '../../kit/Engine/src/core-domains/factory/services.js'
import {createHash} from 'node:crypto'
export function foundation(){
 const fx=json('kit/effect-receipt.json'),pin=json('kit/Engine/pinned-source.json')
 assert.equal(fx.pin,'a671e5427b605448f72f4fadd4411ea7d4c13abf')
 assert.equal(fx.runtime,hash('src/engine-runtime.mjs'))
 assert.equal(pin.ref,'2b3e3f85bf61306cba5ce73358c48ad7564c842c')
 for(const [f,id] of Object.entries(pin.files)){
  const v=read('kit/Engine/'+f)
  assert.equal(createHash('sha1').update('blob '+v.length+'\0').update(v).digest('hex'),id)
 }
 const api=['createEngine','advanceActionLocomotion','createThirdPersonCameraDescriptor','constrainCameraDescriptor',...['Presentation','UI','Audio','Animation','Spatial','Data','ProceduralGeneration','Persistence','LandmarkGuidance'].map(k=>'create'+k+'Kit')]
 for(const k of api)assert.equal(typeof e[k],'function',k)
 const a=makeRun(0,'city')
 for(let i=0;i<60;i++)a.frame(1/60)
 assert.equal(a.s.tick,60)
 const docs=['Downtown','Flightline','WallRuns','Towers'].map(n=>parseProducerDocument(read('kit/'+n+'.nexus').toString()).id)
 assert.equal(typeof createFactoryService,'function')
 const data={baseline:spine().v53.baseline,commit:fx.pin,branch:fx.branch,package:fx.packageVersion,api,service:pin.ref,inputs:Object.keys(pin.files).length,docs}
 write(reports+'/foundation.json',data);mark(1,'verified',{report:'foundation.json',runtime:fx.pin,service:pin.ref})
 return data
}
