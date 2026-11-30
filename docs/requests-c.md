# Requests from Engineer C (core / Lead)

1. check.py bug: `URL = 'file://' + os.path.join(ROOT, a.html)` runs before `ROOT` is defined (NameError). Move the `ROOT = ...` line above `URL`. Workaround used: exec wrapper that predefines ROOT.
2. No `/feed` route exists in the foundation build, so `#/feed` (always prepended by check.py) fails "h1 count 0" on the 404 page. Either A registers it, or the 404 page should have an `h1`.
3. `C.ui.stat` delta label is hard-coded "vs prior 28 days"; an optional period-label param would let pages use other windows. I aligned all C analytics to 28 days meanwhile.
4. `C.ui.lineChart` scales its 640px viewBox to container width, so text grows on wide cards. Consider a fixed-height option (`preserveAspectRatio="none"` for lines + HTML axis labels) - I worked around it by putting charts in `.l2` main columns.
5. Icons wanted in core `P`: `share` (I use `send`), `play-circle`, `certificate`. Not blocking.
6. C seeds extra fields onto `db.companies` (employees, locations, values, benefits, verified, pageType) inside `C.seedExtra`. Seed version bump needed at integration so existing localStorage picks them up.
7. Group posts live in `db.posts` with a `group` field and `audience:'group'`. A's feed should filter out `p.group` posts for non-members (or all of them) so private group content does not leak to the home feed.
8. Contract notes for A: when `C.feed.composer({ group })` exists I still use C's own composer for groups so post-approval queues work; `C.feed.composer({ asCompany })` is used for Post as Page when present.
