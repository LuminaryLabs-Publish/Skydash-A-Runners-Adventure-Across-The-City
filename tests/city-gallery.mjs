// Isolated art review. The shipped app is unchanged. The five-minute play tests use index.html directly.
import {makeScene} from '../src/scene.mjs'
import {fresh,courseRoof,ground} from '../src/rules.mjs'
import {designs} from '../src/routes.mjs'
async function audit(){
 const assets=document.getElementById('assets'),view=document.getElementById('capture')
 const packed=Uint8Array.from(atob(assets.textContent),c=>c.charCodeAt(0))
 assets.textContent=await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
 const batches=Uint8Array.from(atob(document.getElementById('mobilePack').textContent),c=>c.charCodeAt(0))
 const pack=await new Response(new Blob([batches]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
 const app=makeScene(view,pack)
 const sheets={},rows=[]
 function sheet(name,w,h){
  const c=document.createElement('canvas'),a=c.getContext('2d')
  c.width=w;c.height=h;sheets[name]=c
  a.fillStyle='#10182d';a.fillRect(0,0,w,h)
  return a
 }

 const pages=Array.from({length:5},(_,i)=>sheet('lines-'+i,5*320,2*204))
 app.prefs(false,false,{detail:2,scale:100})
 for(const [k,d] of designs.entries()){
  // Hold the camera over one roof, with a different runner skin, rig and traffic pass.
  const i=k+80,s=fresh(k%5,'endless'),z=i*34+4
  Object.assign(s,{seed:42,section:Math.floor(i/20),look:k%20,z,y:ground(z),step:k/7,vz:9})
  const r=courseRoof(s,i)
  Object.assign(r,{path:d,sling:d.kind==='crane',train:d.kind==='rail',weak:d.kind==='collapse'})
  s.time=34+((14-i*11)%34)/(i%2?8:-8)
  s.active=s.tick=Math.round(60*s.time)
  if(k%10===9)s.falls=Array.from({length:4},(_,j)=>({key:j+1,skin:j+3,x:(j-1.5)*2.4,z:z+3,y:s.y,h:0,at:s.tick-13-j*3,vz:3}))
  app.render(s,s.time,[])
  if(view.dataset.terrain!==d.id||!view.dataset.drawn.split(',').includes(d.id))throw Error(d.id+' missing')
  if(+view.dataset.falling!==s.falls.length)throw Error('fall count '+k)
  const a=pages[Math.floor(k/10)],x=k%5*320,y=Math.floor(k%10/5)*204
  a.drawImage(view,x+1,y+1,318,179)
  a.fillStyle='#efff9c';a.font='bold 14px monospace';a.fillText(d.id+'   /   '+d.kind,x+7,y+196)
  rows.push({id:d.id,kit:k%5,falls:s.falls.length,draws:app.renderer.info.render.calls})
 }
 window.output=k=>sheets[k].toDataURL('image/jpeg',.93).split(',')[1]
 return {rows,drawn:view.dataset.drawn.split(',')}
}
audit().then(r=>window.auditResult=r).catch(e=>window.auditResult={error:String(e),where:e.stack})
