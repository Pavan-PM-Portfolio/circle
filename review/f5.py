from h import *
with sync_playwright() as p:
    b,pg=start(p)
    go(pg,'#/recruiter/project/rp1')
    k=pg.locator('main .kcard').first; k.focus(); pg.keyboard.press('Enter');pg.wait_for_timeout(700)
    print('dialogs',pg.evaluate("document.querySelectorAll('[role=dialog]').length"),foc(pg));shot(pg,'rec-drawer2')
    pg.keyboard.press('Escape');pg.wait_for_timeout(300);print('ret',foc(pg))
    go(pg,'#/sales/search?type=leads')
    pg.locator('main button:has-text("Save")').nth(1).click();pg.wait_for_timeout(700);shot(pg,'sn-save');print('focus',foc(pg))
    print(pg.evaluate("[...document.querySelectorAll('[role=dialog] button, .popover button')].map(b=>(b.getAttribute('aria-label')||b.textContent).trim())"))
    pg.keyboard.press('Escape');pg.wait_for_timeout(300)
    go(pg,'#/sales/lead/u1');shot(pg,'sn-lead');shot(pg,'sn-lead-full',True)
    # ads wizard
    go(pg,'#/ads/new?step=1')
    for i in range(1,7):
        shot(pg,f'ad-{i}',True)
        btn=pg.locator('main .btn.prominent')
        print(i,[x.inner_text() for x in btn.all()])
        if not btn.count(): break
        btn.last.click();pg.wait_for_timeout(600)
    print(pg.url)
    shot(pg,'ad-end')
    print('errs',pg.errs)
    b.close()
