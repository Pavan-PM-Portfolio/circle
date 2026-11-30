# Circle - SPEC (wave 1-4, one delivery)

Circle is a clean-room professional network with LinkedIn top-tier parity (Premium, Recruiter, Sales Navigator, Pages, Learning, Ads, Admin), rendered in Apple HIG (Liquid Glass era). Sample data, saved in the browser. Ships as ONE self-contained HTML file published as a private artifact.

Parity inventory: `research/02-inventory.md` (every row is Must). Design rules: the user's design-and-ux-standards, Apple section + Part B/C. Summary of what matters most is below.

## Repo layout and ownership (one owner per file)
| Path | Owner | Notes |
|---|---|---|
| `src/base.css`, `src/core.js`, `src/data.js`, `src/shell.js`, `build.sh`, `check.py`, `docs/SPEC.md` | Lead | READ-ONLY for engineers. Needs go in `docs/requests-<x>.md` |
| `src/modules/a-social.js` + `.css` | Engineer A | Feed, posts, profile, network, notifications, hashtags, saved |
| `src/modules/b-msgjobs.js` + `.css` | Engineer B | Messaging, InMail, search, jobs, Easy Apply, job posting, Premium |
| `src/modules/c-business.js` + `.css` | Engineer C | Company pages + page admin, groups, events, newsletters/articles, learning, creator analytics |
| `src/modules/d-pro.js` + `.css` | Engineer D | Recruiter, Sales Navigator, Campaign Manager (ads), Settings, Admin centre + automation rules |

Every module is a single IIFE: `(function(){ 'use strict'; const { html, icon } = C; ... })();`. Each module is loaded in its own `<script>` tag after core, before `C.boot()`.

## Build and check
- Build your own copy: `OUT=dist/<x>.html ./build.sh` (x = a, b, c, d). Never write to `dist/index.html` - that belongs to the Lead.
- Check: `python3 check.py --html dist/<x>.html --only '#/<yourprefix>' --shots shots/<x>` (sizes 1440,1024,700,390; light+dark). Use `--only` once per prefix or omit it to run all. Target: `"failures":0`.
- LOOK at screenshots with the Read tool. Iterate until an Apple design reviewer would pass it.
- Push sample URLs for every route you own into `C.checkRoutes` (e.g. `C.checkRoutes.push('#/in/u3', '#/in/me')`), including query-state variants.

## Core API (see src/core.js for full signatures)
- Templating: ``html`...` `` auto-escapes; nest `html` results, arrays, `C.raw(trustedString)`. Render functions return an `html` value.
- Router: `C.route('/in/:id', { title: (p,q) => '...', render: (params, query) => html`...`, mount?: (mainEl, params, query) => {} })`. Hash routes: `#/in/u3?tab=x`. `C.go('#/x')`, `C.setQuery({ tab:'x' })` (re-renders keeping scroll), `C.rerender()`.
- Actions: markup `data-act="a.post.like" data-id="p1"` -> `C.act('a.post.like', (el, ev) => {})`. Also `data-change`, `data-input`, and `<form data-submit="x">` -> `C.act('x', (form, ev, data) => {})`. PREFIX every action name with your letter (`a.`, `b.`, `c.`, `d.`).
- Store: `C.db` (persisted), `C.col(name)`, `C.get(name,id)`, `C.where(name,fn)`, `C.insert(name,obj)` (unshift, sets id/createdAt, saves), `C.update(name,id,patch)`, `C.remove(name,id)`, `C.save()`. Seed your own collections with `C.seedExtra.push((db, rnd, h) => { db.myCol = [...] })` (h = { pick, pickN, now, D, H, users, companies, skillPool, cities, schools }). Bump nothing; the Lead bumps `C.SEED_VERSION` at integration.
- People: `C.me()`, `C.user(id)`, `C.company(id)`, `C.isConn`, `C.connsOf`, `C.degree`, `C.degreeLabel`, `C.mutuals`, `C.follows(id)`, `C.toggleFollow(id)`, `C.plan()`, `C.hasPremium()`, `C.db.meta.inmailCredits`.
- Side effects: `C.notify({ type, actor, text, ref, kind })`, `C.audit(action, detail)` - emit an audit event for every create/update/delete an admin would care about.
- UI: `C.avatar(obj, size, {presence, ring, square})`, `C.icon(name, size)` (names in core `P` map; request new ones), `C.toast(msg, undoFn)` (Undo over confirm), `C.confirm({title, body, ok, danger}) -> Promise<bool>` (irreversible only), `C.dialog({ title, body, foot, size:'wide'|'narrow', drawer:true, onMount(root, close) })`, `C.menu(anchorEl, items)`, `C.ui.empty(icon,title,text,action)`, `C.ui.seg(items,current,act)`, `C.ui.segLinks`, `C.ui.stat`, `C.ui.spark`, `C.ui.lineChart(series, labels)`, `C.ui.barList(rows)`, `C.fmt.{num,compact,inr,pct,date,datetime,time,ago,agoLong,plural}`, `C.announce(msg)`.
- Badges in the top bar: `C.badge('feed'|'network'|'jobs'|'messages'|'notifications', () => count)`.
- Launcher: `C.tool({ label, icon, href, desc, group })` - groups: 'Hire', 'Sell', 'Market', 'Learn', 'Manage'.

## Cross-module contracts (implement yours; call others' defensively: `C.feed?.postCard ? ... : ''`)
- A provides `C.feed.postCard(post)` -> html (full post card with actions) and `C.feed.composer(opts)` (opens composer dialog; opts.asCompany = companyId, opts.group = groupId, opts.prefill). A provides `C.profileCard(user)` (small person card with Connect/Follow/Message).
- A provides `C.connect(userId)` (opens "Add a note?" dialog, creates invitation).
- B provides `C.openChat(userIdOrIds, { inmail })` -> navigates to the conversation (creates if needed; InMail consumes a credit for non-connections).
- B provides `C.jobs.card(job)` -> compact job row html. C uses it on company Jobs tab.
- C provides `C.companyCard(company)` -> html. B uses it in search.
- D owns `#/settings` (theme toggle lives there too, via `C.setTheme`) and `#/admin`.

## Route map
- A: `/feed` (`?sort=recent`, `?compose=1` opens composer), `/post/:id`, `/in/:id` (`me` = current user; sections, edit dialogs per section, `?tab=activity`), `/in/:id/activity`, `/mynetwork`, `/mynetwork/invitations` (`?tab=sent`), `/mynetwork/connections`, `/mynetwork/following`, `/notifications` (`?filter=jobs|posts|mentions`), `/me/profile-views`, `/hashtag/:tag`, `/saved`.
- B: `/messaging`, `/messaging/:id`, `/search` (`?q=&type=people|posts|jobs|companies|groups|events|courses` + filters), `/jobs`, `/jobs/search` (filters in query), `/jobs/view/:id`, `/my-items/jobs` (`?tab=saved|applied|interviewing|archived`), `/jobs/post`, `/jobs/manage/:id` (applicants), `/premium`.
- C: `/company/:id` (`?tab=home|about|posts|jobs|people|life|insights`), `/company/:id/admin` (`?tab=edit|admins|analytics|followers`), `/pages` (pages I admin + create page), `/groups`, `/groups/:id`, `/events`, `/events/:id`, `/newsletters`, `/newsletter/:id`, `/article/:id`, `/learning`, `/learning/course/:id`, `/learning/paths`, `/analytics` (creator analytics: content, audience, profile).
- D: `/recruiter`, `/recruiter/project/:id` (pipeline kanban + list), `/recruiter/search`, `/recruiter/assistant`, `/recruiter/inbox`, `/recruiter/reports`, `/sales`, `/sales/search` (`?type=leads|accounts`), `/sales/lead/:id`, `/sales/account/:id`, `/sales/lists`, `/sales/inbox`, `/ads`, `/ads/campaign/:id`, `/ads/new` (wizard), `/ads/forms`, `/settings` (`?s=account|security|visibility|privacy|ads|notifications|subscriptions`), `/admin` (`?tab=members|roles|audit|automation|export`).

## Design rules (non-negotiable)
- Apple look: content is the hero; glass ONLY on floating chrome (top bar, tab bar, popovers) - never on cards. Cards = `.card` (white / #1C1C1E, radius 18, soft shadow, structure from fills not borders). One accent (`--accent`) for primary actions, selection, links and focus only. Near-black text. Semibold headlines.
- Buttons: `.btn` (plain fill) -> `.btn.tinted` -> `.btn.prominent` (max 1-2 prominent per view). **Title Case** button and menu labels, starting with a verb ("Send Message", "Save Job"). Help text and descriptions sentence case. Text links like "Show All" use `.link-chev`.
- Segmented control `.seg` for 2-6 view switches; underline `.tabs` for in-page sections. Switches only inside list rows. Inset grouped lists for settings (`.card > .list`).
- NO italics anywhere (user rule). No emoji in UI. No ALL CAPS. No gradients (except the tiny premium mark). No AI-looking stock faces - avatars are initials.
- Tokens only - never hard-code hex in module CSS except data-viz series colours. Every screen correct in light AND dark.
- Numbers: tabular figures, right-aligned in tables. Money: `C.fmt.inr` (en-IN, lakh grouping). Dates via `C.fmt`.
- Each route has exactly ONE `h1`. Icon-only buttons have `aria-label`. Targets >= 24px (44px on touch for primary controls). Never colour alone for status.
- States for every list: default, empty (first-use + filtered-empty with "Clear Filters"), and realistic data. Undo toast for reversible actions; `C.confirm` only for irreversible ones (title names the action and count).
- Responsive: 1440 / 1024 / 700 / 390 with no horizontal page scroll. Use `.l3` (left rail / main / right rail), `.l2`, `.l2l`, `.l1`. On phones: one column, sheets come from the bottom (core does this), tables scroll inside `.table-wrap` or become cards.
- Copy: concise and confident; no "Oops", no "Please", no exclamation marks in UI chrome. Indian context: INR, lakh/crore, IST, en-IN dates.

## Definition of done (each engineer)
- Every inventory ID you own works end to end with sample data and persists (reload keeps changes).
- `check.py` on your routes: 0 failures at 4 sizes x 2 themes. No console errors.
- You looked at screenshots of every route (at least 1440 light, 390 dark) and fixed what looked off.
- Return under 200 words: built (IDs), unfinished, requests.
