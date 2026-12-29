import {steerRoute} from '../../../tests/drive52.mjs'
import {courseRoof} from '../../../src/rules.mjs'
// The 5.2 test driver assumes a constant outer turning point.
// Read each 5.3 roof's true centreline and lead steering by 0.1 seconds.
export function steer(s,input,route,exit){
 const state=steerRoute(s,input,route,exit)
 const {i,u,kind}=state
 if(i&&u>6.4&&u<23.3){
  const dir=(route||'0LLLLL')[Math.ceil(i/4)]==='L'?-1:1
  const path=courseRoof(s,i).sky.plates
  const look=u+(s.h?.13:.10)*s.vz
  const target=path.find(p=>p.side===dir&&p.kind!=='perch'&&p.start<=look&&p.end>look)
  const x=target?target.x+(look-(target.start+target.end)/2)*target.slope:
    kind==='skip'&&look<17?dir*7:dir*5.48
  const d=x-s.x-s.vx*(s.h>.05?.255:.068)
  input.left=+(d<-.45);input.right=+(d>.45)
 }
 return state
}
