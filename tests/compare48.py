from preview import *
import json,base64,hashlib
p45=Path('proof/v45')
records=json.loads((p45/'passages.json').read_text())
records['downtown']=json.loads((p45/'crossing.json').read_text())
observe=Path('tests/profile.py').read_text().split('observe="""')[1].split('"""')[0]
setup=Path('tests/film45.py').read_text().split('setup="""')[1].split('"""')[0]
target=Path(sys.argv[1]).resolve()/'index.html'
out=Path(sys.argv[2]);out.mkdir(exist_ok=True)
errors=[]
rows={}
with sync_playwright() as pw:
 b=browser(pw)
 name=sys.argv[3]

 q=records[name];p=b.new_page(viewport={'width':960,'height':540});p.set_default_timeout(120000)
 p.add_init_script(observe+';localStorage.setItem("skydash.v1",JSON.stringify({detail:3,shadows:false,distance:'+str(q['distance'])+'}))')
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:300]) if m.type=='error' else None)
 p.goto(target.as_uri());p.wait_for_function('document.body.dataset.ready',polling=80);p.evaluate('document.fonts.ready')
 p.evaluate(setup,dict(node=q['node'],moves=q['moves']));p.evaluate('step(2200);step(0)')
 rows[name]=[]
 marks=sorted(set(range(0,900,30))|{899}|{n+d for n in [535,604,666,740] for d in range(-3,4)})
 if name=='heli':marks=sorted(set(range(0,106,5))|set(range(11,23))|{106}|(set(range(25,31))|set(range(100,107)) if len(sys.argv)>4 else set()))
 if name=='airport':marks=sorted(set(range(0,91,5))|set(range(8,22)))
 for i in marks:
  v=p.evaluate('x=>capture(x)',[4*i,True])
  v['state'].update(p.evaluate('''()=>{let hidden=[];stage.traverseVisible(o=>{for(let a of o.userData.towers||[])if(a.hidden)hidden.push([a.bounds.min.x,a.bounds.max.x,a.bounds.min.z,a.bounds.max.z])});return {cam:[...eye.position.toArray(),...eye.quaternion.toArray(),eye.fov],hidden}}'''))
  rows[name].append(v['state'])
  (out/f'{i:04}.jpg').write_bytes(base64.b64decode(v['frame']))
  if i%150==0:print(i,flush=True)
 (out/'data.json').write_text(json.dumps([rows,errors]))
 b.close()
 assert not errors,errors
