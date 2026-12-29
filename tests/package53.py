from pathlib import Path
import hashlib,zipfile,shutil
files=['index.html','models.js','score.js','visibility.js','skydash.js']
src=Path('dist')
assert sorted(q.name for q in src.iterdir())==sorted(files)
out=Path('../../deliver')
out.mkdir(exist_ok=True)
shutil.copy('index.html',out/'Skydash-5.3-Offline.html')
with zipfile.ZipFile(out/'Skydash-5.3-NimbleFox.zip','w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for f in files:
  i=zipfile.ZipInfo(f,date_time=(2026,1,1,0,0,0));i.external_attr=0o100644<<16
  z.writestr(i,(src/f).read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(out/'Skydash-5.3-NimbleFox.zip') as z:
 assert z.testzip() is None
 z.extractall('../candidate53')
print(hashlib.sha256((out/'Skydash-5.3-NimbleFox.zip').read_bytes()).hexdigest())
