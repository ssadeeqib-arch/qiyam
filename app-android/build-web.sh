#!/usr/bin/env bash
# Copies the app's own files (not the Mushaf pages or recordings, which are downloaded into Internal storage/Qiyam)
# into app-android/www, which Capacitor builds into the Android app.
set -euo pipefail
cd "$(dirname "$0")"
rm -rf www && mkdir -p www
for f in index.html app.js manifest.webmanifest qiyam-ring-48.png qiyam-ring-192.png qiyam-ring-512.png; do cp "../$f" www/; done
cp -r ../data ../img ../native www/
echo "www ready: $(find www -type f | wc -l) files"
