// The island and the game page hand over on a pre-release Pages build too (22 Dec 2026). /beta/ and /unstable/ are built with
// EFC_BETA_PAGES=1, which puts "claudov-<channel>:" in front of the game page's storage keys; the island page is copied as it is and has no
// channel. No other test builds that way, so for two weeks the keys of docs/loya/BRIDGE.md had the prefix on one side only: on /beta/ an
// operation launched on the island opened the main menu, and the game never saw the campaign's rebels.
// This test makes that build in a scratch folder (the repo's folders linked in, its own dist/), serves it, and checks with both real pages:
// the island's key names reach the game (operation, campaign, looks), the game's result reaches the island's name, the menu song carries,
// and the game's own keys (settings, stash) still get the channel prefix.
// Usage: node tools/dev/loya/test-pages-handoff.mjs   (needs no dist/: it builds its own; about a minute)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const REPO = path.resolve(fileURLToPath(import.meta.url), '../../../..');

// A scratch tree: every top-level entry of the repo linked in, except dist/ and the caches, so build.py writes its dist/ there.
// tools/ is copied: its scripts find the repo from their own real path (check_texte.py moves there), which would send dist/ back here
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'loya-pages-'));
for (const name of fs.readdirSync(REPO)) {
  if (['dist', '.git', 'node_modules'].includes(name)) continue;
  if (name === 'tools') fs.cpSync(path.join(REPO, name), path.join(tmp, name), { recursive: true, filter: (f) => !/node_modules|__pycache__/.test(f) });
  else fs.symlinkSync(path.join(REPO, name), path.join(tmp, name));
}
let srv = null, browser = null;
try {
  execFileSync('python3', ['build.py'], { cwd: tmp, env: { ...process.env, EFC_BETA_PAGES: '1', EFC_PAGES_CHANNEL: 'beta' }, stdio: ['ignore', 'ignore', 'pipe'] }); // a failed build throws with what it wrote
  const root = path.join(tmp, 'dist');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary',
    '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
  srv = http.createServer((q, r) => {
    const p = path.join(root, decodeURIComponent(q.url.split('?')[0].split('#')[0]) || 'index.html');
    fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
  }).listen(0);
  const U = `http://localhost:${srv.address().port}`;
  browser = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  pg.setDefaultTimeout(240000);
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));

  // The island's side, with the island's own module and key names: a campaign with one rebel, her look, an operation for the game
  await pg.goto(U + '/island.html');
  const keys = await pg.evaluate(async () => {
    const B = await import('./island/loya/bridge.js'), S = await import('./island/shared/campaign/state.js');
    return { op: B.OP_KEY, result: B.RESULT_KEY, look: B.LOOK_KEY, campaign: S.CAMPAIGN_KEY };
  });
  const OP = { id: 'pages-op-1', region: 'oros', op: 'checkpoint', map: 'claudov', night: false, seed: 7, squad: 1,
    rebel: { id: 'mila', name: 'Mila', level: 2, perks: { slowmo: 1 }, cosmetics: {} } };
  await pg.evaluate(([K, OP]) => {
    localStorage.clear(); sessionStorage.clear();
    localStorage.setItem(K.campaign, JSON.stringify({ band: { fighters: { mila: { career: 120, perks: [], cosmetics: {} } } } }));
    localStorage.setItem(K.look, JSON.stringify({ mila: { hat: 'boonie' } }));
    localStorage.setItem(K.op, JSON.stringify(OP));
  }, [keys, OP]);

  // The game's side: it opens on that operation, knows the campaign's rebel, and takes the key
  await pg.goto(U + '/index.html#loya-op');
  await pg.waitForFunction(() => typeof MATCH !== 'undefined' && MATCH.state === 'menu' && document.getElementById('scr-loyaop')?.classList.contains('on'), null, { polling: 200 })
    .catch(() => { throw new Error('the game page did not open the operator screen on the island\'s operation (storage keys differ between the pages?)'); });
  const g = await pg.evaluate((K) => ({ beta: EFC_BETA_PAGES, op: EFC.loya.op && EFC.loya.op.id, rebel: EFC.loya.rebel('mila'), look: EFC.loya.read(EFC.loya.keys.look),
    opLeft: window.localStorage['getItem'](K.op), settingsOwn: window.localStorage['getItem']('claudov-beta:dc_settings') !== null, settingsBare: window.localStorage['getItem']('dc_settings') }), keys);
  assert.equal(g.beta, true, 'the scratch build is a pre-release Pages build');
  assert.equal(g.op, OP.id, 'the game opens on the island\'s operation');
  assert.equal(g.opLeft, null, 'the operation key is consumed under the island\'s name');
  assert.ok(g.rebel && g.rebel.id === 'mila' && g.rebel.level === 2, 'the game reads the campaign\'s rebels: ' + JSON.stringify(g.rebel));
  assert.deepEqual(g.look, { mila: { hat: 'boonie' } }, 'the game reads the looks the island keeps');
  assert.ok(g.settingsOwn && g.settingsBare === null, 'the game\'s own keys keep the channel prefix');

  // Back: the result under the name the island reads, the stash under the game's own prefixed name, the menu song for the island
  const back = await pg.evaluate((K) => {
    EFC.loya.test = true; // no navigation
    EFC.loya.op = { id: 'pages-op-1' }; EFC.loya.finish({ outcome: 'extracted', kills: 2, xp: 90, carriedValue: 100, items: [] });
    efcCall('stash:save');
    sessionStorage.setItem('loya-music', '{"id":"x"}'); // as efcLoyaCarryMusic writes it (build.py sends this call through the same door)
    const L = window.localStorage, raw = (k) => L['getItem'](k);
    return { result: JSON.parse(raw(K.result) || 'null'), stashOwn: raw('claudov-beta:efc_stash_v1') !== null, stashBare: raw('efc_stash_v1'),
      music: window.sessionStorage['getItem']('loya-music'), musicPrefixed: window.sessionStorage['getItem']('claudov-beta:loya-music') };
  }, keys);
  assert.ok(back.result && back.result.opId === OP.id && back.result.xp === 90, 'the result waits under the island\'s key: ' + JSON.stringify(back.result));
  assert.ok(back.stashOwn && back.stashBare === null, 'the stash stays under the channel\'s own key');
  assert.ok(back.music && back.musicPrefixed === null, 'the menu song is left where the island looks for it');
  assert.deepEqual(errs, []);
  console.log('pages handoff ok: a pre-release build shares the bridge keys with the island and keeps the rest apart');
} finally {
  if (browser) await browser.close();
  if (srv) srv.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}
