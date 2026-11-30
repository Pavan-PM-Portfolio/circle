# Circle

A professional network with LinkedIn top-tier parity (Premium, Recruiter with Hiring Assistant, Sales Navigator, Company Pages, Groups, Events, Newsletters, Learning, Campaign Manager, Admin with automation rules). Apple HIG design, light and dark. Vanilla JS, no dependencies, sample data saved in the browser.

## Live

https://pavan-pm-portfolio.github.io/circle/ (GitHub Pages, served from the `gh-pages` branch). `./build.sh` writes `dist/index.html` and copies it to `index.html`.

Deploy an update:

```bash
./build.sh && git add -A && git commit -m "Update Circle" && git push origin main main:gh-pages
```

## Run locally

```bash
cd circle
./build.sh                 # writes dist/index.html (one self-contained file)
open dist/index.html       # macOS (or just double-click it)
```

## Check

```bash
pip install playwright && python3 -m playwright install chromium
python3 check.py           # every route x 1440/1024/700/390 x light/dark -> {"failures":0}
python3 qa/flows.py        # 47 end-to-end flows, one per capability
```

(`check.py` points at /usr/bin/google-chrome; change `executable_path` if your Chrome lives elsewhere.)

## Layout

- `src/base.css`, `src/core.js`, `src/data.js`, `src/shell.js`: design tokens, router, store, UI kit, seed data, top bar
- `src/modules/a-social.*`: feed, posts, profile, network, notifications
- `src/modules/b-msgjobs.*`: messaging, InMail, search, jobs, Easy Apply, Premium
- `src/modules/c-business.*`: company pages, groups, events, newsletters, learning, creator analytics
- `src/modules/d-pro.*`: Recruiter, Sales Navigator, Campaign Manager, settings, admin centre
- `docs/SPEC.md`: API, contracts, routes, design rules
- `research/02-inventory.md`: parity inventory
- `review/review-1.md`, `qa/uat-report.md`: independent review and UAT

Reset the sample data from the Me menu.
