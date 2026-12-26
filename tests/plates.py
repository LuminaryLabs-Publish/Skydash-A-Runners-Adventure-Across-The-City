from preview import *
from record import act
with sync_playwright() as pw:
 b=browser(pw);p=openpage(b,True,1280,720)
 def st(t=125):p.evaluate('n=>step(n)',t)
 def move(selector):
  r=p.locator(selector).bounding_box();p.mouse.move(r['x']+r['width']/2,r['y']+r['height']/2)
  for _ in range(4):st(70)
 def take(n):
  p.evaluate('document.getAnimations().forEach(a=>a.finish());step(10)')
  st(20);shot(p,n)
 def resize(w,h):
  p.set_viewport_size({'width':w,'height':h});p.evaluate("window.dispatchEvent(new Event('resize'));step(0)")
 st(800);take('title');move('.s-guide');take('hover')
 act(p,'locker');move('[data-action=kit2]');take('powers')
 act(p,'title');act(p,'settings');move('[data-action=shadows]');take('settings')
 act(p,'tab2');take('bindings')
 act(p,'back');act(p,'play');st(0);take('start')
 p.keyboard.down('w');p.keyboard.down('d');st(500);p.keyboard.press('Space');st(811);take('wall')
 p.keyboard.up('d');p.keyboard.press('Space');st(27);take('impact')
 p.keyboard.up('w');act(p,'pause');take('pause');act(p,'title')
 resize(390,844);take('phone-title')
 act(p,'locker');take('phone-kit');act(p,'title');act(p,'settings');act(p,'tab2');take('phone-options')
 act(p,'back');resize(740,360);take('landscape')
 b.close()
