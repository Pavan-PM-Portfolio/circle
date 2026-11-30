"""Perf: file size, time from script boot to populated #main, layout shift. Writes qa/perf-results.json"""
import json, os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML = os.path.join(ROOT, 'dist', 'index.html'); URL = 'file://' + HTML
INIT = """(() => { const q = window.__qa = { coreStart: null, bootCall: null, populated: null, cls: 0, shifts: [] };
  let _C; Object.defineProperty(window, 'C', { configurable: true, get(){ return _C; }, set(v){ _C = v; if (q.coreStart == null) q.coreStart = performance.now();
    let _b; Object.defineProperty(v, 'boot', { configurable: true, get(){ return _b ? () => { q.bootCall = performance.now(); return _b(); } : _b; }, set(f){ _b = f; } }); } });
  new MutationObserver(() => { const m = document.getElementById('main'); if (m && !q.populated && m.querySelector('article, .card')) q.populated = performance.now(); }).observe(document, { childList: true, subtree: true });
  new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) { q.cls += e.value; q.shifts.push([Math.round(e.startTime), +e.value.toFixed(4)]); } }).observe({ type: 'layout-shift', buffered: true });
})();"""
res = { 'dist_bytes': os.path.getsize(HTML), 'runs': {} }
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for route in ['#/feed', '#/in/me', '#/jobs/search', '#/recruiter/project/rp1', '#/ads']:
        rows = []
        for i in range(4):
            ctx = b.new_context(viewport={ 'width': 1440, 'height': 900 }); pg = ctx.new_page(); pg.add_init_script(INIT)
            if i > 0:  # warm: store exists
                pg.goto(URL); pg.evaluate("() => { C.db.meta.qaWarm = 1; C.save(); }"); pg.wait_for_timeout(300)
            pg.goto(URL + route); pg.wait_for_timeout(1200)
            pg.mouse.wheel(0, 1500); pg.wait_for_timeout(500)
            m = pg.evaluate("""() => { const q = window.__qa, n = performance.getEntriesByType('navigation')[0], f = performance.getEntriesByName('first-contentful-paint')[0];
              return { cold: !localStorage.getItem('circle.v1') || null, coreStart: +q.coreStart.toFixed(1), bootCall: +(q.bootCall||0).toFixed(1), populated: +(q.populated||0).toFixed(1), bootToMain: +((q.populated||0) - (q.bootCall||0)).toFixed(1), fcp: f ? Math.round(f.startTime) : null, dcl: Math.round(n.domContentLoadedEventEnd), cls: +q.cls.toFixed(4), shifts: q.shifts.slice(0, 4), store: (localStorage.getItem('circle.v1') || '').length } }""")
            m['run'] = 'cold' if i == 0 else 'warm'
            rows.append(m); ctx.close()
        res['runs'][route] = rows
        print(route, [(r['run'], r['bootToMain'], r['fcp'], r['cls']) for r in rows], flush=True)
    b.close()
json.dump(res, open(os.path.join(ROOT, 'qa', 'perf-results.json'), 'w'), indent=1)
print('bytes', res['dist_bytes'])
