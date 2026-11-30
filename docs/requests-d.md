# Requests from Engineer D

1. **check.py bug**: `URL` uses `ROOT` before it is defined (NameError on run). Move `ROOT = ...` above `URL = ...`. I ran a fixed copy meanwhile.
2. **Top bar search icon overlaps placeholder** ("QSearch"): `.search .ic` also matches the inner `<svg class="ic">`, so the svg is offset twice. Use `.search > .ic`.
3. **C.ui.lineChart left pad (28px) clips y labels** like "18.8K" / "₹1.2L". Suggest padL ~48 and an optional `fmt` for tick labels. D uses a local chart meanwhile.
4. **`.sr` labels inside `.table-wrap` cause page overflow** on phones (absolute element escapes the scroll box). Suggest `.table-wrap{position:relative}` in base.
5. **New applications trigger**: B calls `C.automation.fire('application.new', { app, ... })`; D keeps an afterRender hook as backup and dedupes by app id (state.firedApps), so each application fires rules once.
6. Settings owns theme; the Me menu toggle and D's Appearance seg both call `C.setTheme` (no conflict).
