// Disposable preview for examining many genuine continuations on the same
// GPU context. Never imported into the production app.
import {build} from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
const input=fs.readFileSync('src/main.mjs','utf8')+`
window.reviewSave=file=>{
 world.memory=file.memory;world.run=file.run
 launchCity(true)
 const s=run.s
 return [s.tick,s.town.node,s.z,s.active,s.stats.sections]
}
`
const result=await build({stdin:{contents:input,sourcefile:'review.mjs',resolveDir:path.resolve('src')},format:'iife',bundle:true,minify:true,write:false,target:'es2022',legalComments:'inline'})
const html=fs.readFileSync('index.html','utf8')
const start=html.lastIndexOf('<script>')+8,end=html.lastIndexOf('</script>')
if(!process.env.CAPTURE||start<9||end<=start)throw Error('Need standalone build and CAPTURE directory')
fs.writeFileSync(path.join(process.env.CAPTURE,'review.html'),html.slice(0,start)+result.outputFiles[0].text.replaceAll('</script','<\\/script')+html.slice(end))
