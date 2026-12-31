import {Object3D,Group,Vector3,PerspectiveCamera} from 'three'
import {makeRun} from '../../../src/sim.mjs'
import {chaseCamera} from '../../../src/camera.mjs'
import {center} from '../../../src/bezier.mjs'
import {courseRoof} from '../../../src/rules.mjs'
import {streetsAbove} from '../../../src/skyline-view.mjs'
import {axis} from '../../../src/lanes.mjs'
import assert from 'node:assert/strict'
function flag(out,block,kind,...details){
 out.count++
 if(out.issues.length<15)out.issues.push({node:out.node,block,kind,details,source:'kit/Flightline.nexus',provider:'kit/parcours.mjs',view:'src/skyline-view.mjs'})
}
function overlap(a,b){
 const lo=Math.max(a.z-a.d/2,b.z-b.d/2),hi=Math.min(a.z+a.d/2,b.z+b.d/2)
 if(hi-lo<.025||Math.abs(a.y-b.y)>.0003)return false
 const l=axis(a,lo)-axis(b,lo),h=axis(a,hi)-axis(b,hi)
 return l*h<=0||Math.min(Math.abs(l),Math.abs(h))<(a.w+b.w)/2-.025
}
export function audit(node,fault=false){
 const {s}=makeRun(0,'city',undefined,undefined,{node})
 const out={node,transforms:0,cuts:0,surfaces:0,profiles:[],boxes:[],count:0,issues:[],samples:0,views:0,rays:0,dx:0,dy:0}
 const avatars=new Set()
 for(let i=0;i<20;i++){
  const r=courseRoof(s,i),tops=r.city.surfaces.filter(p=>p.sky)
  if(r.faces)avatars.add(r.sky.profile[0])
  const group=new Group()
  group.matrixAutoUpdate=false;group.matrix.set(1,0,-r.bend,r.origin,0,1,0,0,0,0,1,0,0,0,0,1)
  const {trim}=streetsAbove(s,r,()=>{const p=new Object3D();group.add(p);return p},()=>new Object3D())
  if(fault&&i===0)tops.push({...tops[0]})
  for(const [j,p] of tops.entries())for(let k=0;k<j;k++)if(overlap(p,tops[k]))flag(out,i,'coplanar landing',p.key,tops[k].key,p.tag,tops[k].tag)
  out.surfaces+=tops.length;out.boxes.push(group.children.length)
  for(const z of [0,10,17.01,23,33.8]){
   group.updateMatrixWorld(true);trim(r.base+z,r.y)
   const seen=new Set()
   for(const p of group.children){
    if(!p.visible){out.cuts++;continue}
    const e=p.matrixWorld.elements
    if(!(e[0]>0&&e[5]>0&&e[10]>0&&e.every(Number.isFinite)))flag(out,i,'clipped or invalid solid',z,e)
    const key=[0,5,8,10,12,13,14].map(k=>Math.round(e[k]*1e5)).join(',')
    if(seen.has(key))flag(out,i,'duplicate solid',z,key)
    seen.add(key);out.transforms++
   }
  }
 }
 out.profiles=[...avatars]
 out.maxFourBlocks=Math.max(...out.boxes.map((_,i)=>out.boxes.slice(i,i+4).reduce((a,v)=>a+v,0)))
 // Keep the tighter art limit despite allocating 4096 for extras and the next ward.
 if(out.maxFourBlocks>=3072)flag(out,-1,'render capacity',out.maxFourBlocks)
 const p=new Vector3(),views=[[16/9,1,false],[390/844,1.64,false],[844/390,.9,false],[1,1,true]].map(([a,k,reduce])=>[new PerspectiveCamera(52,a,.14,850),k,reduce])
 function sample(s,t,i){
  out.samples++
  for(const [cam,k,reduce] of views){
   chaseCamera(cam,s,k,reduce);cam.updateMatrixWorld(true)
   const x=center(s,s.z)+s.x,y=s.y+1.04
   p.set(x,y,-s.z).project(cam)
   if(!Number.isFinite(p.x+p.y+p.z)||Math.abs(p.x)>.80||Math.abs(p.y)>.87||p.z<0||p.z>1)flag(out,i,'framing',t,k,p.toArray())
   out.dx=Math.max(out.dx,Math.abs(p.x));out.dy=Math.max(out.dy,Math.abs(p.y));out.views++
   const eye=cam.position
   for(const u of [0,.25,.5,.75,.9,.95]){
    const z=-eye.z*(1-u)+s.z*u
    if(z<0||z>=680)continue
    const r=courseRoof(s,Math.floor(z/34)),cx=eye.x*(1-u)+x*u-center(s,z),cy=eye.y*(1-u)+y*u
    out.rays++
    for(const q of r.city.surfaces){
     if(!q.sky||q.y<cy+.02||Math.abs(z-q.z)>q.d*.5-.015||Math.abs(cx-axis(q,z))>q.w*.5-.015)continue
     if(q.kind==='shaft'&&z<s.z-.57)continue
     if(q.kind==='perch'&&z<s.z-.57+Math.max(0,Math.min(.68,(q.y-s.y-.16)*.92)))continue
     if(q.kind!=='shaft'&&cy<q.y-.25)continue
     flag(out,i,u===0?'eye clip':'sightline risk',t,k,q.key,q.kind,u)
    }
   }
  }
 }
 return {out,sample}
}
export function canary(){
 const {out}=audit(0,true)
 assert(out.issues.some(x=>x.kind==='coplanar landing'))
}
