"""Summarize a full, unstepped ?profile=shift capture from a phone.
This sanity check cannot identify hardware or replace device thermal measurements.
"""
import json,sys
from pathlib import Path
if len(sys.argv)<2:raise SystemExit('Usage: python3 tests/device-report.py phone.json [...]')
failed=False
for filename in sys.argv[1:]:
 data=json.loads(Path(filename).read_text())
 rows=data['minutes'];total=data['total']
 if (data['mode']!='Automated shift' or data['activeTicks']!=18000 or data['rescued']!=193
     or data['result']!='win' or len(rows)!=5 or not 290<=total['seconds']<=315
     or any(not row or row.get('intervals',0)<60 for row in rows)):
  raise SystemExit('Incomplete or different route in '+filename)
 print(filename,data['environment'],data['viewport'])
 print('Min      FPS     p95 ms   >25ms   submit ms     GPU ms   JS MiB   viewport')
 for row in rows:
  print('%3d   %6.2f   %7.2f   %5d   %9.2f   %8s   %6s   %s'%(row['minute'],row['fps'],row['p95Ms'],row['over25ms'],row['worldSubmitMs'],row['gpuMs'],row['heapMiB'],','.join(row['worldBuffers'])))
 ok=total['fps']>=59.5 and all(r['fps']>=59 for r in rows)
 print('Overall',total['fps'],'FPS with',total['estimatedMissed60Hz'],'estimated missed 60 Hz refreshes')
 print('Sustained frame-rate target', 'PASS' if ok else 'BELOW TARGET','· hardware and temperatures require independent verification')
 failed|=not ok
sys.exit(int(failed))
