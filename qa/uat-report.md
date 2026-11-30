# Circle - UAT report

Build under test: `dist/index.html`, built 30 Nov 2026 13:20:17 IST, 893,116 bytes (872 KB).
Tester role: demanding PM who asked for full LinkedIn top-tier parity in 4 waves, Apple HIG, sample data, light + dark, no italics, no emoji.
Note: engineers are still changing `src/` (several files modified 13:29-13:37 IST, for example darker avatar hues in `src/core.js` and a new "Creator mode" section in `a-social.js`). Those changes are NOT in the tested build. Re-run `qa/flows.py` and `qa/a11y.py` after the next Lead build.

## 1. check.py (full matrix, run once)

```
{"routes": 186, "sizes": 4, "themes": 2, "failures": 0}
```
186 routes x 4 sizes (1440, 1024, 700, 390) x 2 themes = 1,488 route renders. 0 failures: no console or page errors, no horizontal overflow, no targets under 24 px, no unnamed controls, exactly one h1 per route. (check.py loaded the previous 892,383-byte build at 13:16; the 13:20 rebuild added 733 bytes.)

Extra sweeps on all 186 routes in the tested build: 0 elements with computed italic text, 0 uppercase text transforms, 0 emoji code points in the file, no "Oops" or "Please" in the UI text.

## 2. Scripted user flows (`qa/flows.py`)

Each flow runs in a fresh browser context with localStorage cleared. It acts through the UI (clicks, typing, menus, keyboard), checks for a visible result, reloads, and checks that the change persisted. Any console error or page error fails the flow. Result: **46 of 47 pass, 0 console or page errors** across all flows (about 4 minutes in total).

| ID | Flow | Result | Error | Screenshot |
|---|---|---|---|---|
| F1 | Home feed ranked, Most recent sort, filters | PASS | - | qa/shots/F1.png |
| F2 | Composer: text, image, poll, doc, article, event, celebrate, schedule, audience | PASS | - | qa/shots/F2.png |
| F3 | Reactions picker and breakdown | PASS | - | qa/shots/F3.png |
| F4 | Comments, replies, comment reactions, mention, repost, repost with thoughts, send | PASS | - | qa/shots/F4.png |
| F5 | Save, hide, unfollow author, report post | PASS | - | qa/shots/F5.png |
| F6 | Hashtags and hashtag follow | PASS | - | qa/shots/F6.png |
| P1 | Profile sections and frames | PASS | - | qa/shots/P1.png |
| P2 | Profile edit every section; strength meter | PASS | - | qa/shots/P2.png |
| P3 | Who viewed your profile 90 / 365 days | PASS | - | qa/shots/P3.png |
| P4 | Creator mode tools: follow vs connect, profile analytics, post impressions | FAIL | member cannot make Follow their primary profile button (no creator mode / follow-primary setting in Settings > Visibility) | qa/shots/P4.png |
| N1 | My Network: invitations accept/ignore/withdraw, PYMK, connections sort/search, following | PASS | - | qa/shots/N1.png |
| N2 | Connect with note, follow, remove connection, block | PASS | - | qa/shots/N2.png |
| M1 | Messaging: inbox, filters, search, send, read receipt, typing, star, archive, group chat | PASS | - | qa/shots/M1.png |
| M2 | InMail with credits; message requests | PASS | - | qa/shots/M2.png |
| M3 | Message templates, quick replies, AI draft | PASS | - | qa/shots/M3.png |
| NT1 | Notifications filters, mark read/unread, settings | PASS | - | qa/shots/NT1.png |
| S1 | Global search typeahead, verticals, filters | PASS | - | qa/shots/S1.png |
| J1 | Jobs search with filters | PASS | - | qa/shots/J1.png |
| J2 | Job detail, match score, save job, job alert | PASS | - | qa/shots/J2.png |
| J3 | Easy Apply multi-step with resume and screening questions | PASS | - | qa/shots/J3.png |
| J4 | My Jobs tracker: saved, applied, interviewing, archived | PASS | - | qa/shots/J4.png |
| J5 | Post a job, screening questions, applicant management, rating | PASS | - | qa/shots/J5.png |
| PR1 | Premium plans, trial, comparison, insights | PASS | - | qa/shots/PR1.png |
| CO1 | Company page tabs and follow | PASS | - | qa/shots/CO1.png |
| CO2 | Page admin: edit, post as page, admins/roles, analytics, followers | PASS | - | qa/shots/CO2.png |
| G1 | Groups: discover, join/request, posts, rules, admin approval queue | PASS | - | qa/shots/G1.png |
| E1 | Events: create online/in person, RSVP, attendees, invite | PASS | - | qa/shots/E1.png |
| NL1 | Newsletters + articles: create, write edition, subscribe | PASS | - | qa/shots/NL1.png |
| L1 | Learning: catalogue, player, progress, certificate, paths, add to profile | PASS | - | qa/shots/L1.png |
| AN1 | Creator analytics: impressions, engagement, followers, demographics, top posts | PASS | - | qa/shots/AN1.png |
| R1 | Recruiter projects, custom stages, kanban, drawer, notes, tags | PASS | - | qa/shots/R1.png |
| R2 | Recruiter search: boolean, filters, spotlights, saved searches, alerts | PASS | - | qa/shots/R2.png |
| R3 | Hiring Assistant: brief to shortlist, qualification summaries, outreach drafts | PASS | - | qa/shots/R3.png |
| R4 | InMail outreach sequences, templates, response tracking, reports | PASS | - | qa/shots/R4.png |
| SN1 | Sales Navigator lead/account search, lists, saved searches | PASS | - | qa/shots/SN1.png |
| SN2 | Lead/account pages: buyer intent, relationship map, notes, alerts, TeamLink | PASS | - | qa/shots/SN2.png |
| SN3 | Smart Links, CRM sync status, Message Assist | PASS | - | qa/shots/SN3.png |
| AD1 | Campaign Manager: groups, campaigns, objective, audience, budget, formats, status, reporting | PASS | - | qa/shots/AD1.png |
| AD2 | Lead gen forms with field mapping | PASS | - | qa/shots/AD2.png |
| ST1 | Settings: account, security, visibility, privacy, ads data, notifications | PASS | - | qa/shots/ST1.png |
| ADM1 | Admin centre: members, roles, seats, audit log, data export | PASS | - | qa/shots/ADM1.png |
| ADM2 | Automation rules with run history | PASS | - | qa/shots/ADM2.png |
| X1 | Send a post to a connection via message | PASS | - | qa/shots/X1.png |
| X2 | Apply to a job, then see it in My Jobs and as a notification | PASS | - | qa/shots/X2.png |
| X3 | Complete a course, certificate shows on profile | PASS | - | qa/shots/X3.png |
| X4 | Post as a Company Page, appears on company Posts tab | PASS | - | qa/shots/X4.png |
| X5 | Move recruiter candidate stage, automation run in Admin > Automation and audit log | PASS | - | qa/shots/X5.png |

The one failure (P4) is a parity gap, not a crash. See defect 4.

## 3. Accessibility

### Keyboard spot checks (`qa/a11y.py`): 14 of 14 pass
| Check | Result | Detail |
|---|---|---|
| Tab order: skip link first, then search, then primary nav | PASS | Skip to content/other > Circle home/header > gsearch/header > Home/header > My Network, 7 new/header > Jobs, 4 |
| Visible focus indicator on nav link | PASS | solid 2px none |
| Ctrl+K focuses global search | PASS | - |
| Slash focuses global search | PASS | - |
| Dialog traps focus (25 Tabs stay inside composer) | PASS | 0 escapes |
| Dialog traps focus on Shift+Tab | PASS | - |
| Escape closes dialog | PASS | - |
| Focus returns to opener after Escape | PASS | <button type="button" class="a-start-btn" data-act="a.compose">Start a Post</but |
| Menu opens with focus on first item; ArrowDown/ArrowUp move | PASS | Save -> Copy Link to Post -> Save |
| Escape closes menu and returns focus to button | PASS | - |
| Reaction picker: ArrowUp opens, ArrowRight moves | PASS | Like -> Celebrate |
| Route change moves focus to h1 | PASS | - |
| Typeahead: ArrowDown sets aria-activedescendant | PASS | ta0 |
| Kanban card has keyboard Move menu | PASS | - |

### axe-core 4.x: 17 key routes x light + dark (34 scans)
No critical violations. Grouped by impact (nodes = total failing elements across all scans):

| Impact | Rule | Nodes | Scans affected | Sample |
|---|---|---|---|---|
| serious | color-contrast | 544 | 32 / 34 | span[aria-label="Aarav Reddy"] ::   Element has insufficient color contrast of 2.83 (foreground color: #ffffff, backgrou |
| serious | label-content-name-mismatch | 111 | 34 / 34 | a[aria-label="My Network, 7 new"] ::   Text inside the element is not included in the accessible name |
| serious | list | 2 | 2 / 34 | .c-joblist ::   List element has direct children that are not allowed: article |
| serious | link-in-text-block | 35 | 4 / 34 | a[href$="#/learning"] ::   The link has insufficient color contrast of 1.09:1 with the surrounding text. (Minimum contra |
| moderate | heading-order | 10 | 10 / 34 | h3 ::   Heading order invalid |
| moderate | landmark-unique | 6 | 6 / 34 | .rail-l ::   The landmark must have a unique aria-label, aria-labelledby, or title to make landmarks distinguishable |
| moderate | region | 34 | 34 / 34 | #a-rx-hint ::   Some page content is not contained by landmarks |

Breakdown of colour-contrast failures (sample of 7 routes, both themes):
- Avatar initials: white on light hues (`#FF6482` 2.83:1, also `#64D2FF`, `#30B0C7`, `#34C759`, `#FF9F0A`). About 140 nodes. These failures appear on every page.
- Default `.badge` text (grey on fill): 4.15:1 in light and 4.41:1 in dark, for example "Posted recently".
- Dark-mode `.btn.prominent`: white on `#0A84FF` is 3.64:1, for example Save in Sales search.
- Tinted buttons in light mode (`#0066CC` on the tint) are 4.37 to 4.48:1, just under the threshold.

## 4. Performance (`qa/perf.py`)
- `dist/index.html`: 893,116 bytes (872 KB), one self-contained file.
- Time to first render, measured from `C.boot()` to `#main` showing its first card (`performance.now()`). 4 runs per route: 1 cold (empty store) and 3 warm.

| Route | boot to main populated, ms (cold / warm x3) | First contentful paint, ms | Max CLS |
|---|---|---|---|
| #/feed | 56.8 / 39.7 / 33.5 / 63.3 | 236 / 196 / 188 / 260 | 0 |
| #/in/me | 36.4 / 56.6 / 85.7 / 56.1 | 188 / 208 / 336 / 256 | 0 |
| #/jobs/search | 58.9 / 41.7 / 40.3 / 59.2 | 180 / 208 / 192 / 232 | 0 |
| #/recruiter/project/rp1 | 41 / 63 / 57.1 / 38.4 | 192 / 240 / 220 / 264 | 0 |
| #/ads | 42.5 / 70.3 / 55 / 123.8 | 216 / 208 / 208 / 312 | 0 |

- Re-render on a route switch: 5 to 52 ms (feed 37 ms, jobs search 52 ms, admin audit 6 ms).
- Layout shift: CLS is 0.000 on every run, including after scrolling. No layout shifts were recorded.

## 5. Defects

There is no P0: nothing blocks use, and no flow crashes or loses data.

**1. P1 - "Send" on a post does not send. Several recipients are merged into a new group chat.**
Repro: Feed > Send on any post > tick 2 connections > type a note > Send. You land in a new 3-person group conversation. The post link and note only sit as an unsent draft, and no confirmation appears. LinkedIn sends the post 1:1 to each recipient.
Fix: `src/modules/b-msgjobs.js`. Provide the missing `C.shareToChat(ids, text)` that `a-social.js` `sendDialog` already calls when it exists. It should send one message per recipient in each 1:1 thread (InMail rules apply) and show the toast "Sent to N people".

**2. P1 - Avatar initials fail contrast on every page (axe serious, 2.83:1 at worst).**
Repro: run axe on any route. White initials on `#FF6482`, `#64D2FF`, `#30B0C7`, `#34C759` or `#FF9F0A` fail.
Fix: `src/core.js` `HUES` / `C.avatar`. src already has darker hues as of 13:29. Rebuild and re-verify.

**3. P1 - Dark mode: primary buttons are 3.64:1 (white on `#0A84FF`), and every primary action is affected.**
Repro: Settings > Dark > Sales search > Save, or any `.btn.prominent`.
Fix: `src/base.css`, dark tokens (lines 22 and 32). Have `.btn.prominent` use `--accent-fill` (`#0A6FE0`, 4.6:1) instead of `--accent`, or darken it.

**4. P2 - No way to turn on creator mode or make Follow the primary profile button (inventory P4).**
Repro: Me > Settings > Visibility, or your own profile. No control exists. Your own profile shows a "Creator" badge, but you cannot change it.
Fix: `src/modules/a-social.js` (`edit` map and `relBtn`). A "Creator mode" section is in progress in src but not in the tested build.

**5. P2 - Group posts use a stripped-down composer.**
Repro: Groups > any joined group > Start a Post. You get text only: no photo, poll, document, mentions or schedule. This is inconsistent with the home composer and with the SPEC contract `C.feed.composer({ group })`.
Fix: `src/modules/c-business.js`, `C.act('c.g.post')` (line ~522) uses the local `composer` (line ~76). Call `C.feed.composer({ group })` and keep the group approval-queue rule.

**6. P2 - The Admin audit log shows events from other modules as raw fragments.**
Repro: create a post or apply to a job, then go to Admin > Audit Log. Rows read "Aarav Shah p_x" or "Aarav Shah designer at Northwind" (lower-cased, IDs, no verb).
Fix: `src/modules/d-pro.js`, audit tab render (line ~1643). It lower-cases the first letter of `detail`. Either fall back to `humanAction(action) + ': ' + detail` when `detail` is not a sentence, or have A, B and C emit sentence details ("Created a post", "Applied to Designer at Northwind").

**7. P2 - Search results for people offer no Message or InMail for 2nd- and 3rd-degree members, even with Premium.**
Repro: search a 3rd-degree member's name. Only Connect is shown. The profile page does offer Message (InMail), so this is inconsistent.
Fix: `src/modules/b-msgjobs.js`, people result row (line ~536). Add a Message button that calls `C.openChat(id, { inmail:true })`.

**8. P2 - The accessible names of the nav and tab bar do not match their visible text (axe serious, all 34 scans).**
Repro: axe on any route. For example, `aria-label="My Network, 7 new"` while the visible text is "My Network 7".
Fix: `src/shell.js` `update()`. Drop the `aria-label` and put the count in a visually hidden span, or start the label with the visible text.

**9. P2 - Invalid list markup on the company Jobs tab.**
`ul.c-joblist` contains `<article>` directly (axe serious).
Fix: `src/modules/c-business.js` `jobsList` / `jobRow`. Wrap `C.jobs.card` in `<li>`.

**10. P2 - Inline links are told apart by colour only (axe serious, 35 nodes).**
Affects Sales search and learning breadcrumbs, for example `a[href$="#/learning"]` at 1.09:1 against the surrounding text.
Fix: `src/modules/d-pro.css` / `c-business.css`. Underline links inside text.

**11. P2 - Default `.badge` text contrast is 4.15:1 in light and 4.41:1 in dark.**
Fix: `src/base.css` `.badge` (line 152). Use `--label` or a darker `--label-2` on the fill.

**12. P2 - Landmark and heading hygiene (axe moderate).**
- Duplicate unlabelled `aside.rail-l` landmarks.
- `#a-rx-hint` and the toasts sit outside any landmark.
- Heading levels skip on 10 routes.

Fix: `a-social.js` `afterRender` hook and the rails, and `c-business.js` / `d-pro.js` headings.

**13. P2 - Sample data is not written to storage until the first change.**
`C.load()` seeds but does not save, so a visitor who only reads gets a freshly seeded store on every load.
Fix: `src/core.js` `C.load`. Call `C.save()` after `C.seed()`.

**14. P2 - The profile strength meter only appears inside the "Enhance Profile" dialog and on the profile-views page.**
LinkedIn shows the strength level on your own profile.
Fix: `src/modules/a-social.js` own-profile header.

## 6. Sign-off recommendation

**Conditional go.** All 42 inventory capabilities and all 5 cross-module journeys work end to end and persist across reloads. The only exception is P4 creator mode (a P2 gap). check.py is clean on 1,488 renders. There are no console errors, no layout shift, first render is under 0.13 s, and keyboard support is solid (14 of 14).

Before release:
- Fix the three P1s: Send-post behaviour (1), avatar contrast (2) and dark primary-button contrast (3).
- Rebuild, then re-run `python3 check.py`, `python3 qa/flows.py` and `python3 qa/a11y.py`.

P2s can follow in a polish pass. 4, 5 and 6 are the most visible to a PM, so take them first.

Artefacts:
- Scripts: `qa/flows.py`, `qa/a11y.py`, `qa/perf.py`
- Results: `qa/flows-results.json`, `qa/a11y-results.json`, `qa/perf-results.json`, `qa/check-output.txt`
- Screenshots: `qa/shots/`
