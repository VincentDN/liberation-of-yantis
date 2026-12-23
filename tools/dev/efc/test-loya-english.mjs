// English only (card G22): walks the menus, every Settings tab, Hideout and Operator, a raid (inventory, mag check, pause, downed, death, summary,
// level-up), the range (Kaiser Cat, tuning board) and the island page, and paints every map's signs. All text put in the page and the final
// words drawn on canvases are checked: no French key of i18n/en.txt left as it is, no common French word, no French accent. The credits
// screen is left out (names of authors and recordings). Needs a build. Headless and muted: node tools/dev/efc/test-loya-english.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { openGame, launchEfcBrowser, simRun, REPO } from './harness.mjs';

const WORDS = /(^|[^\p{L}'’-])(le|les|du|des|une|est|et|au|aux|pour|dans|sur|avec|sans|vous|votre|nous|partie|parties|joueur|joueurs|arme|armes|retour|paramètres|charger|chargement|carte|cartes|gare|quai|quais|rue|ruelle|boulangerie|poissonnerie|capitainerie|criée|glace|interdit|défense|jardin|serre|vendre|maison|niveau|réglages|quitter|jouer|annuler|fermer|ouvrir|élimination|éliminations|victoire|défaite|ennemi|ennemis|soldat|visée|souris|touche|kervénec|val-blanc|givre|bzh)(?![\p{L}'’-])/iu;
const ACCENT = /[àâäçéèêëîïôöùûüœ]/i;
const OK = /café|façade/gi; // English too

/* Runs before the page: every text node and text attribute that enters the document, and every string a canvas really draws */
const spy = `(() => {
  window.__seen = {}; window.__drawn = {};
  const add = (s) => { s = (s || '').replace(/\\s+/g, ' ').trim(); if (/\\p{L}{2}/u.test(s)) __seen[s] = 1; }, ATTR = ['title', 'aria-label', 'placeholder', 'alt'];
  const skip = (n) => { const e = n.nodeType === 1 ? n : n.parentElement; return !e || !!e.closest('script,style,#scr-credits'); };
  const walk = (n) => {
    if (n.nodeType === 3) { if (!skip(n)) add(n.nodeValue); return; }
    if (n.nodeType !== 1 || skip(n)) return;
    for (const a of ATTR) if (n.hasAttribute(a)) add(n.getAttribute(a));
    n.childNodes.forEach(walk);
  };
  window.__walk = () => walk(document.body);
  window.__spyOn = () => { __walk(); new MutationObserver((l) => { for (const m of l) if (m.type === 'childList') m.addedNodes.forEach(walk); else walk(m.target); })
    .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR }); };
  const C = CanvasRenderingContext2D.prototype;
  for (const k of ['fillText', 'strokeText']) { const f = C[k]; C[k] = function (t, ...a) { __drawn[t] = this.font; return f.call(this, t, ...a); }; }
})();`;
const en = fs.readFileSync(path.join(REPO, 'i18n/en.txt'), 'utf8').split('\n').filter((l) => l.includes(' ⇒ ') && !l.startsWith('#')).map((l) => l.split(' ⇒ '));
const values = new Set(en.map(([k, v]) => (v === '=' ? k : v))), keys = new Set(en.map(([k]) => k).filter((k) => !values.has(k)));
const french = (s) => { const t = s.replace(OK, ''); return keys.has(s) || ACCENT.test(t) || WORDS.test(t); };
const bad = [], counts = {};
const judge = (where, list) => { counts[where] = list.length; for (const s of list) if (french(s)) bad.push(`${where}: ${s.slice(0, 120)}`); };

// the check itself knows French from English
for (const s of ['Boulangerie', 'Retour au salon', 'DÉPARTS', 'ACCÈS', 'Partie terminée']) assert.ok(french(s), 'not seen as French: ' + s);
for (const s of ['Harbour café', 'Main menu', 'Passage', 'Garage', 'Place', '30 rounds']) assert.ok(!french(s), 'taken for French: ' + s);

const browser = await launchEfcBrowser(['--mute-audio']);
const errors = [];

async function game() {
  const g = await openGame({ browser, noMap: true, w: 1280, h: 720, init: spy, reducedMotion: 'reduce', settings: { map: 'claudov', mode: 'raid' } }), page = g.page;
  page.setDefaultTimeout(120000);
  await page.evaluate(() => { __spyOn(); efcDevMode(true); });
  // ---------- menus ----------
  for (const s of ['main', 'raid', 'hideout', 'options']) { await page.evaluate((n) => uiOpen(n, n === 'main' ? [] : ['main']), s); await page.waitForTimeout(250); }
  const tabs = await page.locator('#optMenu .tabs button').count();
  assert.ok(tabs >= 4, 'Settings tabs: ' + tabs);
  for (let i = 0; i < tabs; i++) { await page.evaluate((k) => document.querySelectorAll('#optMenu .tabs button')[k].click(), i); await page.waitForTimeout(120); }
  // ---------- names and painted signs of every map on offer ----------
  const maps = await page.evaluate(async () => {
    await document.fonts.load('20px "EFC Yantis"');
    const text = [], kits = {};
    const drawn = (k, fn) => { __drawn = {}; fn(); kits[k] = Object.entries(__drawn); };
    drawn('shared', () => { signAtlas(); decalAtlas(); });
    for (const id of [...MAPS.map((m) => m.id), 'range']) {
      const D = MAP_DEFS[id], m = MAPS.find((q) => q.id === id);
      if (m) text.push(m.name, m.tag, m.desc);
      text.push(...(D.zones || []).map((z) => z[0]), ...((D.efc && D.efc.extracts) || []).map((e) => e.name));
      if (D.kit) drawn(id, () => D.kit());
    }
    __drawn = {};
    return { text: text.filter(Boolean), kits };
  });
  judge('map names', [...new Set(maps.text)]);
  for (const [k, list] of Object.entries(maps.kits)) {
    judge('signs ' + k, list.map((d) => d[0]));
    if (['shared', 'claudov', 'outpost', 'convoy', 'roadblock', 'river', 'forest', 'village'].includes(k)) for (const [t, font] of list) if (t.trim()) assert.match(font, /EFC Yantis/, `${k} sign not in the Yantis script: ${t}`);
  }
  for (const w of ['GROCER', 'BAKERY', 'PHARMACY', 'NO BILLS', 'PARKING']) assert.ok(maps.kits.shared.some((d) => d[0] === w), 'shared sign ' + w);
  for (const k of ['claudov', 'outpost', 'convoy', 'roadblock', 'river', 'forest', 'village']) assert.ok(maps.kits[k].some((d) => d[0] === 'HARBOUR MASTER'), k + ' port signs');
  // ---------- a raid ----------
  await page.evaluate(async () => { await mapEnsure('claudov'); GPUX.halt = true; LOCK.fallback = true; startMatch({}); });
  await simRun(page, 0.5);
  await page.evaluate(() => {
    const step = (n) => { for (let i = 0; i < n; i++) { for (const b of entities) if (!b.isPlayer && b.alive) { b.pos.set(9999, 0, 9999); b.target = null; } matchTick(1 / 30, false); } }; // (hostiles kept out)
    const key = (code, type) => document.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }));
    efcUirOpen('inv'); step(5); efcUirClose();
    const c = efcCall('world:containers'); if (c && c.length) { efcUirOpen('cont', c[0].id); step(5); efcUirClose(); }
    key('KeyR', 'keydown'); step(40); key('KeyR', 'keyup'); step(60);
    pauseGame(); __walk(); resumeGame(); MATCH.state = 'playing';
    const me = PL.ent, bot = entities.find((e) => !e.isPlayer && e.alive);
    me.health = 5; me.protT = 0; applyDamage(me, 150, bot, 'test', false, new V3(0, 0, -1));
    window.__downed = !!me.efcDowned; step(30); __walk();
    me.protT = 0; applyDamage(me, 500, bot, 'test', true, new V3(0, 0, -1)); step(150); __walk();
    window.__dead = !me.alive;
  });
  assert.deepEqual(await page.evaluate(() => [__downed, __dead]), [true, true], 'downed, then dead');
  await page.evaluate(() => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; EFC_LVL.force = true;
    for (const result of ['dead', 'extracted']) efcEmit('raid:over', { result, kills: 3, time: 600, extract: 'North gate', value: 4000, items: [{ id: 'pack_s' }] });
  });
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#efcSum').isVisible(), true, 'raid summary');
  judge('game page', await page.evaluate(() => { __walk(); return Object.keys(__seen); }));
  judge('raid canvases', await page.evaluate(() => Object.keys(__drawn)));
  errors.push(...g.errors); await page.close();
}

async function range() {
  const g = await openGame({ browser, hash: '#range', noMap: true, w: 960, h: 540, init: spy, settings: { map: 'claudov', mode: 'raid' } }), page = g.page;
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 400000, polling: 500 });
  const open = await page.evaluate(() => {
    __spyOn(); GPUX.halt = true; for (let k = 0; k < 20; k++) matchTick(1 / 30, false);
    efcFoxTalk(); const talk = EFC_FOX_TALK.open, n = document.querySelectorAll('.efc-fox-btn').length;
    for (let i = 0; i < n; i++) { efcFoxTalkPick(i); __walk(); for (let k = 0; k < 4 && EFC_FOX_TALK.open && /Go on/.test(document.querySelector('.efc-fox-btn').textContent); k++) { efcFoxTalkPick('next'); __walk(); } }
    __walk(); if (EFC_FOX_TALK.open) efcFoxTalkClose();
    efcTuneOpen(); __walk();
    return [talk, EFC_TUNE.open];
  });
  assert.deepEqual(open, [true, true], 'Kaiser Cat and the tuning board open');
  judge('range page', await page.evaluate(() => Object.keys(__seen)));
  errors.push(...g.errors); await page.close();
}

const DIST = path.join(REPO, 'dist');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { const p = path.join(DIST, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
async function island() {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => errors.push('[island] ' + e.message));
  await page.addInitScript(spy);
  await page.goto(`http://127.0.0.1:${srv.address().port}/island.html#new`, { timeout: 120000 });
  await page.waitForFunction(() => document.querySelectorAll('.tname').length >= 9 && localStorage.getItem('loya-campaign-v1'), null, { timeout: 180000 });
  await page.evaluate(() => __spyOn());
  await page.click('.opening-skip', { timeout: 5000 }).catch(() => {}); // (no opening shown: nothing to skip)
  for (const k of ['p', 'Escape', 'j', 'Escape']) { await page.keyboard.press(k); await page.waitForTimeout(600); }
  judge('island page', await page.evaluate(() => { __walk(); return Object.keys(__seen); }));
  await page.close();
}

try {
  await Promise.all([game(), range(), island()]);
  console.log('texts checked', JSON.stringify(counts));
  for (const k of ['game page', 'range page', 'island page']) assert.ok(counts[k] > 20, k + ': too little text read');
  assert.deepEqual([...new Set(bad)], [], 'French text');
  assert.deepEqual(errors, []);
  console.log('test-loya-english ok');
} finally { await browser.close(); srv.close(); }
