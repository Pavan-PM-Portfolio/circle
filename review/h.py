import json,sys
from playwright.sync_api import sync_playwright
URL='file:///home/claude/circle/dist/index.html'
D='/home/claude/circle/review/flow/'
def start(p,w=1440,h=900,theme='light',clear=True):
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':w,'height':h})
    pg.errs=[]
    pg.on('console',lambda m: pg.errs.append(m.text) if m.type=='error' else None)
    pg.on('pageerror',lambda e: pg.errs.append(str(e)))
    pg.goto(URL);pg.wait_for_timeout(400)
    if clear: pg.evaluate("localStorage.clear()");pg.reload();pg.wait_for_timeout(400)
    pg.evaluate(f"C.setTheme('{theme}')")
    return b,pg
def go(pg,r,t=400): pg.evaluate(f"location.hash='{r}'");pg.wait_for_timeout(t)
def shot(pg,n,full=False): pg.wait_for_timeout(450);pg.screenshot(path=D+n+'.png',full_page=full)
def foc(pg): return pg.evaluate("(()=>{const e=document.activeElement;return e?(e.tagName+'.'+e.className+' ['+(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,40)+']'):'none'})()")
