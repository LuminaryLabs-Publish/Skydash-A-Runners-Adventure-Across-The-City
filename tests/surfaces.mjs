// Render the production maps and measure projected alpha coverage with a fixed camera and pose.
// This isolated fixture does not alter the game, input timeline or save.
import * as T from 'three'
import {finishKit} from '../src/finish.mjs'
import {templates} from '../src/mesh.mjs'
async function run(){
 const archive=document.getElementById('assets')
 const packed=Uint8Array.from(atob(archive.textContent),c=>c.charCodeAt(0))
 archive.textContent=await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
 const kit=finishKit(),models=templates(kit)
 await Promise.all([document.fonts.load('20px Relay'),document.fonts.load('14px DM')])
 const c=document.getElementById('sheet').getContext('2d')
 const W=c.canvas.width,H=c.canvas.height
 const gpu=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
 const w=218,h=137
 gpu.setSize(w,h);gpu.setClearColor(0,0)
 const test=document.createElement('canvas');test.width=w;test.height=h
 const t=test.getContext('2d',{willReadFrequently:true})
 const cam=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.01,3000)
 cam.position.z=1000
 const scene=new T.Scene(),sun=new T.DirectionalLight(0xffefd4,2.55),rim=new T.DirectionalLight(0xa6e7ff,1.74)
 sun.position.set(-3,6,5);rim.position.set(5,1,-3)
 scene.add(new T.HemisphereLight(0xfffeef,0xacccff,2.25),sun,rim)
 const label=(text,x,y,font,color='#fff',align='left')=>{c.textAlign=align;c.fillStyle=color;c.font=font;c.fillText(text,x,y)}
 const box=(x,y,w,h,r,col)=>{c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 const lime='#d3ff3f',sky='#a5c9ec'
 box(0,0,W,H,0,'#0d1b33')
 box(40,32,167,52,9,lime);label('SKYDASH',123,72,'43px Relay','#0c2141','center')
 label('SURFACES & IMPACT',233,77,'52px Relay','#fffceb')
 label('2670 MODELS     /     2871 MESH PARTS',W-42,66,'20px DM',sky,'right')
 const xs=[765,1001,1237],pulses=[0,Number(document.body.dataset.kick),1]
 for(const [ttl,x] of [['MATERIAL',44],['BASE COLOR',299],['NORMAL',430],['ORM MASK',561],['AT REST',xs[0]],['WALL KICK   '+Math.round(100*pulses[1])+'%',xs[1]],['IMPACT   100%',xs[2]]])
  label(ttl,x,132,'17px DM',sky,x===44?'left':'center')
 const sample=[['weave','Runner knit','blaze',.18,-.51],['enamel','Painted enamel','ui-shoe',.205,-.39],['steel','Brushed steel','ui-gear',.16,-.44],['stone','Roof panels','terrace-0',.76,-.38],['tread','Rubber tread','vault-0',.48,-.59]]
 const evidence=[]
 for(const [i,[kind,name,id,rx,ry]] of sample.entries()){
  const y=151+i*154
  box(28,y,W-56,146,15,i%2?'#1c3554':'#172e4e')
  label(name.toUpperCase(),46,y+71,'27px Relay','#fffde7')
  label(id,46,y+98,'16px DM',lime)
  const maps=kit.surfaces[kind]
  for(const [q,tex] of [maps.map,maps.normalMap,maps.mask].entries()){
   const cell=document.createElement('canvas');cell.width=cell.height=128
   const pixels=tex.image.data
   cell.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels),128,128),0,0)
   c.save();c.beginPath();c.roundRect(243+q*131,y+17,112,112,9);c.clip()
   c.drawImage(cell,243+q*131,y+17,112,112);c.restore()
  }
  const subject=models[id].clone()
  subject.rotation.set(rx,ry,0,'YXZ')
  const bounds=new T.Box3().setFromObject(subject),size=bounds.getSize(new T.Vector3())
  const scale=Math.min((w-31)/size.x,(h-22)/size.y)
  subject.scale.setScalar(scale);subject.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-scale)
  scene.add(subject)
  const coverage=[]
  for(const [q,impact] of pulses.entries()){
   const x=xs[q]-w/2,yp=y+4
   const bg=c.createLinearGradient(0,yp,0,yp+h);bg.addColorStop(0,'#b7dcf5');bg.addColorStop(1,'#e6f6f4')
   box(x,yp,w,h,11,bg)
   kit.set(w,h,impact,false)
   gpu.render(scene,cam)
   c.drawImage(gpu.domElement,x,yp)
   t.clearRect(0,0,w,h);t.drawImage(gpu.domElement,0,0)
   const data=t.getImageData(0,0,w,h).data
   let alpha=0
   for(let j=3;j<data.length;j+=4)alpha+=data[j]/255
   coverage.push(Math.round(alpha*10)/10)
  }
  evidence.push({id,kind,pulses,coverage});scene.remove(subject)
 }
 label('ORM packs occlusion, roughness and metalness. The last three columns use the same camera and pose.',42,H-26,'17px DM',sky)
 window.review=evidence
}
run().catch(e=>{window.review={error:String(e)}})
