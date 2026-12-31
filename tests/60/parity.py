"""Recreate the two simulation control trees without internet access."""
from pathlib import Path
import json,shutil,hashlib,subprocess,tempfile
d=Path('proof/v60')
def matches(p,digest):
 assert hashlib.sha256(p.read_bytes()).hexdigest()==digest,p
with tempfile.TemporaryDirectory(dir='.') as tmp:
 a=Path(tmp)/'original';b=Path(tmp)/'migration'
 for path,digest in json.loads((d/'original/files.json').read_text()).items():
  src=d/'original'/path
  if not src.is_file():src=Path(path)
  matches(src,digest)
  (a/path).parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(src,a/path)
 shutil.copytree(a,b)
 for path,digest in json.loads((d/'migration/manifest.json').read_text()).items():
  if path.startswith('src/'):
   src=d/'migration'/path;matches(src,digest);shutil.copyfile(src,b/path)
 shutil.copyfile(d/'migration-runbook.json',b/'src/runbook.json')
 subprocess.run(['node','tests/60/equivalence.mjs',a,b],check=True)
 subprocess.run(['node','tests/60/import53.mjs',a],check=True)
