"""Label actual Cycles renders using a separate contact sheet."""
import json,sys
from PIL import Image,ImageFont,ImageDraw,ImageFilter
family=sys.argv[1]
items=json.load(open('factories/'+family+'.nexus'))['recipes']
t=Image.open('../renders/'+family+'-alpha.png').convert('RGBA')
w,h=t.size;cols={'blocks': 10, 'landings': 7, 'motors': 7, 'aircraft': 5, 'railcars': 5, 'elevators': 5, 'links': 5, 'roadbeds': 8, 'fixtures': 5, 'beacons': 5,'traversal':10,'fleet':5,'rigging':5,'facades':8,'gear':5,'hazards':6,'landmarks':10,'navigation':5,'powers':5,'preferences':5,'crew':5,'city':10,'roofs':8,'course':6,'props':7,'motion':5}[family];step=w//cols
f='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
img=Image.new('RGBA',(w,h+100),'#101b32');d=ImageDraw.Draw(img)
d.text((24,24),'SKYDASH   /   CITY KIT' if family not in ['navigation','powers','preferences'] else 'SKYDASH   /   FLOATING ICONS',font=ImageFont.truetype(f,32),fill='#cbff4d')
d.text((w-22,34),{'blocks': '3.1  /  BLOCKS', 'landings': '3.1  /  LANDINGS', 'motors': '3.1  /  MOTORS', 'aircraft': '3.1  /  AIRCRAFT', 'railcars': '3.1  /  RAILCARS', 'elevators': '3.1  /  ELEVATORS', 'links': '3.1  /  LINKS', 'roadbeds': '3.1  /  ROADBEDS', 'fixtures': '3.1  /  FIXTURES', 'beacons': '3.1  /  BEACONS','traversal':'09   ROUTES','fleet':'10   FLEET','rigging':'11   WORKS','facades':'12   FACADE','gear':'13   GEAR','hazards':'07    DANGER','landmarks':'08    DISTRICTS','navigation':'01    NAVIGATION','powers':'02    RUNNER TOOLS','preferences':'03    SETTINGS','crew':'01    CREW + GEAR','city':'02    ARCHITECTURE','roofs':'03    ROOFS','course':'04    PARKOUR','props':'05    CITY LIFE','motion':'06    MOVING PARTS'}[family]+'     /     '+str(len(items))+' GLB',font=ImageFont.truetype(f,19),anchor='ra',fill='white')
for i,m in enumerate(items):
 x=i%cols*step;y=i//cols*step+82
 d.rounded_rectangle([x+6,y+6,x+step-6,y+step-6],radius=13,fill=['#c3e5f4','#ffdfbe','#f4c5bb','#bbefe0'][(i//cols+i)%4])
 d.text((x+step/2,y+step-10),m['id'].upper(),anchor='mb',font=ImageFont.truetype(f,11),fill='#142341')
 d.text((x+17,y+12),str(i+1).zfill(2),font=ImageFont.truetype(f,10),fill='#34506a')
a=t.getchannel('A')
shadow=Image.new('RGBA',t.size,'#1f2039');shadow.putalpha(a.filter(ImageFilter.GaussianBlur(6)).point(lambda x:int(x*.18)))
img.alpha_composite(shadow,(5,81));img.alpha_composite(t,(0,75))
img.convert('RGB').save('../renders/'+family+'.jpg',quality=93)


