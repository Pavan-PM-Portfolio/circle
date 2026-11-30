from h import *
with sync_playwright() as p:
    b,pg=start(p)
    go(pg,'#/jobs/view/j0')
    # recruiter keyboard
    go(pg,'#/recruiter/project/rp1')
    cards=pg.locator('main .kcard, main [data-act="d.r.open"]')
    print('cards',cards.count())
    c=pg.locator('main .kcol').first.locator('[tabindex="0"], .kcard').first
    c.focus();print('focus',foc(pg))
    pg.keyboard.press('Shift+ArrowRight');pg.wait_for_timeout(500);print('after',foc(pg))
    print('cols',pg.evaluate("[...document.querySelectorAll('main .kcol')].map(k=>k.innerText.split('\\n').slice(0,2).join(':'))"))
    shot(pg,'rec-kb')
    # Move button
    pg.locator('main button:has-text("Move")').first.click();pg.wait_for_timeout(500);shot(pg,'rec-move-menu');print('focus',foc(pg))
    pg.keyboard.press('Escape');pg.wait_for_timeout(300);print('ret',foc(pg))
    # open drawer
    pg.locator('main .kcol').first.locator('.kcard, [data-act="d.r.open"]').first.click();pg.wait_for_timeout(700);shot(pg,'rec-drawer');print('drawer focus',foc(pg))
    pg.keyboard.press('Escape');pg.wait_for_timeout(300);print('ret',foc(pg))
    # hiring assistant
    go(pg,'#/recruiter/assistant')
    pg.locator('main button:has-text("Find Candidates")').click();pg.wait_for_timeout(3500);shot(pg,'ha-run');shot(pg,'ha-run-full',True)
    print('errs',pg.errs)
    b.close()
