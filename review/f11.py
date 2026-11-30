from h import *
with sync_playwright() as p:
    b,pg=start(p,w=390,h=844,theme='dark')
    go(pg,'#/jobs/view/j0'); pg.locator('main button:has-text("Easy Apply")').first.click(); pg.wait_for_timeout(800); shot(pg,'m-ea')
    pg.keyboard.press('Escape'); go(pg,'#/recruiter/project/rp1'); pg.locator('main .dp-namebtn').first.click(); pg.wait_for_timeout(800); shot(pg,'m-drawer')
    b.close()
