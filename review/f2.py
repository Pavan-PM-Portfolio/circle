from h import *
with sync_playwright() as p:
    b,pg=start(p)
    go(pg,'#/post/p0')
    shot(pg,'post-p0')
    ta=pg.locator('main textarea, main input[placeholder*="omment"]').first
    print('comment field',ta.count())
    ta.click();pg.keyboard.type('Great point, thanks for sharing');pg.keyboard.press('Enter');pg.wait_for_timeout(500)
    shot(pg,'post-commented')
    print('has comment',pg.evaluate("document.querySelector('main').innerText.includes('Great point, thanks')"))
    # connect
    go(pg,'#/in/u30');shot(pg,'u30')
    btn=pg.locator('main button:has-text("Connect")').first
    print('connect btn',btn.count())
    if btn.count():
        btn.click();pg.wait_for_timeout(600);shot(pg,'connect-dialog');print('focus',foc(pg))
        print(pg.evaluate("[...document.querySelectorAll('[role=dialog] button')].map(b=>(b.getAttribute('aria-label')||b.textContent).trim())"))
        pg.keyboard.press('Escape');pg.wait_for_timeout(400);print('focus return',foc(pg))
    # invitations accept
    go(pg,'#/mynetwork/invitations');shot(pg,'inv')
    acc=pg.locator('main button:has-text("Accept")').first
    print('accept',acc.count())
    acc.click();pg.wait_for_timeout(500);shot(pg,'inv-accepted')
    # message send
    go(pg,'#/messaging/cv0')
    pg.locator('main textarea, main [contenteditable]').first.click()
    pg.keyboard.type('Review test message');pg.keyboard.press('Enter');pg.wait_for_timeout(1500)
    shot(pg,'msg-sent')
    # new message dialog
    pg.locator('[aria-label*="ew message" i], [aria-label*="Compose" i]').first.click();pg.wait_for_timeout(600);shot(pg,'msg-new');print('focus',foc(pg))
    pg.keyboard.press('Escape');pg.wait_for_timeout(300);print('ret',foc(pg))
    print('errs',pg.errs)
    b.close()
