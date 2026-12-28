"""Package a matched standalone game, all textured GLBs and their shared source tiles."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib,json
base=Path(__file__).resolve().parents[1]
folder=base/'media/portable'
manifest=json.loads((folder/'manifest.json').read_text())
report=json.loads((base/'proof/portable.json').read_text())
sha=lambda v: hashlib.sha256(v).hexdigest()
assert manifest['build']==report['build']==sha((base/'index.html').read_bytes())
assert report['reopened']==len(manifest['roster'])==2320
assert report['mappedParts']==2521 and report['texturePNGs']==len(manifest['textures'])==15
files={r['path']:r['exported'] for r in manifest['roster'].values()}
files.update(manifest['textures'])
sources=sorted([*(base/'kit').glob('*.blend'),*(base/'kit').glob('*.nexus'),*(base/'kit/factories').glob('*.nexus')])
assert len([p for p in sources if p.suffix=='.blend'])==5
out=base/'Skydash-Game-and-Models.zip'
with ZipFile(out,'w',compression=ZIP_DEFLATED,compresslevel=7) as z:
 z.write(base/'index.html','Skydash.html')
 z.writestr('START HERE.txt',"SKYDASH   /   A RUNNER'S ADVENTURE ACROSS THE CITY\r\n\r\nExtract this folder and open Skydash.html in a browser with WebGL 2.\r\nStart Endless to explore three routes. Cross a bridge and jump onto a car or the helicopter H deck.\r\nUse WASD to run, Space to jump or kick, C to slide, E for your ability and P to pause.\r\n\r\nThe Models folder contains the 2320 portable glTF models, textures and import notes.\r\nThe Editable folder includes all five Blender libraries and their Nexus recipes.\r\nYou can move the game anywhere. It contains its own copy of the game assets.\r\n")
 for p in sources:z.write(p,'Editable/'+str(p.relative_to(base)))
 for path in sorted([*files,'manifest.json','README.txt']):
  p=(folder/path).resolve()
  assert p.is_relative_to(folder.resolve()) and p.is_file()
  z.write(p,'Models/'+path)
with ZipFile(out) as z:
 assert z.testzip() is None and len(z.namelist())==len(files)+4+len(sources)
 for p in sources:assert z.read('Editable/'+str(p.relative_to(base)))==p.read_bytes()
 assert sha(z.read('Skydash.html'))==manifest['build']
 for path,h in files.items():
  assert sha(z.read('Models/'+path))==h
print(out.name,out.stat().st_size,sha(out.read_bytes()))
