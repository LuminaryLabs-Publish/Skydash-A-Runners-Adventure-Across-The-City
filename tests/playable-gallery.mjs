// Isolated art review. The shipped app is unchanged. The five-minute play tests use index.html directly.
import {makeScene} from '../src/scene.mjs'
import {fresh,courseRoof,ground} from '../src/rules.mjs'
import {laneX} from '../src/bezier.mjs'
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

 const sites=window.placements,keys=window.modelIds
 const pages=[]
 app.prefs(false,false,{detail:2,scale:100})
 // Hold a scripted camera at each production site. The game keeps its
 // normal culling, mesh importer, camera, lighting and public Engine kits.
 function capture(i,side,id,u,show){
  const s=fresh(i%5,'endless'),z=i*34+u
  Object.assign(s,{seed:1234,section:Math.floor(i/20),look:i%20,z,y:ground(z),step:i/7,vz:9})
  const r=courseRoof(s,i),q=r.city.rides[side>0?1:0]
  s.x=laneX(s,side,z);s.y=r.y
  s.time=(Math.floor(40/q.period)+1.27-q.phase)*q.period
  s.active=s.tick=Math.round(60*s.time)
  app.render(s,s.time,[])
  const drawn=view.dataset.drawn.split(',')
  if(!drawn.includes(id))return false
  if(show){
   const k=rows.length,n=Math.floor(k/10)
   if(!pages[n])pages[n]=sheet('playable-'+n,1600,408)
   const a=pages[n],x=k%5*320,y=Math.floor(k%10/5)*204
   a.drawImage(view,x+1,y+1,318,179)
   a.fillStyle='#efff9c';a.font='bold 14px monospace';a.fillText(id+'  /  '+i*34+' m',x+7,y+196)
   rows.push({id,i,side,draws:app.renderer.info.render.calls})
  }
  return true
 }
 for(const {i,side,id} of sites){
  if(!capture(i,side,id,5,true)&&!capture(i,side,id,10,true))throw Error('missing '+id)
 }
 for(let j=0;j<70;j++){
  const i=Math.floor(j/2),side=j%2?1:-1
  if(keys.every(k=>view.dataset.drawn.split(',').includes(k)))break
  capture(i,side,'roadbeds-'+j%40,.55,false)
 }
 window.output=k=>sheets[k].toDataURL('image/jpeg',.93).split(',')[1]
 return {rows,drawn:view.dataset.drawn.split(',')}
}
audit().then(r=>window.auditResult=r).catch(e=>window.auditResult={error:String(e),where:e.stack})
