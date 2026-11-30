from h import *
with sync_playwright() as p:
    b,pg=start(p)
    for r in ['#/sales/search?type=leads','#/sales/search?type=accounts','#/recruiter/search']:
        go(pg,r)
        print(r, pg.evaluate("[...document.querySelectorAll('main aside h3, main .dp-fh, main fieldset legend, main label.strong, main .dp-flabel, main details summary, main h3')].map(e=>e.textContent.trim()).filter(Boolean).join(' | ')"))
    # typeahead keyboard
    go(pg,'#/feed'); pg.click('#gsearch'); pg.keyboard.type('prod'); pg.wait_for_timeout(500)
    pg.keyboard.press('ArrowDown'); print('ta', pg.evaluate("document.querySelector('#gsearch').getAttribute('aria-activedescendant')"), pg.evaluate("document.querySelectorAll('#typeahead [role=option]').length")); shot(pg,'typeahead')
    pg.keyboard.press('Escape')
    # Me menu + launcher
    go(pg,'#/feed'); pg.click('text=For Business'); pg.wait_for_timeout(600); shot(pg,'launcher'); print('launcher focus',foc(pg))
    pg.keyboard.press('Escape');pg.wait_for_timeout(300);print('ret',foc(pg))
    # post more menu keyboard
    m=pg.locator('main [data-act="a.post.more"]').first; m.focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(400)
    print('menu',foc(pg), pg.evaluate("[...document.querySelectorAll('.popover [role=menuitem], .popover button')].map(b=>b.textContent.trim())"))
    pg.keyboard.press('ArrowDown');print('down',foc(pg));pg.keyboard.press('Escape');pg.wait_for_timeout(200);print('ret',foc(pg))
    # profile views free vs premium
    go(pg,'#/me/profile-views?range=365'); shot(pg,'pv365')
    b.close()
