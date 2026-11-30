from h import *
with sync_playwright() as p:
    b,pg=start(p)
    go(pg,'#/feed')
    # compose via pointer
    pg.click('text=Start a Post');pg.wait_for_timeout(600)
    print('focus after open',foc(pg))
    shot(pg,'compose-open')
    pg.keyboard.type('Testing the composer for review #design')
    # tab cycle focus trap
    seen=[]
    for i in range(30):
        pg.keyboard.press('Tab');seen.append(foc(pg))
    print('tab cycle',seen[:30])
    pg.keyboard.press('Escape');pg.wait_for_timeout(500)
    print('after esc dialogs',pg.evaluate("document.querySelectorAll('dialog[open],.dialog,[role=dialog]').length"),'focus',foc(pg))
    shot(pg,'compose-after-esc')
    # reopen and post
    pg.click('text=Start a Post');pg.wait_for_timeout(600)
    pg.keyboard.type('Review post hello #design')
    btns=pg.evaluate("[...document.querySelectorAll('[role=dialog] button, dialog button')].map(b=>(b.getAttribute('aria-label')||b.textContent).trim())")
    print('dialog buttons',btns)
    shot(pg,'compose-typed')
    pg.click('[role=dialog] button:has-text("Post"), dialog button:has-text("Post")');pg.wait_for_timeout(700)
    shot(pg,'compose-posted')
    print('first post text',pg.evaluate("document.querySelector('main article, main .post')?.innerText.slice(0,120)"))
    # keyboard reaction: focus Like on first post
    likes=pg.locator('main [data-act="a.react"]')
    print('like count',likes.count())
    likes.nth(1).focus();print('focused',foc(pg))
    pg.keyboard.press('Enter');pg.wait_for_timeout(400)
    print('after enter',foc(pg), likes.nth(1).get_attribute('aria-pressed'))
    shot(pg,'react-kb')
    # reaction picker via keyboard? try long-press alternative: ArrowUp / hover
    likes.nth(1).hover();pg.wait_for_timeout(900);shot(pg,'react-hover')
    print('errs',pg.errs)
    b.close()
