from h import *
with sync_playwright() as p:
    b,pg=start(p)
    go(pg,'#/jobs/view/j0')
    pg.locator('main button:has-text("Easy Apply")').first.click();pg.wait_for_timeout(700)
    print('focus',foc(pg))
    for i in range(7):
        shot(pg,f'ea-{i}')
        names=pg.evaluate("[...document.querySelectorAll('[role=dialog] button')].map(b=>(b.getAttribute('aria-label')||b.textContent).trim())")
        print(i,names)
        nxt=pg.locator('[role=dialog] button:has-text("Next"), [role=dialog] button:has-text("Review"), [role=dialog] button:has-text("Submit")')
        if not nxt.count(): break
        # fill required fields
        pg.evaluate("""document.querySelectorAll('[role=dialog] input[required], [role=dialog] select[required], [role=dialog] textarea[required]').forEach(e=>{if(e.type==='radio'){e.click()}else if(e.tagName==='SELECT'){e.selectedIndex=1;e.dispatchEvent(new Event('change',{bubbles:true}))}else if(!e.value){e.value=e.type==='number'?'5':'Yes';e.dispatchEvent(new Event('input',{bubbles:true}))}})""")
        pg.evaluate("document.querySelectorAll('[role=dialog] input[type=radio]').forEach(r=>{const n=r.name; if(!document.querySelector('[role=dialog] input[name=\"'+n+'\"]:checked')) r.click()})")
        nxt.last.click();pg.wait_for_timeout(600)
    print('after',pg.evaluate("document.querySelector('main').innerText.slice(0,400)"))
    shot(pg,'ea-done')
    print('errs',pg.errs)
    b.close()
