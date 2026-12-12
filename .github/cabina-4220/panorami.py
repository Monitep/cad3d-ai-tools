from playwright.sync_api import sync_playwright
from base64 import b64decode
with sync_playwright() as pp:
 b=pp.chromium.launch(args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':960,'height':640})
 p.on('pageerror',lambda e: print(e.stack,flush=True))
 p.route("**/visita.js*",lambda rt:rt.fulfill(path="shot.js",content_type="text/javascript"))
 p.goto('http://127.0.0.1:8304/')
 p.wait_for_selector("body.ready")
 for i in range(6):
  r=b64decode(p.evaluate('window.foto('+str(i)+')').split(',')[1])
  open('cabina-4220/pano/'+str(i)+'.webp','wb').write(r);print(i,len(r),flush=True)
 b.close()
