"""Writes native/web.json: the list of the app's own files and their SHA-1 fingerprints, with the app version.
The Android app compares it with its own copy and fetches only the files that changed. Run before each commit."""
import hashlib, json, os, re, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(root)
v = int(re.search(r"APP_VERSION=\{n:(\d+)", open('app.js', encoding='utf-8').read()).group(1))
files = ['index.html', 'app.js', 'manifest.webmanifest', 'qiyam-ring-48.png', 'qiyam-ring-192.png', 'qiyam-ring-512.png']
for d in ['data', 'img']:
    for dp, _, fs in os.walk(d):
        files += [os.path.join(dp, f).replace(os.sep, '/') for f in fs]
out = [[f, hashlib.sha1(open(f, 'rb').read()).hexdigest()] for f in sorted(set(files))]
os.makedirs('native', exist_ok=True)
json.dump({'v': v, 'files': out}, open('native/web.json', 'w'), separators=(',', ':'))
print(f'native/web.json: version {v}, {len(out)} files')
