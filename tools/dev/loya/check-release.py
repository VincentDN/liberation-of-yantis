#!/usr/bin/env python3
"""What must hold before beta goes to the live site: the built page names this game's own address, every shipped sound and song is in its
credits ledger with a licence, every credit that asks to be shown is on the Credits screen, and no tracked file holds a key, a personal
address or a path on somebody's computer (the repository is public). Prints where, never the value.
Usage: python3 build.py && python3 tools/dev/loya/check-release.py [dist]"""
import json, os, re, subprocess, sys

DIST = sys.argv[1] if len(sys.argv) > 1 else 'dist'
bad = []
read = lambda p: open(p, encoding='utf-8').read()

page = read(DIST + '/index.html')
SITE = os.environ.get('EFC_SITE', 'https://vincentdn.github.io/liberation-of-yantis').rstrip('/')
links = dict(re.findall(r'<(?:link rel|meta property)="(canonical|og:url|og:image)" (?:href|content)="([^"]+)"', page))
for k in ('canonical', 'og:url', 'og:image'):
    if not links.get(k, '').startswith(SITE + '/'): bad.append(f'{k} is not on {SITE}')
image = re.search(r'icons/apercu\.\w+\.jpg$', links.get('og:image', ''))
if not image or not os.path.exists(f'{DIST}/{image.group(0)}'): bad.append('the link preview picture is not in the build')
if SITE not in read(DIST + '/sitemap.xml'): bad.append('sitemap.xml names another site')
if 'google-site-verification' in page: bad.append("a search console tag is in the page: only Vincent's own belongs there")

shell = read('shell.html')
for folder in ('sfx', 'music'):
    ledger = json.loads(read(f'assets/{folder}/credits.json'))
    known, src = {s['id'] for s in ledger['sons']}, ledger['sources']
    for s in ledger['sons']:
        if not src.get(s['source'], {}).get('licence'): bad.append(f"{folder} {s['id']}: source {s['source']} has no licence")
    for k in {s['source'] for s in ledger['sons']}:
        if re.search(r'CC BY|^MIT', src.get(k, {}).get('licence', '')) and f'data-src="{k}"' not in shell: bad.append(f'{folder} source {k} must be on the Credits screen')
    for root, _, files in os.walk('assets/' + folder):
        for f in files:
            name, ext = os.path.splitext(f)
            if ext in ('.mp3', '.ogg', '.opus', '.wav', '.m4a') and name not in known: bad.append(f'{root}/{f} is in no credits ledger')

SECRET = re.compile(
    rb'\bsk-(?:ant|proj)-[\w-]{20,}|\bsk_[a-f0-9]{40,}|\bgh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|AIza[\w-]{35}|xox[baprs]-[\w-]{10,}|\bAKIA[0-9A-Z]{16}\b'
    rb'|-----BEGIN [A-Z ]*PRIVATE KEY|\beyJ[\w-]{20,}\.eyJ[\w-]{20,}\.|(?:EFC_ANIM_KEY|EFC_FPPACK_KEY)["\']?\s*[:=]\s*["\']?[A-Za-z0-9+/=]{16,}')
PERSONAL = re.compile(rb'[A-Z]:[\\/]{1,2}(?:Users|SynologyDrive|Dropbox)\b|/Users/[a-z]+/')
MAIL = re.compile(rb'[\w.+-]+@(?:gmail|hotmail|outlook|icloud|proton)\.\w+')
BINARY = re.compile(r'\.(webp|png|jpe?g|gif|glb|opus|mp3|ogg|wav|m4a|woff2?|enc|hdr|ico|wasm|ttf)$')
for f in subprocess.run(['git', 'ls-files', '-z'], capture_output=True, check=True).stdout.decode().split('\0'):
    if not f or BINARY.search(f) or not os.path.isfile(f): continue
    data = open(f, 'rb').read()
    for what, rx in (('a key', SECRET), ('a path on a computer', PERSONAL), ('a mail address', MAIL)):
        if what == 'a mail address' and re.search(r'vendor/|package-lock', f): continue  # library authors
        m = rx.search(data)
        if m: bad.append(f'{f}:{data[:m.start()].count(10) + 1} looks like {what}')

if bad: sys.exit('\n'.join(['check-release: FAILED'] + bad))
print('check-release ok')
