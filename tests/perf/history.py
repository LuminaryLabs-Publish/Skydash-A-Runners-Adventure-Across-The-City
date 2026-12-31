"""Reproduce the original 6.0 build using the archived passes in a separate scratch tree."""
from pathlib import Path as P
import hashlib,json,subprocess,shutil,zipfile,tempfile
p=P('proof/v60')
def read(f):return json.loads(f.read_bytes())
assert P('node_modules/esbuild').is_dir(),'Run npm ci first.'
with tempfile.TemporaryDirectory() as folder:
 root=P(folder)/'game';root.mkdir()
 for name in ['index.html','src','tests','kit','media','fonts','soundtrack','build.mjs','package.json','package-lock.json','.agent/skydash-kit']:
  src=P(name);out=root/name
  if src.is_dir():shutil.copytree(src,out,ignore=shutil.ignore_patterns('models','__pycache__'))
  else:shutil.copyfile(src,out)
 shutil.copytree(p,root/p)
 for f in [*P("proof").glob("*.json"),*P("proof").glob("v4[2345]/*.json")]:
  (root/f).parent.mkdir(exist_ok=True,parents=True);shutil.copyfile(f,root/f)
 (root/'node_modules').symlink_to(P('node_modules').resolve(),target_is_directory=True)
 # Restore only files recorded by the previous release. Build the full
 # original page, including the actual models, and check its own verifier.
 tracked={f:step['id'] for step in read(p/'passes.json') for f in step['changes']}
 with zipfile.ZipFile(p/'changes.zip') as archive:
  for f,step in tracked.items():
   dest=root/f
   dest.parent.mkdir(exist_ok=True,parents=True)
   dest.write_bytes(archive.read(step+'/'+f))
 with zipfile.ZipFile('proof/perf/prior-reports.zip') as z:
  for name in z.namelist():
   assert P(name).parent==P('.agent/skydash-kit/reports') and P(name).suffix=='.json'
   (root/name).write_bytes(z.read(name))
 (root/'src/box-stream.mjs').unlink()
 subprocess.run(['node','build.mjs'],cwd=root,check=True)
 assert hashlib.sha256((root/'index.html').read_bytes()).hexdigest()==read(p/'delivery.json')['standalone']
 subprocess.run(['python3','tests/60/verify.py'],cwd=root,check=True)
 print('Previous 6.0 reproduced and verified in isolation.')
