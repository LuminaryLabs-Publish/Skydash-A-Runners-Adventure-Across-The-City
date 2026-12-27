"""Stage the 50 terrain designs with the candidate model archive and browser renderer."""
from preview import *
import base64,json,re,subprocess,hashlib
from PIL import Image
root=Path('proof/v30');root.mkdir(parents=True,exist_ok=True)
Path('media').mkdir(exist_ok=True)
game=Path('index.html')
digest=hashlib.sha256(game.read_bytes()).hexdigest()
assert digest==json.loads(Path('proof/candidate.json').read_text())['game']
js=subprocess.check_output(['node_modules/.bin/esbuild','tests/city-gallery.mjs','--bundle','--minify','--format=iife']).decode()
archive=re.search('id="assets">([^<]+)</script>',game.read_text()).group(1)
pack=re.search('id="mobilePack">([^<]+)</script>',game.read_text()).group(1)
file=Path('media/city-gallery.html')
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

 assert len(report['rows'])==50 and sum(r['falls'] for r in report['rows'])==20
 expected=set(json.loads(Path('proof/city3-catalog.json').read_text()))
 observed=set(report['drawn'])
 assert len(expected)==160 and expected<=observed,sorted(expected-observed)
 report['drawn']=sorted(expected&observed)
 report['images']={}
 for key in ['lines-'+str(i) for i in range(5)]:
  shot=root/(key+'.jpg')
  shot.write_bytes(base64.b64decode(p.evaluate('k=>output(k)',key)))
  image=Image.open(shot);image.load()
  assert image.size==(1600,408)
  report['images'][shot.name]=hashlib.sha256(shot.read_bytes()).hexdigest()
 report['build']=digest
 (root/'city-gallery.json').write_text(json.dumps(report,indent=2))
 print("PASS 50 staged routes, 160 visible new models and five four-person falls")
 b.close()
