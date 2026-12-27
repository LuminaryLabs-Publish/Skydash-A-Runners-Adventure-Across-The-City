"""Rebuild the staged game from a Git archive. Use a local checkout of the pinned engine."""
import hashlib,json,os,subprocess,tempfile
from pathlib import Path
root=Path.cwd()
def digest(file):return hashlib.sha256(Path(file).read_bytes()).hexdigest()
def read(file):return json.loads(Path(file).read_text())
pin=read('kit/effect-receipt.json')['pin']
engine=Path(os.environ['NEXUS_ROOT']).resolve()
assert subprocess.check_output(['git','rev-parse','HEAD'],cwd=engine,text=True).strip()==pin
candidate=read('proof/candidate.json')
assert digest('index.html')==candidate['game']
with tempfile.TemporaryDirectory() as tmp:
 t=Path(tmp)
 tree=subprocess.check_output(['git','write-tree'],text=True).strip()
 archive=t/'game.tar'
 subprocess.run(['git','archive','--format=tar','-o',archive,tree],check=True)
 subprocess.run(['tar','xf',archive],cwd=t,check=True)
 def run(*args):
  subprocess.run(args,cwd=t,check=True,env={**os.environ,'NEXUS_ROOT':str(engine)})
 assert not (t/'kit/models').exists() and not (t/'node_modules').exists()
 run('npm','ci','--offline','--no-audit','--no-fund')
 run('npm','run','build')
 count=len(list((t/'kit/models').glob('*.glb')))
 assert count==470
 run('npm','run','terrain')
 run('npm','run','express')
 run('npm','run','courses')
 run('npm','run','effects')
 run('blender','-b','--factory-startup','-t','2','--python-exit-code','1','-P','kit/mobile.py')
 run('npm','run','build')
 run('npm','test')
 results={}
 for file in ['index.html','proof/candidate.json','src/terrain.json','kit/terrain-receipt.json','src/express.json','kit/express-receipt.json','src/runner-parts.json','src/encounters.json','src/effect-atlas.json','kit/effect-receipt.json','src/engine-runtime.mjs','proof/v21/tests.json','proof/v21/escape-runs.json','proof/v21/daily-runs.json']:
  assert digest(file)==digest(t/file),file
  results[file]=digest(file)
 data={'build':candidate['game'],'recoveredGLBs':count,'source':'Staged Git archive, empty dependency and model directories','npmCiOffline':True,'nexusPin':pin,'presetCount':sum(read('kit/effect-receipt.json')['families'].values()),'verifiedByteMatches':results}
 Path('proof/rebuild.json').write_text(json.dumps(data,indent=2))
 print('Clean build verified',data['build'],len(results),'identical files')
