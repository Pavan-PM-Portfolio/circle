# Circle - Independent Review 1 (all 4 waves)

Reviewer: independent senior reviewer (did not build). Build reviewed: `dist/index.html` as of 30 Nov 2026.
Method: `check.py` on all 186 routes at 1440 and 390, light and dark (744 screenshots in `review/shots/all/`, 0 failures). A custom audit (`review/audit.py`, output in `review/audit-out.json`) checked every route in both themes for italics, emoji, gradients, uppercase, glass on cards, button case, prominent-button count and text contrast. Spot checks at 1024 dark and 700 light (`review/flow/grid1024-*.png`, `grid700-*.png`). Flows were run with pointer and keyboard (`review/f1.py` to `f11.py`; screenshots in `review/flow/`).

## Overall score: 7.6 / 10

The build is solid. It is consistent, the dark mode is clean, there are 0 check failures and 0 console errors, and no italics, emoji or uppercase appear anywhere. Glass is used only on the top bar, tab bar and popovers. There is real depth in Recruiter, Ads, Admin and automation. Keyboard kanban moves keep focus, dialogs trap focus and return it after Escape, and there are undo toasts throughout.

The score is held back by four things:
- A few correctness bugs: a missing actor name, a broken rule summary, caret placement in the composer, and a truncated shortlist title.
- Some places break the "one accent / max 1-2 prominent" rule.
- Charts are unreadable on phones.
- Several top-edition parity gaps: Sales Navigator has about 16 filters instead of 30+, there is no Creator mode switch, and the Premium plans contradict the Recruiter and Sales Navigator tiers the app shows.

## Parity coverage per wave (inventory column "Wave")

| Wave | IDs | Coverage | Gaps |
|---|---|---|---|
| 1 | F1-F6, P1-P3, N1, N2, M1, M2, NT1, S1, J1-J4, ST1 (20) | 97% | J2 match score copy contradicts itself. Composer caret bug (F2). |
| 2 | M3, J5, PR1, CO1, CO2, G1, E1, NL1, L1 (9) | 93% | PR1 plans do not include the editions the app shows (Sales Navigator Advanced Plus, Recruiter Corporate). CO1 company Home shows a member's post as a company post. |
| 3 | P4, AN1, R1-R4, SN1-SN3 (9) | 84% | P4 has no Creator mode switch. SN1 has about 16 lead filters and 7 account filters, not 30+. R3 ranking ignores job title, so Head of Marketing ranks first for a Senior PM brief. |
| 4 | AD1, AD2, ADM1, ADM2 (4) | 95% | ADM2 rule summary is broken while the rule is being built. Focus is lost after Create Rule. |
| All | 42 | 93% | |

## Findings (most severe first)

P0 = broken, P1 = off-standard, wrong or a missing Must item, P2 = polish. Counts: P0 3, P1 14, P2 17.

### P0

**1. Sales Navigator lead page alerts have no subject**
- Route and view: `#/sales/lead/u1`, 1440 light.
- Screenshot: `review/flow/sn-lead.png`.
- Problem: The alert reads "shared a post about payments reconciliation" with no name. The account page (line 1099) adds the name; the lead page does not.
- Fix: In `src/modules/d-pro.js`, line 1057, inside the lead page Alerts list, change `${a.text}` to `${u.name} ${a.text}`. Also link the name to `#/sales/lead/${u.id}` the same way the Sales Navigator home does.

**2. Automation rule summary prints broken grammar**
- Route and view: `#/admin?tab=automation` > Create Rule, 1440 light.
- Screenshot: `review/flow/rule-dialog.png`.
- Problem: With the default empty values, the summary reads "When candidate stage changed and to stage is , add tag ." Seeded rules read like machine output too, for example "When campaign budget 80% spent and percent spent is greater than 79".
- Fix: In `src/modules/d-pro.js`, function `ruleSentence` (line 1507):
  - Drop conditions with an empty `value`. Drop actions with an empty `value`, except `pause`.
  - Show "Choose a condition" or "Choose an action" when one is missing.
  - Write triggers in the past tense: "When a candidate moves stage", "When a lead is saved", "When a campaign spends 80% of budget", "When a new application arrives". Put these in the `TRIGGERS` labels used in the sentence.
  - Skip the redundant `percent spent > 79` condition in the seeded "Budget guardrail" rule.

**3. Focus is lost after a dialog that submits and re-renders**
- Route and view: `#/admin?tab=automation` > Create Rule > submit, 1440 light. The same happens in any dialog whose action calls `C.rerender()`.
- Screenshot: `review/flow/rule-after.png`.
- Problem: After the rule is created, `document.activeElement` is BODY. Escape returns focus correctly. Submit does not, because `prev` was replaced in the re-render.
- Fix: In `src/core.js`, `C.dialog` `close()` (line 287):
  - Before opening, store `prevSel = prev?.dataset.act ? '[data-act="'+prev.dataset.act+'"]'+(prev.dataset.id?'[data-id="'+prev.dataset.id+'"]':'') : null`.
  - On close: `(prev && prev.isConnected ? prev : (prevSel && C.qs(prevSel)) || C.qs('main h1'))?.focus()`.
  - Give `main h1` `tabindex="-1"` in the router.

### P1

**4. Fourteen to eighteen prominent buttons on one view**
- Route and view: `#/sales/search?type=leads`, both themes. The same happens on `#/sales/search?type=accounts` and `#/recruiter/search?project=rp1&spot=otw`.
- Screenshot: `review/shots/all/sales_search_type-leads-1440-light.png`.
- Problem: Every result row has a blue `.btn.prominent` "Save". This breaks the max 1-2 prominent rule and makes the page a column of blue pills. The "Saved" state also appears twice, as a badge and as a button.
- Fix: In `src/modules/d-pro.js`, in the Sales Navigator lead and account result row templates:
  - Use `btn sm tinted` with the label "Save Lead" or "Save Account".
  - When saved, show a single `btn sm` labelled "Saved" with a check icon, and remove the green "Saved" badge next to the name.
  - In the Recruiter `spot=` result rows, make "Add to Project" `tinted`.

**5. Charts are unreadable at 390 and 700, and the y-axis uses odd values**
- Routes and views: `#/ads`, `#/analytics`, `#/company/:id/admin?tab=analytics`, `#/ads/campaign/:id`; 390 light and dark.
- Screenshots: `review/flow/m390-0.png` (ads), `review/flow/m390-1.png` (analytics), `review/shots/all/ads-1440-dark.png`.
- Problem:
  - The SVG uses a fixed `viewBox` 640 wide with `font-size=10`. At 350px wide the labels render at about 5px.
  - The y-axis shows 6.3K, 18.8K, 625 and 1.3K, because `nice()` allows a 2.5 multiplier and the grid is split into quarters.
- Fix: In `src/core.js`, `C.ui.lineChart` (line 348):
  - (a) Change `nice` to the steps {1, 2, 5, 10}, and draw the grid at `top/4` only when the result is a round number. Otherwise use 5 steps of `nice(max)/5`.
  - (b) Render the axis labels as HTML outside the SVG: a `.chart-y` column and a `.chart-x` row in `base.css` at 11px `var(--label-2)`. Give the plot SVG `preserveAspectRatio="none"` and `height:${h}px` so its strokes keep their size (`vector-effect="non-scaling-stroke"` on polylines).
  - (c) At 700 and below, show 4 x-labels instead of 7.

**6. Premium plans contradict the tools in the app**
- Route and view: `#/premium`, 1440 light.
- Screenshot: `review/shots/all/premium-1440-light.png`.
- Problems:
  - The user is on Premium Business but has the full Recruiter (Hiring Assistant, custom stages) and Sales Navigator Advanced Plus (TeamLink, Smart Links, CRM sync). The page sells only "Sales Navigator Core" and "Recruiter Lite".
  - "Start Free Trial" is offered on Career, a lower tier the user already has as part of Business.
  - There is no Sales Navigator Advanced or Advanced Plus, Recruiter Corporate, or Learning column. The inventory names the top editions as the reference.
- Fix: In `src/modules/b-msgjobs.js`, in the Premium plans array:
  - Add `Sales Navigator Advanced Plus` and `Recruiter Corporate` with "Contact Sales" actions (`.btn`).
  - Show a "Your Team" or "Included in your organisation" badge, driven by `C.db` seat assignment (`admin` members with Recruiter or Sales Navigator seats).
  - For a lower tier than the current plan, change the CTA to "Switch to Career" (`.btn`, not a trial).

**7. Sales Navigator filters fall well short of 30+ (SN1)**
- Route and view: `#/sales/search?type=leads`, 1440.
- Screenshot: `review/shots/all/sales_search_type-leads-1440-light.png`.
- Problem: The lead filters are Spotlights (5), title, seniority, function, years, company, headcount, industry, geography, degree and school, about 16 in total. Account filters number 7. SN1 requires 30+.
- Fix: In `src/modules/d-pro.js`, extend `LF` (line 947) and the account filter map:
  - Leads: Years in current company, Years in current position, Past company, Company type, Groups, First name, Last name, Profile language, Posted content keywords, Followers of your company, Past customer, Persona, Lead lists, Account lists, People in CRM, People you interacted with, Exclude saved leads, Buyer intent, Recently promoted.
  - Accounts: Annual revenue, Headcount growth, Department headcount, Department headcount growth, Fortune, Technologies used, Number of followers, Job opportunities, Recent activities, Connection, Companies in CRM, Saved accounts, Account lists.
  - Group the filters under collapsible `<details>` sections: Company, Role, Personal, Buyer intent, Best path in, Recent updates, Workflow.

**8. Hiring Assistant ranks the wrong people first and truncates the title**
- Route and view: `#/recruiter/assistant` > Find Candidates, 1440 light.
- Screenshot: `review/flow/ha-run-full.png`.
- Problems:
  - The shortlist header reads "Shortlist for Senior Product Manager in Bengaluru with 5+ years of experie" (cut mid-word).
  - The top match is a Head of Marketing, with a TA Lead second, for a Senior PM brief. Title similarity is weighted at only 10%.
  - The "Lists SQL" phrasing is robotic.
- Fix: In `src/modules/d-pro.js`:
  - `parseBrief` (line 694): take the title with `.split(/[\n.,]|\s+(?:in|with|at|for|who)\s+/i)[0]`, then trim to 60 characters on a word boundary.
  - `qualify` (line 706): change the weights to skills 35, title 30 (using role-family synonyms such as product/PM/program), years 20, location 10 and open to work 5. Exclude candidates with a title score of 0 from "Strong match".
  - Change the strings 'Lists ' to 'Has ' and 'No X on profile' to 'X not on profile'.

**9. Creator mode tools are missing (P4)**
- Routes and views: `#/in/me`, `#/settings`; 1440 light.
- Screenshot: `review/shots/all/in_me-1440-dark.png`.
- Problem: There is a "Creator" badge, but no switch to make Follow the primary button, no topics ("Talks about #x") and no creator tools entry. P4 requires follow-vs-connect.
- Fix:
  - In `src/modules/a-social.js`, in the profile intro (around line 711), add an `a.ed` section "Creator Mode". It needs a switch row "Make Follow your primary button" and up to five hashtag topics, stored on `u.creator` and `u.topics`.
  - In the profile action row, when another user's `u.creator && !isConn`, render Follow as `.btn.prominent` and Connect in the More menu.
  - In `src/modules/d-pro.js` settings `visibility`, add the same switch for parity.

**10. Composer places the caret at the start of a restored draft**
- Route and view: `#/feed` > Start a Post, type, Escape, reopen; 1440 light.
- Screenshots: `review/flow/compose-typed.png`, `review/flow/compose-posted.png`.
- Problem: The draft is kept, but the caret lands before it. New typing is prepended and fuses hashtags ("#designTesting"). Escape also closes a non-empty draft silently, with no "Draft saved" feedback.
- Fix: In `src/modules/a-social.js`, in the composer `onMount`:
  - `const ta=root.querySelector('#cmp-text'); ta.setSelectionRange(ta.value.length, ta.value.length);`
  - In the composer `onClose`, if the text is non-empty, call `C.toast('Draft saved', clearDraft)`.

**11. Ads wizard shows validation as a toast, not inline**
- Route and view: `#/ads/new?step=1` > Next with no name; 1440 light.
- Screenshot: `review/flow/ad-6.png`.
- Problem: "Campaign name is required." appears only as a transient toast, far from the field, and has a period in a chrome string. Easy Apply does this correctly with inline errors (`review/flow/ea-3.png`).
- Fix: In `src/modules/d-pro.js`, in the wizard Next handler (using `stepErrors`, line 1330):
  - Re-render with `aria-invalid="true"` and a `.field-err` line under the failing input ("Enter a campaign name"), and focus that input.
  - Keep the toast only for `d.w.launch` server-style errors.

**12. The premium mark uses LinkedIn's "in" glyph**
- Routes and views: every route, both themes (42 routes flagged).
- Screenshot: `review/shots/all/feed-1440-light.png`, left rail.
- Problems:
  - A clean-room product must not reproduce LinkedIn's "in" mark; this is a trade dress risk.
  - The audit measured 1.0 to 1.12 contrast (white on gold at 10px).
- Fix:
  - In `src/core.js` line 341, change the content to a Circle glyph: `C.icon('star',10)` or a small filled circle ring.
  - In `src/base.css` `.premium-mark`, use `background:var(--gold)` and `color:#fff`; in dark use `color:#000`. This drops the gradient as well.

**13. Avatar initials fail contrast**
- Routes and views: every route with avatars, both themes (277 hits).
- Screenshot: `review/shots/all/in_u3-390-light.png` ("AB" on light cyan).
- Problem: White text on `#34C759`, `#FF9F0A`, `#64D2FF` and `#30B0C7` gives a contrast of 1.7 to 2.3.
- Fix: In `src/core.js`, `HUES` (line 185): replace the light hues with darker tones of the same family: `#248A3D`, `#C93400`, `#0071A4`, `#1F7A8C`, `#8E6E4B`. Keep every hue at 4.5:1 or better against `#fff`.

**14. Charts and stat cards at 390 waste space, and the Sales Navigator filters come before the results**
- Routes and views: `#/sales/search?type=leads` and `#/recruiter/search` at 390 dark; `#/jobs/manage/jp1` at 390 light.
- Screenshots: `review/flow/m390-0.png`, `review/flow/m390-1.png`.
- Problems:
  - Sales Navigator stacks the full filter panel (about 50 controls) above the results.
  - Applicant stat tiles are one per row.
- Fix:
  - In `src/modules/d-pro.js`, below 700px hide the filter card and show an "All Filters" chip that opens `C.dialog({drawer:true})` with the same form. Jobs search already does this, so reuse that pattern.
  - In `src/modules/b-msgjobs.css`, set the applicant stat grid to `grid-template-columns:repeat(2,1fr)` at 390.

**15. Job match score contradicts itself**
- Route and view: `#/jobs/view/j0`, 1440 dark.
- Screenshot: `review/shots/all/jobs_view_j0-1440-dark.png`.
- Problem: The ring reads "62% Medium match", and the line below it says "2 of 6 skills" (33%). The right rail says "You are a strong applicant: 62% match".
- Fix: In `src/modules/b-msgjobs.js`, in the match block and Applicant Insights:
  - Add the line "Based on skills, seniority and location", or show the breakdown.
  - Map the label from one function, `matchLabel(score)`, used in both places. Use "strong" only at 75 or above.

**16. Card heading case is inconsistent**
- Routes and views: `#/company/northwind` ("You Manage This Page", "Pages People Also Viewed") and `#/sales/account/kestrel` ("Buyer Intent", "Relationship Map"), compared with `#/feed` ("Add to your feed") and `#/in/me` ("People also viewed", "Profile strength"); 1440.
- Screenshots: `review/shots/all/company_northwind-1440-light.png`, `review/flow/g1440-2.png`.
- Problem: Section headings switch between Title Case and sentence case from module to module.
- Fix: Pick one rule and record it in the spec. Apple uses title-style headings in macOS, so either is acceptable, but not both.
  - Recommended: section headings in sentence case.
  - In `src/modules/c-business.js` and `src/modules/d-pro.js`, lower-case the `h2.dp-h2` and `c-` card titles, for example "You manage this page", "Pages people also viewed", "Buyer intent", "Field mapping".

**17. Kanban card does nothing on Enter**
- Route and view: `#/recruiter/project/rp1`, 1440 light.
- Screenshot: `review/flow/rec-drawer.png`.
- Problem: The focusable `.kcard` (`tabindex=0`) does not open the candidate on Enter or Space, and a pointer click on the card body does nothing. Only the name button works.
- Fix: In `src/modules/d-pro.js`, in the kcard keydown handler (where Shift+Arrow is handled):
  - Add `if (e.key==='Enter'||e.key===' ') { e.preventDefault(); openCand(p.id, card.dataset.cand); }`.
  - Add `data-act="d.r.open"` on the card container, with a guard so it does not fire when the target is a button.
  - Add "Press Enter to open." to the `aria-label`.

### P2

**18. White text on dark-mode accent fails AA for body-size labels**
- Routes and views: buttons on all routes in dark ("Search", "Next", "Post as Page"); 3.65:1 contrast.
- Screenshot: `review/shots/all/ads-1440-dark.png`.
- Fix: In `src/base.css` `:root[data-theme=dark]`, add `--accent-fill:#0A6FE0`. Use it for `.btn.prominent` and `.chip[aria-pressed=true]` backgrounds, and keep `--accent` for rings and links.

**19. Composer action icons each use a different colour**
- Route and view: `#/feed`, 1440 light and 390 dark.
- Screenshot: `review/shots/all/feed-1440-light.png`.
- Problem: Photo blue, Poll orange, Celebrate green, Article red. This breaks the one-accent rule and does not match the monochrome icons inside the composer.
- Fix: In `src/modules/a-social.css`, give the `.a-start` tool buttons `color:var(--label-2)` for the icon and `var(--label)` for the text. Remove the per-tool colour classes.

**20. "Open To" button is not verb-first**
- Route and view: `#/in/me`, 1440 dark.
- Screenshot: `review/shots/all/in_me-1440-dark.png`.
- Fix: In `src/modules/a-social.js`, `a.opento` button, change the label to "Add Open To Work" or "Share Availability". Keep the menu.

**21. "Applied Just now" capitalisation**
- Route and view: `#/my-items/jobs?tab=applied`, 1440 light.
- Screenshot: `review/flow/myjobs-applied.png`.
- Fix: In `src/modules/b-msgjobs.js` line 14, change `agoTxt` to return `'just now'`. Sentence starts are handled by the caller.

**22. Easy Apply opens with focus on Close**
- Route and view: `#/jobs/view/j0` > Easy Apply.
- Screenshot: `review/flow/ea-0.png`.
- Problem: Focus lands on the Close button. It should land on the first field.
- Fix: In `src/modules/b-msgjobs.js`, Easy Apply step bodies: add `autofocus` to the first input of each step. `C.dialog` already prefers `[autofocus]`.

**23. Candidate drawer repeats the name**
- Route and view: `#/recruiter/project/rp1` > candidate, 390 dark.
- Screenshot: `review/flow/m-dlg.png`.
- Problem: The name appears as the dialog title and again as a link in the body.
- Fix: In `src/modules/d-pro.js` `openCand`, set the dialog `title:'Candidate'`, or keep the name as the title and replace the body link with a "View Profile" `.link-chev`.

**24. Company Home shows a member's personal post as a company post**
- Route and view: `#/company/northwind`, 1440 light.
- Screenshot: `review/shots/all/company_northwind-1440-light.png`.
- Problem: "Proud to share that I have completed..." appears under "Recent Posts".
- Fix: In `src/modules/c-business.js`, in the company home Recent Posts filter, use `p.asCompany === c.id` only. Do not include posts by employees.

**25. Sales Navigator home alert rows carry "Saved" buttons**
- Route and view: `#/sales`, 1440 light.
- Screenshot: `review/flow/g1440-1.png`.
- Problem: The alert rows end in "Saved" pills, which reads as an action on the alert.
- Fix: In `src/modules/d-pro.js`, Sales Navigator home alerts: replace them with a `.badge` "Saved Lead", or remove them. Keep "New" as a dot plus text.

**26. Automation rule rows are crowded**
- Route and view: `#/admin?tab=automation`, 1440 dark.
- Screenshot: `review/shots/all/admin_tab-automation-1440-dark.png`.
- Problem: Each row has Test Run, Edit, Delete and a switch. The meta line reads "1 run | last 2d ago".
- Fix: In `src/modules/d-pro.js`:
  - Move Test Run and Delete into a `C.menu` "More" button, keeping the switch and Edit.
  - Change the meta to `${plural(n,'run')} · last run ${ago} ago`.
  - Label the condition gutter with "If" and "And" (it is currently an empty 52px).

**27. Separator style is inconsistent**
- Routes and views: global (feed meta, company header, invitations).
- Screenshot: `review/shots/all/feed-1440-light.png`.
- Problem: Most metadata uses " | " pipes, while jobs uses " · ". The pipes read heavy next to SF type.
- Fix: Add `C.sep = ' · '` in `src/core.js` and replace literal `' | '` joins in all four modules (grep `| `).

**28. `.link-chev` chevron touches the text**
- Routes and views: `#/feed` ("View All Recommendations›"), `#/company/northwind`.
- Fix: In `src/base.css` `.link-chev::after`, add `margin-left:2px`, or use `C.icon('chev-r',12)` with `gap:2px`.

**29. Toasts cover the message composer and tab bar controls**
- Route and view: `#/messaging/cv0`, 1440.
- Screenshot: `review/flow/msg-sent.png` (the toast covers the attach button).
- Problems:
  - Toasts persist across routes; the ads launch toast appears on Admin in `review/flow/rule-dialog.png`.
- Fix: In `src/core.js` `C.toast`, clear the host on `hashchange` and cap the duration at 4s without undo and 6s with undo. In `src/base.css`, set `.toasts{bottom:calc(24px + var(--composer-h,0px))}`, and set `--composer-h` on the messaging view.

**30. Native selects are unstyled**
- Routes and views: Hiring Assistant, Campaign Manager filters, the automation dialog.
- Screenshot: `review/shots/all/recruiter_assistant-1440-light.png`.
- Problem: The chevron sits tight to the edge and the default arrow differs between light and dark.
- Fix: In `src/base.css` `.select`, add `appearance:none`, `padding-right:36px` and a background chevron drawn with an `--label-2` mask.

**31. The messaging filter control clips at 1024**
- Route and view: `#/messaging`, 1024 dark.
- Screenshot: `review/flow/grid1024-1.png`.
- Problem: The six-item control cuts off "InMail" and part of "Archived", with no scroll affordance. HIG limits a segmented control to about 5 segments.
- Fix: In `src/modules/b-msgjobs.js`, keep `Focused | Other` as the segmented control. Move Unread, Starred, Archived and InMail into a filter menu button (`C.menu`) next to search.

**32. Kanban has no overflow cue**
- Route and view: `#/recruiter/project/rp1`, 1440 light.
- Screenshot: `review/shots/all/recruiter_project_rp1-1440-light.png`.
- Problems:
  - Only 3.5 of 8 stages are visible, and the fourth column is hard-clipped.
  - Tags such as "Strong Communicator" truncate.
- Fix: In `src/modules/d-pro.css`, add a `mask-image` fade to `.kanban` at the right edge plus scroll-snap. Show stage counts in a mini stage bar above the board that scrolls to a column on click. Set `.dp-kcard .badge{max-width:100%;text-overflow:ellipsis;overflow:hidden}`.

**33. Feed places your own new post second under "Top"**
- Route and view: `#/feed`, after posting.
- Screenshot: `review/flow/compose-posted.png`.
- Fix: In `src/modules/a-social.js`, feed ranking: pin the viewer's posts from the last 10 minutes to the top in every sort mode.

**34. Date inputs show the browser locale format**
- Route and view: `#/admin?tab=audit`, 390 light.
- Screenshot: `review/flow/m390-0.png` (mm/dd/yyyy).
- Problem: This depends on the browser locale, but it is visible in QA and breaks the en-IN rule.
- Fix: In `src/modules/d-pro.js`, Audit Log: replace the `type=date` inputs with a `.seg` range (7 / 30 / 90 days, Custom). Custom opens a dialog with day, month and year selects formatted by `C.fmt.date`.

## Checked and passing
- 0 failures from `check.py`: overflow, h1 count, targets, names; 186 routes x 1440/390 x light/dark.
- 0 italics, 0 emoji, 0 uppercase.
- No gradients except `.premium-mark`, which finding 12 removes.
- No glass on `.card`.
- Dialogs trap Tab. Escape closes them and returns focus (composer, connect, new message, launcher, post More menu). Menus support Arrow keys.
- Keyboard kanban moves (Shift+Arrow) keep focus and announce through a toast with Undo.
- Easy Apply has four steps with inline validation and a success state. My Jobs updates.
- Message send shows the typing indicator and "Sent", and the conversation reorders.
- The ads wizard launches and opens the new campaign. Automation rules create, toggle and test-run, and the run history is visible.
- The theme switch in Settings persists across reloads, and Automatic follows the system.
- Search typeahead supports keyboard navigation (`aria-activedescendant`).
- There are no console errors in any flow.
