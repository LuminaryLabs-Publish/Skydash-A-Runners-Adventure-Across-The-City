// Opt-in local frame trace. Performance samples use the game's existing scheduler.
// No network, secondary timer, synchronous readback or waiting for the GPU.
import moves from './shift-inputs.json' with {type:'json'}
export function shiftDriver(){
 let cursor=0
 return (s,input)=>{
  const move=moves[cursor]
  if(!move||move[0]!==s.active)return
  cursor++
  const [,keys,taps]=move
  input.up=+keys.includes('w');input.down=+keys.includes('s')
  input.left=+keys.includes('a');input.right=+keys.includes('d')
  if(taps.includes('j'))input.jump=true
  if(taps.includes('e'))input.act=true
  if(taps.includes('c'))input.slide=true
 }
}
const round=x=>Math.round(x*100)/100
const mean=a=>a.length?round(a.reduce((s,v)=>s+v,0)/a.length):null
export function summarize(list){
 if(!list.length)return null
 const a=list.slice().sort((a,b)=>a-b),n=a.length
 const sum=a.reduce((s,v)=>s+v,0),p=f=>round(a[Math.ceil(n*f)-1])
 return {intervals:n,seconds:round(sum/1000),fps:round(1000*n/sum),medianMs:p(.5),p95Ms:p(.95),p99Ms:p(.99),
  aboveBudget:a.filter(v=>v>1000/60+.05).length,over25ms:a.filter(v=>v>25).length,
  estimatedMissed60Hz:a.reduce((s,v)=>s+Math.max(0,Math.round(v*60/1000)-1),0)}
}
export function profiler(renderer,auto,start){
 const gl=renderer.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
 const badge=document.createElement('button')
 badge.id='performanceReport'
 badge.style.cssText='position:fixed;z-index:10000;bottom:max(6px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);background:#07152ee8;color:#d5ff6b;padding:5px 10px;border:1px solid #d5ff6b65;border-radius:9px;font:12px DM,sans-serif;white-space:nowrap;'
 document.body.append(badge)
 badge.textContent=auto?'Start 5 min benchmark · no save':'Profile · play to measure'
 let state,previous=null,lastUpdate=0,frames,mark,cpu,query,report
 const queries=[]
 const heap=()=>performance.memory?round(performance.memory.usedJSHeapSize/1048576):null
 function discard(){
  for(const [q] of queries)gl.deleteQuery(q)
  queries.length=0
 }
 function reset(s){
  discard();state=s;frames=0;previous=null;lastUpdate=0
  report={mode:auto?'Automated shift':'Manual',environment:navigator.userAgent,viewport:[innerWidth,innerHeight,devicePixelRatio],
   targetMs:16.67,source:'World submission timestamps. CPU includes driver stalls. Optional WebGL timers sample the world draw. Local browser report only.',
   gpuTimers:!!ext,thermal:null,heapStartMiB:heap(),disjoint:0,minutes:[]}
 }
 function pause(){previous=null}
 function begin(s){
  if(state!==s)reset(s)
  mark=performance.now()
 }
 function renderStart(){
  cpu=performance.now()
  if(!ext)return
  if(gl.getParameter(gl.GPU_DISJOINT_EXT)){discard();report.disjoint++}
  while(queries.length&&gl.getQueryParameter(queries[0][0],gl.QUERY_RESULT_AVAILABLE)){
   const [q,bucket]=queries.shift()
   bucket.gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6)
   gl.deleteQuery(q)
  }
  if(frames%30===0&&queries.length<4&&!gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)){
   query=gl.createQuery()
   if(query)gl.beginQuery(ext.TIME_ELAPSED_EXT,query)
  }
 }
 function finish(s,now){
  const index=Math.max(0,Math.floor((s.active-1)/3600))
  const m=report.minutes[index]??={dt:[],sim:[],submit:[],gpu:[],calls:[],triangles:[],buffers:new Set(),level:new Set()}
  if(query){gl.endQuery(ext.TIME_ELAPSED_EXT);queries.push([query,m]);query=null}
  const end=performance.now()
  if(previous!==null&&now>previous)m.dt.push(now-previous)
  previous=now;frames++
  m.sim.push(cpu-mark);m.submit.push(end-cpu)
  m.calls.push(renderer.info.render.calls);m.triangles.push(renderer.info.render.triangles)
  const canvas=renderer.domElement
  m.buffers.add(canvas.width+'x'+canvas.height)
  m.level.add(canvas.dataset.tier)
  if(now-lastUpdate>1000||s.ended){
   lastUpdate=now;m.heap=heap()
   const times=m.dt.slice(-120)
   badge.textContent=(s.ended?'Finished':Math.floor(s.active/60)+'s')+' · '+(times.length?round(1000/mean(times))+' FPS':'sampling')+' · Save JSON'
  }
 }
 function snapshot(){
  const {minutes,...header}=report
  const rows=minutes.map((m,i)=>({minute:i+1,...summarize(m.dt),logicAndHudMs:mean(m.sim),worldSubmitMs:mean(m.submit),gpuSamples:m.gpu.length,
   gpuMs:mean(m.gpu),calls:mean(m.calls),triangles:mean(m.triangles),worldBuffers:[...m.buffers],tiers:[...m.level],heapMiB:m.heap??null}))
  return {...header,worldDraws:frames,activeTicks:state.active,rescued:state.safe,result:state.mode,
   total:summarize(minutes.flatMap(m=>m.dt)),minutes:rows}
 }
 badge.onclick=()=>{
  if(!report){if(auto)start();return}
  const file=new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'})
  const link=document.createElement('a')
  link.href=URL.createObjectURL(file);link.download='Skydash-frame-report.json';link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }
 document.addEventListener('visibilitychange',pause)
 return {begin,renderStart,finish,pause,beginIfNeeded(s){if(state!==s)begin(s)}}
}
