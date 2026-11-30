"""Keyboard / a11y spot checks + axe-core on key routes (light + dark) + perf.
Usage: python3 qa/a11y.py  -> writes qa/a11y-results.json"""
import json, os, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML = os.path.join(ROOT, 'dist', 'index.html')
URL = 'file://' + HTML
AXE = open(os.path.join(ROOT, 'qa', 'node_modules', 'axe-core', 'axe.min.js')).read()
ROUTES = ['#/feed', '#/in/me', '#/in/u3', '#/mynetwork', '#/messaging', '#/notifications', '#/jobs/search', '#/jobs/view/jb30',
          '#/premium', '#/company/northwind', '#/groups', '#/learning/course/' , '#/recruiter/project/rp1', '#/sales/search', '#/ads', '#/settings', '#/admin?tab=audit']
out = { 'keyboard': {}, 'axe': {}, 'perf': {} }

def ok(name, cond, detail=''):
    out['keyboard'][name] = { 'pass': bool(cond), 'detail': detail }
    print(('PASS ' if cond else 'FAIL ') + name + ('  ' + detail if detail else ''), flush=True)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={ 'width': 1440, 'height': 900 })
    pg = ctx.new_page()
    pg.goto(URL); pg.wait_for_timeout(300); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(400)
    cid = pg.evaluate("() => C.col('courses')[0].id")
    ROUTES = [r + cid if r.endswith('course/') else r for r in ROUTES]

    # ---- keyboard ----
    pg.evaluate("location.hash = '#/feed'"); pg.wait_for_timeout(300)
    pg.evaluate("() => document.activeElement && document.activeElement.blur()"); pg.mouse.click(5, 300)
    seq = []
    for i in range(14):
        pg.keyboard.press('Tab'); pg.wait_for_timeout(30)
        seq.append(pg.evaluate("() => { const e = document.activeElement; return (e.getAttribute('aria-label') || e.textContent || e.id || e.tagName).trim().slice(0, 30) + '|' + (e.closest('header') ? 'header' : e.closest('main') ? 'main' : 'other') }"))
    nav_labels = ['Home', 'My Network', 'Jobs', 'Messaging', 'Notifications']
    reached = [l for l in nav_labels if any(s.startswith(l) and s.endswith('header') for s in seq)]
    ok('Tab order: skip link first, then search, then primary nav', seq[0].startswith('Skip') and len(reached) == 5, ' > '.join(seq[:10]))
    # focus visible ring on nav link
    ring = pg.evaluate("() => { const a = document.querySelector('header .nav a'); a.focus(); const s = getComputedStyle(a); return s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.boxShadow.slice(0, 40) }")
    ok('Visible focus indicator on nav link', ('none' not in ring.split(' ')[0]) or ('rgb' in ring), ring)
    pg.mouse.click(700, 500); pg.keyboard.press('Control+k'); pg.wait_for_timeout(80)
    ok('Ctrl+K focuses global search', pg.evaluate("() => document.activeElement.id") == 'gsearch')
    pg.keyboard.press('Escape'); pg.evaluate("() => document.activeElement.blur()")
    pg.keyboard.press('/'); pg.wait_for_timeout(50)
    ok('Slash focuses global search', pg.evaluate("() => document.activeElement.id") == 'gsearch')
    pg.evaluate("() => document.activeElement.blur()")
    # dialog focus trap
    btn = pg.locator('[data-act="a.compose"]').first; btn.focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
    inside = []
    for i in range(25):
        pg.keyboard.press('Tab'); pg.wait_for_timeout(15)
        inside.append(pg.evaluate("() => !!document.activeElement.closest('.scrim')"))
    ok('Dialog traps focus (25 Tabs stay inside composer)', all(inside), str(inside.count(False)) + ' escapes')
    pg.keyboard.press('Shift+Tab'); pg.keyboard.press('Shift+Tab')
    ok('Dialog traps focus on Shift+Tab', pg.evaluate("() => !!document.activeElement.closest('.scrim')"))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    ok('Escape closes dialog', pg.locator('.scrim').count() == 0)
    ok('Focus returns to opener after Escape', pg.evaluate("() => document.activeElement.dataset.act") == 'a.compose', str(pg.evaluate("() => document.activeElement.outerHTML.slice(0, 80)")))
    # menu arrow keys
    mb = pg.locator('[data-act="a.post.more"]').first; mb.focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
    a0 = pg.evaluate("() => document.activeElement.textContent.trim()")
    pg.keyboard.press('ArrowDown'); a1 = pg.evaluate("() => document.activeElement.textContent.trim()")
    pg.keyboard.press('ArrowUp'); a2 = pg.evaluate("() => document.activeElement.textContent.trim()")
    ok('Menu opens with focus on first item; ArrowDown/ArrowUp move', a0 and a1 != a0 and a2 == a0, f'{a0} -> {a1} -> {a2}')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
    ok('Escape closes menu and returns focus to button', pg.locator('.popover').count() == 0 and pg.evaluate("() => document.activeElement.dataset.act") == 'a.post.more')
    # reaction picker by keyboard
    rb = pg.locator('[data-act="a.react"]').first; rb.focus(); pg.keyboard.press('ArrowUp'); pg.wait_for_timeout(150)
    k0 = pg.evaluate("() => document.activeElement.getAttribute('aria-label')"); pg.keyboard.press('ArrowRight'); k1 = pg.evaluate("() => document.activeElement.getAttribute('aria-label')")
    ok('Reaction picker: ArrowUp opens, ArrowRight moves', k0 == 'Like' and k1 == 'Celebrate', f'{k0} -> {k1}')
    pg.keyboard.press('Escape')
    # route change focuses h1
    pg.evaluate("location.hash = '#/jobs'"); pg.wait_for_timeout(300)
    ok('Route change moves focus to h1', pg.evaluate("() => document.activeElement.tagName") == 'H1')
    # typeahead combobox keyboard
    pg.locator('#gsearch').fill(''); pg.locator('#gsearch').press_sequentially('Ana', delay=10); pg.wait_for_timeout(250)
    pg.keyboard.press('ArrowDown'); ad = pg.evaluate("() => document.getElementById('gsearch').getAttribute('aria-activedescendant')")
    ok('Typeahead: ArrowDown sets aria-activedescendant', bool(ad), str(ad))
    pg.keyboard.press('Escape')
    # select-based kanban move by keyboard
    pg.evaluate("location.hash = '#/recruiter/project/rp1'"); pg.wait_for_timeout(300)
    mv = pg.locator('[data-act="d.r.move"]').first; mv.focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(150)
    ok('Kanban card has keyboard Move menu', pg.locator('.popover [role=menuitem]').count() > 2)
    pg.keyboard.press('Escape')

    # ---- axe ----
    tot = {}
    for theme in ['light', 'dark']:
        pg.evaluate(f"() => C.setTheme('{theme}')")
        for r in ROUTES:
            pg.evaluate(f"location.hash = '{r}'"); pg.wait_for_timeout(250)
            if not pg.evaluate("() => !!window.axe"): pg.add_script_tag(content=AXE)
            res = pg.evaluate("""async () => { const r = await axe.run(document, { resultTypes: ['violations'] });
              return r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length, sample: v.nodes.slice(0, 2).map(n => n.target.join(' ') + ' :: ' + (n.failureSummary || '').split('\\n').slice(1, 2).join('')) })) }""")
            out['axe'][theme + ' ' + r] = res
            for v in res:
                k = (v['impact'], v['id'])
                e = tot.setdefault(k, { 'impact': v['impact'], 'id': v['id'], 'help': v['help'], 'nodes': 0, 'routes': [], 'sample': v['sample'] })
                e['nodes'] += v['n']; e['routes'].append(theme + ' ' + r)
            print(theme, r, [(v['impact'], v['id'], v['n']) for v in res], flush=True)
    out['axe_summary'] = sorted(tot.values(), key=lambda e: ['critical', 'serious', 'moderate', 'minor'].index(e['impact'] or 'minor'))

    # ---- perf ----
    out['perf']['dist_bytes'] = os.path.getsize(HTML)
    runs = []
    for i in range(5):
        c2 = b.new_context(viewport={ 'width': 1440, 'height': 900 }); p2 = c2.new_page()
        p2.add_init_script("""(() => { window.__qa = { boot: null, populated: null, cls: 0, shifts: [] };
          new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__qa.cls += e.value; window.__qa.shifts.push([Math.round(e.startTime), +e.value.toFixed(4)]); } }).observe({ type: 'layout-shift', buffered: true });
          const mo = new MutationObserver(() => { const m = document.getElementById('main'); if (m && !window.__qa.boot) window.__qa.boot = performance.now(); if (m && m.querySelector('article, .card') && !window.__qa.populated) { window.__qa.populated = performance.now(); } });
          document.addEventListener('DOMContentLoaded', () => mo.observe(document.body, { childList: true, subtree: true })); })();""")
        if i == 0:
            p2.goto(URL); p2.evaluate('localStorage.clear()')
        t0 = time.time(); p2.goto(URL + '#/feed'); p2.wait_for_timeout(1500)
        m = p2.evaluate("() => { const n = performance.getEntriesByType('navigation')[0]; const fcp = performance.getEntriesByName('first-contentful-paint')[0]; return { dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), fcp: fcp ? Math.round(fcp.startTime) : null, shellMounted: Math.round(window.__qa.boot || 0), mainPopulated: Math.round(window.__qa.populated || 0), cls: +window.__qa.cls.toFixed(4), shifts: window.__qa.shifts.slice(0, 5), storeBytes: (localStorage.getItem('circle.v1') || '').length, firstRun: false } }")
        m['firstRun'] = (i == 0)
        runs.append(m); c2.close()
    out['perf']['runs'] = runs
    # route switch timings
    rt = {}
    for r in ['#/feed', '#/in/me', '#/jobs/search', '#/recruiter/project/rp1', '#/ads', '#/admin?tab=audit', '#/sales/search', '#/analytics']:
        ms = pg.evaluate(f"() => {{ const t = performance.now(); location.hash = '{r}'; C.render(); return performance.now() - t }}")
        rt[r] = round(ms, 1)
    out['perf']['render_ms'] = rt
    print(json.dumps(out['perf'], indent=1))
    b.close()
json.dump(out, open(os.path.join(ROOT, 'qa', 'a11y-results.json'), 'w'), indent=1)
