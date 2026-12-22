// Console and network sweep of a normal session on the built dist/ (Gemini cards G25 and G26): every console error and warning, page error,
// unhandled rejection and failed request, with the step it happened in, and every file of dist/ that was fetched. Headless and muted, over
// http, with the page's own CSP and without EFC_TEST, so the title scene, the lazy packs and the opening load as they do for a player.
// Usage: python3 build.py && node tools/dev/loya/console-sweep.mjs [flow ...] [--quality=low|high] [--json=out.json] [--secs=120]
// Flows: menu, range, island, op, raid:<map> (raid = Simoun), raids (every Quick raid map). Default: menu range raid island op.
// --url=https://.../beta/ plays a deployed site instead of dist/ (check-live.mjs does that after every beta deploy).
// Exits 1 when an error or a failed request was seen. tools/dev/efc/test-console-clean.mjs runs the range and raid flows from here.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, statSync, writeFileSync, realpathSync } from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');

const REPO = resolve(fileURLToPath(import.meta.url), '../../../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.glb': 'model/gltf-binary', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json', '.hdr': 'application/octet-stream' };
// Not the game's fault: software rendering here is slow enough for the browser itself to say so
const BROWSER_NOISE = /GPU stall due to ReadPixels|Automatic fallback to software WebGL|GL Driver Message/;

/* The build a page says it is, null when it says none (the island) */
export const pageBuild = (html) => (/name="cod-build" content="([0-9a-f]{12})"/.exec(html) || [])[1] || null;

export async function openSweep(o = {}) {
  const root = resolve(o.dist || join(REPO, 'dist')), fetched = new Set(), found = [], pages = new Set(), builds = new Set(); // builds: those of the pages served (09h-update.js)
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname), p = resolve(root, '.' + path.replace(/\/$/, '/index.html'));
    try {
      if (!p.startsWith(root + sep) || !statSync(p).isFile()) throw 0;
      fetched.add(p.slice(root.length + 1).split(sep).join('/'));
      const body = readFileSync(p), range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ''); // media elements ask for ranges
      const head = { 'content-type': TYPES[extname(p)] || 'application/octet-stream', 'accept-ranges': 'bytes' };
      if (range && +range[1] < body.length) {
        const a = +range[1], b = range[2] ? Math.min(+range[2], body.length - 1) : body.length - 1;
        res.writeHead(206, { ...head, 'content-range': `bytes ${a}-${b}/${body.length}`, 'content-length': b - a + 1 }); res.end(body.subarray(a, b + 1));
      } else { res.writeHead(200, { ...head, 'content-length': body.length }); res.end(body); }
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = o.url ? o.url.replace(/\/?$/, '/') : `http://127.0.0.1:${server.address().port}/`;
  const chan = (/\/(beta|unstable)\/$/.exec(o.url || '') || [])[1], sk = (chan ? `claudov-${chan}:` : '') + 'dc_settings'; // storage keys of a pre-release site (docs/loya/BRIDGE.md)
  const browser = await chromium.launch({ executablePath: process.env.EFC_CHROMIUM || undefined,
    args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const settings = { quality: o.quality || 'low', sv: 7, dynres: false, eco: false, map: 'simoun', mode: 'raid', difficulty: 1 };

  /* A player's page: a fresh profile, `step` names what is going on, everything the browser complains about lands in `found` */
  async function open(url, { flow, w = 960, h = 540, init } = {}) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } }), page = await ctx.newPage(), P = { page, flow, step: 'load' }; pages.add(P);
    page.setDefaultTimeout(180000);
    const add = (kind, text, at) => { if (!BROWSER_NOISE.test(text)) found.push({ kind, flow, step: P.step, text: String(text).slice(0, 600), at: (at || '').replace(base, '') }); };
    page.on('console', (m) => {
      const t = m.type(), l = m.location(); if (t !== 'error' && t !== 'warning') return;
      if (/^Failed to load resource/.test(m.text())) return; // the response and requestfailed listeners name the file
      add(t, m.text(), l.url && `${l.url}:${l.lineNumber + 1}:${l.columnNumber + 1}`);
    });
    page.on('pageerror', (e) => add('pageerror', e.message, (e.stack || '').split('\n').slice(1, 4).map((s) => s.trim()).join(' < ')));
    page.on('response', (r) => { if (o.url && r.ok() && r.url().startsWith(base)) fetched.add(r.url().slice(base.length).replace(/[?#].*/, '')); if (r.status() >= 400) add('http', `${r.status()} ${r.url().replace(base, '')}`); });
    page.on('response', async (r) => { try { if (r.request().isNavigationRequest() && r.ok()) { const b = pageBuild(await r.text()); if (b) builds.add(b); } } catch { /* left before it was read */ } });
    page.on('requestfailed', (r) => { const e = r.failure()?.errorText || ''; if (e !== 'net::ERR_ABORTED') add('request', `${e} ${r.url().replace(base, '')}`); }); // aborted: a stream stopped or a page left
    await page.addInitScript(`try { if (!localStorage.getItem('${sk}')) localStorage.setItem('${sk}', ${JSON.stringify(JSON.stringify(settings))}); } catch (e) {} window.MATCH_COUNTDOWN = 0;
      addEventListener('unhandledrejection', (e) => console.error('unhandled rejection: ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason)));`);
    if (init) await page.addInitScript(init);
    P.at = async (name, fn) => { P.step = name; const t = Date.now(), r = await fn(); if (o.log) console.log(`  ${flow} / ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`); return r; };
    P.close = () => { pages.delete(P); return ctx.close(); };
    await page.goto(base + url);
    return P;
  }
  return { base, root, open, found, fetched, pages, builds, close: async () => { await browser.close(); server.close(); } };
}

/* The main menu, past the title */
async function toMenu(P) {
  const { page } = P;
  await P.at('title', async () => {
    await page.waitForFunction(() => typeof MATCH !== 'undefined' && MATCH.state === 'menu' && typeof GPUX !== 'undefined' && GPUX.booted, null, { timeout: 300000, polling: 300 });
    await page.waitForFunction(() => typeof efcPartisanOpeningEnabled === 'function' && (!efcPartisanOpeningEnabled() || EFC_OPENING.ready), null, { timeout: 120000, polling: 300 });
    await page.waitForTimeout(1500);
    if (await page.evaluate(() => $('ui').classList.contains('efc-title'))) await page.keyboard.press('Enter');
    await page.waitForFunction(() => UI.screen === 'main' && !$('ui').classList.contains('efc-title'));
    await page.evaluate(() => efcLazyStart('sweep'));
    await page.waitForTimeout(1000);
  });
}
/* Game seconds as fast logic ticks, with a few real drawn frames every `every` seconds (real frames are very slow with software rendering).
   `each` (a function body, run every tick) plays. Hits land on the player but no more than 5 at a time, so nobody dies halfway. */
async function play(page, secs, each = '', { every = 10 } = {}) {
  await page.evaluate(() => { if (window.__soft) return; window.__soft = true; (EFC.hooks.damage || (EFC.hooks.damage = [])).unshift((d, v) => (v === PL.ent ? Math.min(d, 5) : undefined)); }); // first in the chain, before armour and going down
  for (let t = 0; t < secs; t += every) {
    await page.evaluate(([n, each]) => {
      const fn = each ? new Function('i', each) : null;
      for (let i = 0; i < n && MATCH.state === 'playing'; i++) { PL.ent.health = 100; matchTick(1 / 30, false); if (fn) fn(i); }
    }, [Math.min(every, secs - t) * 30, each]);
    await page.evaluate(() => new Promise((r) => { let n = 0; const f = () => (++n < 3 ? requestAnimationFrame(f) : r()); requestAnimationFrame(f); }));
  }
}
const SHOOT = `PL.held = (i % 40) < 12; PL.queued = (i % 40) === 0; PL.adsWant = (i % 160) > 80; if (i % 150 === 149) startReload();`;

const FLOWS = {
  async menu(S) {
    const P = await S.open('index.html', { flow: 'menu', w: 1280, h: 720 }), { page } = P;
    await toMenu(P);
    await P.at('settings', async () => {
      await page.click('#efcMmSettings'); await page.waitForFunction(() => UI.screen === 'options');
      await page.evaluate(async () => { for (const b of document.querySelectorAll('#scr-options [role="tab"], #scr-options .otab')) { b.click(); await new Promise((r) => setTimeout(r, 150)); } });
      await page.evaluate(() => uiGo('main', false));
    });
    await P.at('stash', async () => { await page.click('#efcMmHideout'); await page.waitForFunction(() => UI.screen === 'hideout'); await page.waitForTimeout(6000); });
    await P.at('workbench', async () => {
      const open = await page.evaluate(() => { const st = efcCall('stash:get'), i = st.items.findIndex((x) => efcCall('weaponmods:slots', x)?.length); return efcBenchOpen(i >= 0 ? i : 'primary'); });
      if (!open) throw new Error('no weapon in the stash for the workbench');
      await page.waitForTimeout(5000);
      await page.evaluate(() => { if (EFC_BENCH.dialog?.open) EFC_BENCH.dialog.close(); uiGo('main', false); });
    });
    await P.at('operator', async () => { await page.evaluate(() => $('efcMmOperator').click()); await page.waitForTimeout(6000); await page.evaluate(() => uiGo('main', false)); });
    await P.at('raid screen', async () => { await page.click('#efcMmRaid'); await page.waitForTimeout(1500); await page.click('#scr-raid .lrow[data-key="map"]'); await page.waitForTimeout(1500); await page.evaluate(() => uiGo('main', false)); });
    for (const s of ['news', 'credits', 'legal']) await P.at(s, async () => { await page.evaluate((n) => uiGo(n, false), s); await page.waitForTimeout(800); });
    await P.close();
  },
  async range(S, o) {
    const P = await S.open('index.html', { flow: 'range' }), { page } = P;
    await toMenu(P);
    await P.at('range opens', async () => {
      await page.evaluate(() => { LOCK.fallback = true; }); await page.click('#efcMmRange');
      await page.waitForFunction(() => EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 400000, polling: 500 });
    });
    await P.at('range shoot and reload', () => play(page, o.secs ? Math.min(60, o.secs) : 60, SHOOT));
    await P.at('range arena', async () => { await page.evaluate(() => { const A = EFC_ROOMS.arena; PL.ent.pos.set(0, 0, A.z1 - 4); }); await play(page, 20, SHOOT); });
    await P.at('Kaiser Cat', async () => {
      await page.evaluate(() => { PL.held = PL.queued = PL.adsWant = false; PL.ent.pos.set(-2.5, 0, 16.2); PL.ent.vel.set(0, 0, 0); efcFoxTalk(); });
      for (const k of ['Digit1', 'Digit2', 'Digit3', 'Digit4']) { await page.evaluate((c) => { efcFoxTalkPick(+c.slice(-1) - 1); matchTick(1 / 30, false); }, k); await page.waitForTimeout(300); }
      await page.evaluate(() => efcFoxTalkClose());
    });
    await P.at('range left', async () => { await page.evaluate(() => efcCall('raid:leave')); await page.waitForFunction(() => MATCH.state === 'menu'); await page.waitForTimeout(1500); });
    await P.close();
  },
  async raid(S, o, map = 'simoun') {
    const flow = 'raid ' + map, P = await S.open('index.html', { flow }), { page } = P;
    await toMenu(P);
    await P.at('quick raid menu', async () => {
      await page.click('#efcMmRaid'); await page.waitForFunction(() => UI.screen === 'raid');
      await page.click('#scr-raid .lrow[data-key="map"]'); await page.click(`#scr-raid .lcard.mapcard[data-key="${map}"]`);
      await page.waitForFunction((id) => efcUiRaidMap().id === id, map);
      await page.click('#efcRaidGo'); await page.waitForFunction(() => UI.screen === 'loyaop'); await page.waitForTimeout(3000);
    });
    await P.at('raid loads', async () => {
      await page.evaluate(() => { LOCK.fallback = true; }); await page.click('#efcLoActs [data-lo="ready"]');
      await page.waitForFunction(() => MATCH.state === 'playing' || (UI.screen === 'deploy' && $('depGo') && $('depGo').getClientRects().length > 0), null, { timeout: 300000, polling: 300 });
      if (await page.evaluate(() => MATCH.state !== 'playing')) await page.click('#depGo').catch(() => {});
      await page.waitForFunction(() => MATCH.state === 'playing' && EFC_RAID.state === 'live', null, { timeout: 300000, polling: 300 });
    });
    await P.at('raid fight', async () => {
      await page.evaluate(() => { const w = entities.find((e) => !e.isPlayer && e.alive && !e.off && e.squad === 'w' && !e.efcMarksman); if (w) { PL.ent.pos.set(w.pos.x + 4, w.pos.y, w.pos.z + 4); } });
      await play(page, (o.secs || 120) - 20, SHOOT + `
        const w = entities.filter((e) => !e.isPlayer && e.alive && !e.off).sort((a, b) => a.pos.distanceTo(PL.ent.pos) - b.pos.distanceTo(PL.ent.pos))[0];
        if (w) { const d = w.pos.clone().sub(PL.ent.pos); PL.yaw = Math.atan2(-d.x, -d.z); PL.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); if (i % 90 === 0 && d.length() > 12) PL.ent.pos.set(w.pos.x + 5, w.pos.y, w.pos.z + 5); }`);
    });
    await P.at('raid loot', async () => {
      await page.evaluate(() => { PL.held = PL.queued = PL.adsWant = false; for (const c of (efcCall('world:list') || []).filter((c) => c.items && c.items.length).slice(0, 3)) { PL.ent.pos.set(c.x, c.y || 0, c.z); matchTick(1 / 30, false); efcCall('world:take', c.id, 0); } });
      await play(page, 5);
      const s = await page.evaluate(() => EFC_RAID.state + ' ' + EFC_RAID.killer); if (!s.startsWith('live')) throw new Error(`${flow}: died before the extract (${s})`);
    });
    await P.at('raid extract', async () => {
      const got = await page.evaluate(() => {
        const x = efcRaidExtracts().find((q) => q.open) || efcRaidExtracts()[0]; MATCH.timeLeft = Math.min(MATCH.timeLeft, EFC.cfg.raidMinutes * 60 - x.openAt - 1);
        for (let i = 0; i < 30 * 30 && EFC_RAID.state === 'live'; i++) { PL.ent.health = 100; PL.ent.pos.x = x.x; PL.ent.pos.z = x.z; matchTick(1 / 30, false); }
        for (let i = 0; i < 120 && !EFC_RAID.overSent; i++) matchTick(1 / 30, false);
        return EFC_RAID.state + (EFC_RAID.killer ? ' by ' + EFC_RAID.killer : '');
      });
      if (got !== 'out') throw new Error(`${flow}: did not extract (${got})`);
    });
    await P.at('summary and level-up', async () => {
      await page.waitForFunction(() => !$('efcSum').hidden && !$('efcSum').classList.contains('hidden') && $('efcSum').getClientRects().length > 0); await page.waitForTimeout(1500);
      await page.locator('#efcSumHide:visible, #efcSumAgain:visible').first().click(); await page.waitForTimeout(4000);
      if (await page.evaluate(() => efcCall('loya:levelup')?.open)) { await page.click('#efcLvlGo').catch(() => {}); await page.waitForTimeout(1500); }
      P.after = await page.evaluate(() => ({ state: MATCH.state, screen: UI.screen }));
    });
    await P.close();
  },
  async island(S) {
    const P = await S.open('island.html#new', { flow: 'island', w: 1280, h: 720 }), { page } = P;
    await P.at('opening', async () => {
      await page.waitForFunction(() => window.PARP_MAP && window.PARP_MAP.travel, null, { timeout: 120000 }); await page.waitForTimeout(4000);
      if (await page.locator('.campaign-opening').count()) await page.click('.opening-skip').catch(() => {});
      await page.waitForTimeout(3000);
    });
    await P.at('buttons', async () => { // every screen the top bar and the band panel open, closed again with Escape
      const n = await page.locator('button:visible').count();
      for (let i = 0; i < Math.min(n, 24); i++) {
        const b = page.locator('button:visible').nth(i), text = await b.innerText({ timeout: 2000 }).catch(() => '');
        if (/new campaign|reset|delete|main menu|title|quit|leave|attack|start|loadout and looks|walk the camp/i.test(text)) continue;
        await b.click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(500); await page.keyboard.press('Escape');
        if (!/island\.html/.test(page.url())) throw new Error('left the island by ' + text);
      }
    });
    await P.at('map', () => page.waitForTimeout(10000));
    await P.close();
  },
  /* A campaign operation handed over by the island (BRIDGE.md), on the convoy map */
  async op(S) {
    const op = { id: 'op-sweep', region: 'vrisi', op: 'column', map: 'simoun', night: false, seed: 7, rebel: { id: 'player', name: 'Lead rebel', level: 1, perks: {} } };
    const P = await S.open('index.html#loya-op', { flow: 'op', init: `if (!localStorage.getItem('loya-sweep')) { localStorage.setItem('loya-sweep', '1'); localStorage.setItem('loya-op', ${JSON.stringify(JSON.stringify(op))}); }` }), { page } = P;
    await P.at('operator screen', () => page.waitForFunction(() => typeof UI !== 'undefined' && UI.screen === 'loyaop', null, { timeout: 300000, polling: 300 }));
    await P.at('op loads', async () => {
      await page.evaluate(() => { LOCK.fallback = true; }); await page.click('#efcLoActs [data-lo="ready"]');
      await page.waitForFunction(() => MATCH.state === 'playing' && EFC_RAID.state === 'live', null, { timeout: 300000, polling: 300 });
    });
    await P.at('op fight', () => play(page, 60, SHOOT));
    await P.close();
  },
};

export async function runFlow(S, name, o = {}) {
  const [f, arg] = name.split(':'); if (!FLOWS[f]) throw new Error('unknown flow ' + name);
  await FLOWS[f](S, o, arg);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
  let flows = args.filter((a) => !a.startsWith('--')); if (!flows.length) flows = ['menu', 'range', 'raid', 'island', 'op'];
  const S = await openSweep({ quality: opt.quality, url: opt.url, log: true });
  if (flows.includes('raids')) {
    const P = await S.open('index.html', { flow: 'maps' }); await toMenu(P);
    const ids = await P.page.evaluate(() => MAPS.filter((m) => efcUiRaidable(m.id)).map((m) => m.id)); await P.close();
    flows = flows.flatMap((f) => (f === 'raids' ? ids.map((i) => 'raid:' + i) : [f]));
  }
  const broken = [];
  for (const f of flows) { console.log(f); try { await runFlow(S, f, { secs: +opt.secs || 0 }); } catch (e) { broken.push(`${f}: ${e.message.split('\n')[0]}`); console.log('  STOPPED ' + broken.at(-1)); } }
  await S.close();
  const groups = new Map(); for (const x of S.found) { const k = x.kind + '|' + x.text, g = groups.get(k) || groups.set(k, { ...x, n: 0, where: new Set() }).get(k); g.n++; g.where.add(`${x.flow} / ${x.step}`); }
  for (const g of groups.values()) console.log(`${g.kind} x${g.n} [${[...g.where].join('; ')}] ${g.text}${g.at ? '\n    at ' + g.at : ''}`);
  if (opt.json) writeFileSync(opt.json, JSON.stringify({ flows, found: S.found, fetched: [...S.fetched].sort(), broken }, null, 1));
  const bad = S.found.filter((x) => x.kind !== 'warning').length;
  console.log(`${flows.length} flows, ${S.fetched.size} files fetched, ${bad} errors and failed requests, ${S.found.length - bad} warnings${broken.length ? ', stopped: ' + broken.join('; ') : ''}`);
  process.exit(bad || broken.length ? 1 : 0);
}
