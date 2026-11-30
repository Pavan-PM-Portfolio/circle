"""QA check: every route x 4 sizes x light/dark. Usage: python3 check.py [--shots DIR] [--only PREFIX] [--sizes 1440,390]
Checks: console errors / page errors, horizontal overflow, targets under 24px, unnamed buttons/links, exactly one h1.
Prints JSON summary last: {"routes":N,"sizes":4,"themes":2,"failures":F}"""
import json, sys, os, argparse
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument('--shots', default='')
ap.add_argument('--only', default='')
ap.add_argument('--sizes', default='1440,1024,700,390')
ap.add_argument('--themes', default='light,dark')
ap.add_argument('--html', default='dist/index.html')
a = ap.parse_args()
ROOT = os.path.dirname(os.path.abspath(__file__))
URL = 'file://' + os.path.join(ROOT, a.html)
SIZES = [int(s) for s in a.sizes.split(',')]
THEMES = a.themes.split(',')

AUDIT = r"""() => {
  const out = [];
  const de = document.documentElement;
  if (de.scrollWidth > innerWidth + 1) {
    const offenders = [...document.querySelectorAll('main *')].filter(e => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 && r.width > 0 && getComputedStyle(e).position !== 'fixed' && !e.closest('.table-wrap,.kanban,.seg,.tabs,.hscroll'); }).slice(0, 3).map(e => e.tagName + '.' + [...e.classList].join('.'));
    out.push('overflow ' + de.scrollWidth + '>' + innerWidth + ' ' + offenders.join(','));
  }
  const h1 = document.querySelectorAll('main h1').length; if (h1 !== 1) out.push('h1 count ' + h1);
  document.querySelectorAll('button, a[href], [role=button], input:not([type=hidden]), select').forEach(e => {
    if (e.offsetParent === null && getComputedStyle(e).position !== 'fixed') return;
    const r = e.getBoundingClientRect(); if (!r.width) return;
    const name = (e.getAttribute('aria-label') || e.textContent || e.getAttribute('title') || e.getAttribute('placeholder') || (e.labels && e.labels[0] && e.labels[0].textContent) || e.getAttribute('aria-labelledby') || e.value || '').trim();
    if (!name && e.type !== 'checkbox' && e.type !== 'radio' && e.type !== 'range' && e.type !== 'file') out.push('unnamed ' + e.tagName + ' ' + e.outerHTML.slice(0, 80));
    const inline = e.tagName === 'A' && getComputedStyle(e).display === 'inline' && e.closest('p,li,span,div.small,div.tiny,.clamp2,.clamp3,td,h3,h4,.strong,.muted');
    if (!inline && (r.height < 24 || r.width < 24) && e.type !== 'checkbox' && e.type !== 'radio') out.push('small target ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' ' + e.tagName + ' ' + (name || '').slice(0, 30));
  });
  return [...new Set(out)].slice(0, 12);
}"""

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1440, 'height': 900})
    page = ctx.new_page()
    errors = []
    page.on('console', lambda m: errors.append('console: ' + m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.goto(URL); page.wait_for_timeout(300)
    page.evaluate("() => localStorage.clear()"); page.reload(); page.wait_for_timeout(300)
    routes = page.evaluate("() => ['#/feed', ...new Set(C.checkRoutes)]")
    if a.only: routes = [r for r in routes if r.startswith(a.only)]
    fails = []
    for theme in THEMES:
        page.evaluate(f"() => {{ C.setTheme('{theme}'); }}")
        for w in SIZES:
            page.set_viewport_size({'width': w, 'height': 900})
            for r in routes:
                errors.clear()
                page.evaluate(f"() => {{ location.hash = '{r}'; }}"); page.wait_for_timeout(120)
                issues = page.evaluate(AUDIT) + list(errors)
                if issues: fails.append({'route': r, 'w': w, 'theme': theme, 'issues': issues})
                if a.shots:
                    os.makedirs(a.shots, exist_ok=True)
                    name = r.replace('#/', '').replace('/', '_').replace('?', '_').replace('=', '-').replace('&', '_') or 'root'
                    page.screenshot(path=os.path.join(a.shots, f'{name}-{w}-{theme}.png'), full_page=False)
    b.close()
    for f in fails: print(json.dumps(f))
    print(json.dumps({'routes': len(routes), 'sizes': len(SIZES), 'themes': len(THEMES), 'failures': len(fails)}))
