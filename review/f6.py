from h import *
with sync_playwright() as p:
    b,pg=start(p)
    go(pg,'#/ads/new?step=1')
    pg.fill('main input[placeholder*="example"]','Review Campaign')
    for i in range(1,8):
        btn=pg.locator('main .btn.prominent')
        t=[x.inner_text() for x in btn.all()];print(i,t,pg.url.split('#')[1])
        shot(pg,f'adw-{i}',True)
        if not btn.count(): break
        btn.last.click();pg.wait_for_timeout(700)
        toast=pg.evaluate("document.querySelector('.toast')?.innerText")
        if toast: print(' toast',toast)
    shot(pg,'adw-end',True)
    # automation rule
    go(pg,'#/admin?tab=automation')
    pg.locator('main button:has-text("Create Rule")').click();pg.wait_for_timeout(700);print('focus',foc(pg));shot(pg,'rule-dialog')
    print(pg.evaluate("[...document.querySelectorAll('[role=dialog] button')].map(b=>(b.getAttribute('aria-label')||b.textContent).trim())"))
    pg.evaluate("(()=>{const i=document.querySelector('[role=dialog] input[type=text], [role=dialog] input:not([type])');if(i){i.value='Review rule';i.dispatchEvent(new Event('input',{bubbles:true}))}})()")
    pg.locator('[role=dialog] .btn.prominent').last.click();pg.wait_for_timeout(600)
    print('dialog open?',pg.evaluate("document.querySelectorAll('[role=dialog]').length"), pg.evaluate("document.querySelector('main').innerText.includes('Review rule')"))
    pg.keyboard.press('Escape');pg.wait_for_timeout(300);print('ret',foc(pg))
    shot(pg,'rule-after')
    # settings theme
    go(pg,'#/settings')
    pg.locator('main button:has-text("Dark")').click();pg.wait_for_timeout(500)
    print('theme',pg.evaluate("document.documentElement.dataset.theme"),pg.evaluate("localStorage.length"))
    pg.reload();pg.wait_for_timeout(600);print('after reload theme',pg.evaluate("document.documentElement.dataset.theme"))
    shot(pg,'settings-dark')
    pg.locator('main button:has-text("Automatic")').click();pg.wait_for_timeout(400);print('auto',pg.evaluate("document.documentElement.dataset.theme"))
    print('errs',pg.errs)
    b.close()
