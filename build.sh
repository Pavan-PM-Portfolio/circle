#!/usr/bin/env bash
# Builds dist/index.html (one self-contained file) from src/.
set -euo pipefail
cd "$(dirname "$0")"
OUT="${OUT:-dist/index.html}"
mkdir -p "$(dirname "$OUT")"
{
  echo '<!DOCTYPE html><html lang="en-IN"><head><meta charset="utf-8">'
  echo '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
  echo '<meta name="color-scheme" content="light dark"><title>Circle</title>'
  echo '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Crect width=%2232%22 height=%2232%22 rx=%228%22 fill=%22%230071E3%22/%3E%3Ccircle cx=%2216%22 cy=%2216%22 r=%227%22 fill=%22none%22 stroke=%22white%22 stroke-width=%223%22/%3E%3C/svg%3E">'
  echo '<style>'
  cat src/base.css
  for f in src/modules/*.css; do [ -f "$f" ] && { echo "/* ---- $f ---- */"; cat "$f"; }; done
  echo '</style></head><body><noscript>Circle needs JavaScript to run.</noscript><script>'
  cat src/core.js src/data.js src/shell.js
  echo '</script>'
  # each module in its own <script> so one module's syntax error cannot take down the app
  for f in src/modules/*.js; do [ -f "$f" ] && { echo "<script>/* ---- $f ---- */"; cat "$f"; echo '</script>'; }; done
  echo '<script>C.boot();</script></body></html>'
} > "$OUT"
[ "$OUT" = "dist/index.html" ] && cp "$OUT" index.html  # root copy served by GitHub Pages
echo "built $OUT ($(wc -c < "$OUT") bytes)"
