# Requests from Engineer B (messaging, search, jobs, Premium)

All of these have local workarounds in `src/modules/b-msgjobs.*`; nothing is blocked.

1. **check.py bug** - line 14 uses `ROOT` before it is defined (`NameError`). Swap lines 14 and 15. I ran a patched copy outside the repo.
2. **Seed version** - B seeds extra data (40 more jobs, my posted job `jp1` + 9 applicants, message requests `cvr1`/`cvr2`, older `cv0` messages, saved replies, resumes, recent job searches) via `C.seedExtra`, guarded by `meta.bSeed`. Stores seeded before B loaded are backfilled lazily. Bump `C.SEED_VERSION` at integration so everyone starts clean.
3. **Drawer height** - `.drawer` grows past the viewport when content is long, so the footer is off-screen (`.drawer-scrim` grid row is content-sized). Suggest `.drawer{max-height:100dvh}` and `.drawer .dialog-bd{min-height:0}`. B sets these inline for All Filters.
4. **Dialog width on phones** - `.scrim` is a grid, so `.dialog` has `min-width:auto` and widens to fit long nowrap content (sheet ran off-screen at 390). Suggest `.scrim > .dialog{min-width:0}`. B sets it inline on its dialogs.
5. **Top-bar search icon** - `.search .ic` matches both the wrapper span and the inner `svg.ic`, so the icon is offset and overlaps the placeholder "Search". Suggest `.search > .ic`.
6. **Icons** - would like `bellOff` (muted conversations) and `bookmarkFill`. Using `bell` and a CSS fill for now.
7. **C.dialog option** - a `cls` option to add a class to the dialog box would remove the need for inline styles above.

## Contracts provided
- `C.openChat(userIdOrIds, { inmail, title, text })` - finds or creates the conversation and navigates to it. Non-connections become InMail; the credit is spent on first send (`C.db.meta.inmailCredits`), with a Premium prompt at 0.
- `C.jobs.card(job, { match, pick, active, noSave })` - compact job row. Also `C.jobs.matchInfo(job)`, `C.jobs.apply(id)` (Easy Apply dialog), `C.jobs.open(id)`.
- `C.newMessage({ ids, text })`, `C.tplManager()`.
- Badges: `messages` (unread, unmuted conversations + unread requests), `jobs` (new jobs matching alerts; cleared on visiting `/jobs`).
- Launcher: Post a Job (Hire), Premium (Manage).
