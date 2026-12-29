from grid53 import grid
from pathlib import Path as P
import json
base=P('.agent/skydash-kit/reports')
grid(base/'district.jpg','5.3   /   680 M TO EAST WARD', [('towers',t)for t in [0,480,600,840,1320,2040,2520,3000,3480,4080,4800,4844]],3,300)
if P('../frames/original/log.json').exists():
 grid(base/'before-after.jpg','5.2 ABOVE   /   5.3 BELOW',[(name,t)for t0 in range(0,961,360)for name in ('original','towers') for t in range(t0,t0+360,120)if t<=960],3,336)
if P('../frames/airport/00720.jpg').exists():
 grid(base/'airport-east.jpg','5.3   /   AIRPORT   /   EAST BRANCH',[('airport',t)for t in (120,208,256,332,380,404,480,600,720)],3,336)
