import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page()
    errs=[]
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/circle/dist/index.html')
    pg.wait_for_timeout(800)
    print(json.dumps(pg.evaluate("C.checkRoutes")))
    print(errs)
    b.close()
