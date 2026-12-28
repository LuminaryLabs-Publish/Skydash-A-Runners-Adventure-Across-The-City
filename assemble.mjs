import { readFileSync,writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const read=f=>readFileSync(f,'utf8')
const html=read('index.html')
const tag='<script src="./models.js"></script>'
const payload=read('models.js').match(/^document.getElementById\('assets'\).textContent='([A-Za-z0-9+/=]+)';\n$/)
if(!payload)throw Error('Invalid model bundle')
const standalone=html.replace('</script>'+tag,()=>payload[1]+'</script>')
if(createHash('sha256').update(standalone).digest('hex')!==JSON.parse(read('proof/candidate.json')).game)throw Error('Release checksum mismatch')
if(html!==standalone)writeFileSync('index.html',standalone)
