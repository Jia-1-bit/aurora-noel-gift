#!/usr/bin/env bash
set -e
rm -rf dist
mkdir -p dist dist/icons
unzip -o -q site.zip -d dist || python3 -c "import zipfile;zipfile.ZipFile('site.zip').extractall('dist')"
cp -f manifest.webmanifest dist/manifest.webmanifest
if ! python3 -c "import PIL" 2>/dev/null; then
  pip install --quiet --disable-pip-version-check pillow 2>/dev/null || true
fi
if ! python3 make_icons.py dist/icons 2>/dev/null; then
  echo "icon render failed, falling back to favicon"
  for s in 512 192 180; do cp -f dist/favicon.png "dist/icons/icon-$s.png"; done
fi
python3 - <<'PY'
p = 'dist/index.html'
s = open(p, encoding='utf-8').read()
extra = (
    '<link rel="manifest" href="/manifest.webmanifest" />\n    '
    '<link rel="apple-touch-icon" sizes="180x180" href="/icons/icon-180.png" />\n    '
    '<meta name="mobile-web-app-capable" content="yes" />\n    '
    '<meta name="apple-mobile-web-app-capable" content="yes" />\n    '
    '<meta name="apple-mobile-web-app-title" content="极光圣诞" />\n    '
    '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />\n    '
)
if 'manifest.webmanifest' not in s:
    s = s.replace('</head>', extra + '</head>', 1)
    open(p, 'w', encoding='utf-8').write(s)
print('head patched:', 'manifest.webmanifest' in s)
PY
ls -l dist/manifest.webmanifest dist/icons
