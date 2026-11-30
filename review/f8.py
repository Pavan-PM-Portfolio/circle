from h import *
R=['#/feed','#/in/me','#/recruiter/project/rp1','#/sales/account/kestrel','#/ads/campaign/ca3','#/jobs/search','#/messaging/cv0','#/company/northwind/admin?tab=analytics','#/admin','#/groups/g1']
with sync_playwright() as p:
    for w,th in [(1024,'dark'),(700,'light')]:
        b,pg=start(p,w=w,theme=th)
        for r in R:
            go(pg,r,500); n=r.replace('#/','').replace('/','_').replace('?','_').replace('=','-')
            pg.screenshot(path=D+f's{w}-{n}.png')
        b.close()
