"""Read back exported GLB coordinates, independent of the Blender source."""
from pathlib import Path
import json,struct,hashlib,sys
folder=Path(sys.argv[1] if len(sys.argv)>1 else 'kit/models')
def audit(item):
    data=(folder/(item['id']+'.glb')).read_bytes()
    size=struct.unpack_from('<I',data,12)[0]
    doc=json.loads(data[20:20+size])
    def triples(i):
        a=doc['accessors'][i]
        v=doc['bufferViews'][a['bufferView']]
        n=a['count']*(3 if a['type']=='VEC3' else 1)
        offset=size+28+v.get('byteOffset',0)+a.get('byteOffset',0)
        return struct.unpack_from('<'+str(n)+{5126:'f',5123:'H',5125:'I'}[a['componentType']],data,offset)
    cap=0;area=0;rim=0
    for p in doc['meshes'][0]['primitives']:
        pos=triples(p['attributes']['POSITION']);ns=triples(p['attributes']['NORMAL']);indices=triples(p['indices'])
        for j in range(0,len(indices),3):
            ix=indices[j:j+3]
            if min(ns[3*a+1] for a in ix)<.9999:continue
            y=[pos[a*3+1] for a in ix]
            if all(abs(v+.028)<1e-6 for v in y):rim+=1
            if max(abs(v) for v in y)>1e-6:continue
            cap+=1
            (x,z),(a,b),(c,d)=[(pos[i*3],pos[i*3+2]) for i in ix]
            area+=abs((a-x)*(d-z)-(b-z)*(c-x))*.5
    ok=cap==2 and rim==2 and abs(area-(item['width']-.14)*7.94)<1e-4
    return dict(id=item['id'],walkTriangles=cap,lipTriangles=rim,walkArea=round(area,4),ok=ok)
rows=[audit(q) for q in json.load(open('kit/factories/traversal.nexus'))['recipes']]
passed=sum(q['ok'] for q in rows)
assert len(rows)==50
if len(sys.argv)==1:assert passed==50,[q for q in rows if not q['ok']][:2]
else:assert all(q['walkTriangles']>2 for q in rows)
key='before' if len(sys.argv)>1 else 'after'
Path('proof/v41/decks-'+key+'.json').write_text(json.dumps(rows,indent=1))
print(key,len(rows),'models',passed,'with one contact cap and a recessed backing')
