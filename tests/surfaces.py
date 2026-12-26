"""Build an isolated look at the actual production shader and verify increasing pixel coverage."""
from preview import *
from record import digest
import base64,json,re,subprocess
def data(name):return base64.b64encode(Path('fonts/'+name+'.ttf').read_bytes()).decode()
Path('media').mkdir(exist_ok=True)
bundle=subprocess.check_output(['node_modules/.bin/esbuild','tests/surfaces.mjs','--bundle','--minify','--format=iife']).decode()
archive=re.search('id="assets">([^<]+)</script>',Path('index.html').read_text()).group(1)
ui=json.loads(Path('proof/ui.json').read_text())
assert ui['build']==digest
kick=ui['impact']['kick'][1]
html='<!doctype html><meta charset="utf-8"><style>body{margin:0}@font-face{font-family:Relay;src:url(data:font/ttf;base64,'+data('display')+')}@font-face{font-family:DM;src:url(data:font/ttf;base64,'+data('body')+')}</style><body data-kick="'+str(kick)+'"><canvas id="sheet" width="1400" height="974"></canvas><script id="assets" type="application/octet-stream">'+archive+'</script><script>'+bundle.replace('</script','<\\/script')+'</script>'
sample=Path('media/surfaces.html')
sample.write_text(html)
with sync_playwright() as pw:
 b=browser(pw);p=b.new_page(viewport={'width':1400,'height':974})
 p.on('pageerror',lambda err:print(err))
 p.goto(sample.resolve().as_uri());p.wait_for_function('window.review',timeout=90000)
 result=p.evaluate('window.review')
 assert 'error' not in result,result
 p.screenshot(path='proof/surfaces.jpg',type='jpeg',quality=96)
 b.close()
for row in result:
 a,b,c=row['coverage']
 print(row,flush=True)
 assert c>b>a>0
Path('proof/surfaces.json').write_text(json.dumps(dict(build=digest,comparison='Controlled orthographic probe, fixed pose, integrated alpha in pixels',results=result),indent=2))
