from h import *
with sync_playwright() as p:
    b,pg=start(p)
    go(pg,'#/jobs/view/j0')
    pg.locator('main button:has-text("Easy Apply")').first.click();pg.wait_for_timeout(700)
    for i in range(6):
        pg.evaluate("document.querySelectorAll('[role=dialog] input[type=number]').forEach(e=>{e.value='5';e.dispatchEvent(new Event('input',{bubbles:true}))})")
        pg.evaluate("document.querySelectorAll('[role=dialog] input[type=radio]').forEach(r=>{const n=r.name; if(!document.querySelector('[role=dialog] input[name=\"'+n+'\"]:checked')) r.click()})")
        btn=pg.locator('[role=dialog] .btn.prominent')
        if not btn.count(): break
        print(i,btn.last.inner_text());shot(pg,f'eb-{i}')
        btn.last.click();pg.wait_for_timeout(700)
    shot(pg,'eb-done');print(foc(pg))
    go(pg,'#/my-items/jobs?tab=applied');shot(pg,'myjobs-applied')
    b.close()
