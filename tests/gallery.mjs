// Isolated art review. The shipped app is unchanged. The five-minute play tests use index.html directly.
import * as T from 'three'
import {makeScene} from '../src/scene.mjs'
import {fresh,roof,ground} from '../src/rules.mjs'
import {danger} from '../src/hazards.mjs'
import {makeEffects,recipes} from '../src/effects.mjs'
import courses from '../src/encounters.json' with {type:'json'}
async function audit(){
 const assets=document.getElementById('assets'),view=document.getElementById('capture')
 const packed=Uint8Array.from(atob(assets.textContent),c=>c.charCodeAt(0))
 assets.textContent=await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
 const batches=Uint8Array.from(atob(document.getElementById('mobilePack').textContent),c=>c.charCodeAt(0))
 const pack=await new Response(new Blob([batches]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
 const app=makeScene(view,pack)
 const sheets={},seen=new Set(),modes=[{detail:1},{detail:2},{detail:3}],rows=[]
 function sheet(name,w,h){
  const c=document.createElement('canvas'),a=c.getContext('2d')
  c.width=w;c.height=h;sheets[name]=c
  a.fillStyle='#10182d';a.fillRect(0,0,w,h)
  return a
 }
 const sheetsByZone=Array.from({length:5},(_,i)=>sheet('district-'+i,1440,5*226))
 const s=fresh()
 let j=0
 for(const c of courses){
  const zone=Math.floor(j/20),r=roof(j),m=j%20
  if(m===0)app.prefs(false,false,{...modes[zone%3],scale:100})
  s.active=zone*3600+120;s.entered.set(j,zone)
  s.tick=Math.round(1.59*c.period)-c.offset
  s.time=s.tick/60;s.z=Math.max(.6,r.base+c.at-5.2)
  s.x=c.x*.17;s.y=ground(s.z);s.step=j;s.vz=8
  app.render(s,s.time,[])
  const a=sheetsByZone[zone],x=m%4*360,y=Math.floor(m/4)*226,q=danger(s,r)
  if(q.course!==c.id||!q.hot)throw Error(c.id+' missing')
  if(!view.dataset.drawn.split(',').includes(q.id))throw Error(q.id+' absent')
  seen.add(q.id);a.drawImage(view,x+2,y+2,356,200)
  a.fillStyle='#e9ffad';a.font='bold 14px monospace';a.fillText(c.id+'   /   '+q.id,x+10,y+218)
  const [n,cap,calls,peak,denied]=view.dataset.burst.split(',').map(Number)
  if(n>cap||calls>2||!n)throw Error('pool '+c.id)
  rows.push({id:c.id,model:q.id,n,cap,calls,peak,denied,draws:app.renderer.info.render.calls})
  j++
 }
 const arena=new T.Scene(),fx=makeEffects(arena),cam=new T.OrthographicCamera(-12,12,1.24,-1.16,.01,80)
 cam.position.z=20
 const gpu=new T.WebGLRenderer({alpha:false,antialias:true,preserveDrawingBuffer:true})
 gpu.setSize(1440,144);gpu.setClearColor(0x11192f)
 const grid=sheet('effects',1440,20*170),all=Object.values(recipes).flat(),ids=[]
 for(let i=0;i<20;i++){
  const group=all.slice(i*10,i*10+10)
  const shots=group.map((q,k)=>({q,x:-10.8+k*2.4,y:-.32,z:0,t:0,scale:1.04}))
  for(const p of shots)if(!fx.sample([p],.105).n)throw Error(p.q.id)
  fx.sample(shots,.105);gpu.render(arena,cam)
  grid.drawImage(gpu.domElement,0,i*170)
  grid.fillStyle='#a8f5e6';grid.font='bold 14px monospace'
  group.forEach((q,k)=>{ids.push(q.id);grid.fillText(q.id,k*144+12,i*170+157)})
 }
 const report={rows,ids,variants:[...seen],drawn:view.dataset.drawn.split(',').filter(id=>id.startsWith('sd-'))}
 window.output=k=>sheets[k].toDataURL('image/jpeg',.925).split(',')[1]
 return report
}
audit().then(r=>window.auditResult=r).catch(e=>window.auditResult={error:String(e),where:e.stack})
