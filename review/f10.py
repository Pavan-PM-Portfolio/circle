from h import *
with sync_playwright() as p:
    b,pg=start(p)
    go(pg,'#/sales/search?type=leads')
    print(pg.evaluate("(()=>{const a=document.querySelector('main .card');const f=[...document.querySelectorAll('main input, main select')].filter(e=>e.closest('aside,.dp-filters,form'));return f.length+' controls; groups: '+[...new Set(f.map(e=>(e.closest('fieldset')?.querySelector('legend')?.textContent||e.closest('label')?.textContent||e.name||'').trim().slice(0,30)))].join(' / ')})()"))
    b.close()
