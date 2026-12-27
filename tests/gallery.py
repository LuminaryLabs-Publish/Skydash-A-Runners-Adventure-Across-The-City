"""Exercise every authored encounter and sample every preset using the actual browser renderers."""
from preview import *
import base64,json,re,subprocess,hashlib
from PIL import Image
root=Path('proof/v2');root.mkdir(parents=True,exist_ok=True)
Path('media').mkdir(exist_ok=True)
game=Path('index.html')
digest=hashlib.sha256(game.read_bytes()).hexdigest()
assert digest==json.loads(Path('proof/candidate.json').read_text())['game']
js=subprocess.check_output(['node_modules/.bin/esbuild','tests/gallery.mjs','--bundle','--minify','--format=iife']).decode()
archive=re.search('id="assets">([^<]+)</script>',game.read_text()).group(1)
pack=re.search('id="mobilePack">([^<]+)</script>',game.read_text()).group(1)
file=Path('media/gallery.html')
file.write_text('<!doctype html><style>canvas{width:480px;height:270px}</style><canvas id="capture"></canvas><script id="assets" type="application/octet-stream">'+archive+'</script><script id="mobilePack" type="application/octet-stream">'+pack+'</script><script>'+js.replace('</script','<\\/script')+'</script>')
errors=[]
with sync_playwright() as pw:
 b=browser(pw);p=b.new_page(viewport={'width':512,'height':320})
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:errors.append(e.text[:700]) if e.type=='error' else None)
 p.set_default_timeout(600000)
 p.goto(file.resolve().as_uri(),wait_until='commit')
 p.wait_for_function('window.auditResult')
 report=p.evaluate('window.auditResult')
 assert 'error' not in report and not errors,(report.get('error'),report.get('where'),errors)
 assert len(report['rows'])==100 and len(report['variants'])==30 and len(set(report['ids']))==200
 for key in ['district-'+str(i) for i in range(5)]+['effects']:
  shot=root/(key+'.jpg')
  shot.write_bytes(base64.b64decode(p.evaluate('k=>output(k)',key)))
  image=Image.open(shot);image.load()
  assert image.size==(1440,3400 if key=='effects' else 1130)
 report['game']=digest
 (root/'gallery.json').write_text(json.dumps(report,indent=2))
 print('100 staged layouts, 30 hazard variants, 200 recipes. New GLBs observed',len(report['drawn']))
 b.close()
