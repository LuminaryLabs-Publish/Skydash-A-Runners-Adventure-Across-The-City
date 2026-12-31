"""Source distribution. Stock models are losslessly embedded in index.html."""
from pathlib import Path
import sys,hashlib,zipfile
root=Path.cwd()
out=Path(sys.argv[1]).resolve()
assert not out.is_relative_to(root)
out.parent.mkdir(parents=True,exist_ok=True)
def add(p,name):
 if not p.is_file() or p.suffix in ('.tmp','.pyc') or '__pycache__' in p.parts:return
 if p.parts[0]=='proof' and p.parts[1]!='v60' and p.suffix.lower() in {'.png','.webp','.jpg','.jpeg','.mp4','.wav','.gif'}:return
 if p.is_relative_to('kit/models'):return
 assert not p.is_symlink()
 info=zipfile.ZipInfo(name,(2026,12,30,0,0,0))
 info.external_attr=(0o100755 if p.suffix=='.sh' else 0o100644)<<16
 z.writestr(info,p.read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=5)
with zipfile.ZipFile(out,'w') as z:
 for f in ['src','kit','.agent/skydash-kit','tests','media','fonts','soundtrack','proof','index.html','nfstage.py','build.mjs','package.json','package-lock.json',*sorted(Path('.').glob('BUILD*.md'))]:
  p=Path(f)
  assert p.exists(),p
  for q in sorted(p.rglob('*')) if p.is_dir() else [p]:add(q,'game/'+q.as_posix())
 for p in sorted(Path('../check').glob('*.json')):add(p,'check/'+p.name)
with zipfile.ZipFile(out) as f:
 names=f.namelist()
 assert len(names)==len(set(names)) and f.testzip() is None
 assert len([n for n in names if n.startswith('check/')])==9
 if len(sys.argv)>2:
  target=Path(sys.argv[2]);assert not target.exists()
  f.extractall(target)
 print(out.name,len(names),out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
