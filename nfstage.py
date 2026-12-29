from pathlib import Path
from zipfile import ZipFile
import hashlib,sys,json,re,base64
def prepare(source,folder):
 s=Path(source).read_text()
 p=Path(folder)
 p.mkdir(exist_ok=True,parents=True)
 files={}
 assets=[]
 def lift(m):
  id,b=m.groups()
  name='models.js' if id=='assets' else 'visibility.js' if id=='mobilePack' else 'score.js'
  files.setdefault(name,[]).append("document.getElementById('"+id+"').textContent='"+b+"';\n")
  assets.append((id,len(base64.b64decode(b,validate=True))))
  return '<script type="application/octet-stream" id="'+id+'"></script>'
 s=re.sub(r'<script type="application/octet-stream" id="(assets|mobilePack|track-\d+)">([A-Za-z0-9+/=]+)</script>',lift,s)
 assert len(assets)==12
 extra='<meta name="nimble-loaded" content="manual">'
 s=s.replace('<meta charset="utf-8">','<meta charset="utf-8">'+extra)
 tags=''
 for k,v in files.items():
  (p/k).write_text(''.join(v))
  tags+='<script src="./'+k+'"></script>\n'
 tags+='''<script>
 // Release input only after the game has created its menu.
 (function(){
   const root=document.body
   const gate=new MutationObserver(function(){
    if(root.dataset.ready==='true'||document.getElementById('error')){
     gate.disconnect()
     if(parent!==window)parent.postMessage({type:'nimble-loaded'},'*')
    }
   })
   gate.observe(root,{attributes:true,childList:true,subtree:true,attributeFilter:['data-ready']})
 })()
 </script>
'''
 prefix='id="track-9"></script>'
 assert prefix in s
 s=s.replace(prefix,prefix+'\n'+tags)
 # Keep HTML below the host budget. Retain the original synchronous script
 # position so asset injection and the readiness observer still precede entry.
 if len(s.encode())>=4*1024**2:
  start=s.rindex('<script>')
  end=s.index('</script>',start)
  program=s[start+8:end]
  assert len(program)>2**20 and program in Path(source).read_text()
  files['skydash.js']=[program]
  (p/'skydash.js').write_text(program)
  s=s[:start]+'<script src="./skydash.js"></script>'+s[end+9:]
 assert len(s.encode())<4*1024**2
 (p/'index.html').write_text(s)
 assert set(f.name for f in p.iterdir())==set(files)|{'index.html'}
 print('Nimble HTML5',[(f.name,f.stat().st_size) for f in p.iterdir()],flush=True)
 return assets
if __name__=='__main__':prepare(sys.argv[1],sys.argv[2])

