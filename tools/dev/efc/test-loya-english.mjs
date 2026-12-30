// English only (card G22, extended G53): walks the menus, dev battles menu, every Settings tab, Hideout and Operator, a raid (inventory,
// mag check, pause, quit ask, click-to-play, first-time tip, empty hands, downed, death, summary, level-up), scouted town, town defence,
// large battle, the range (Kaiser Cat, tuning board, pause), the walkable camp and the island page (including saves, ask-back, ask-new,
// defeat, enc-large), and paints every map's signs. All text put in the page and the final words drawn on canvases are checked: no French
// key of i18n/en.txt left as it is, no common French word, no French accent. The credits screen is left out (names of authors and
// recordings). Needs a build. Headless and muted: node tools/dev/efc/test-loya-english.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { openGame, launchEfcBrowser, simRun, REPO } from './harness.mjs';
import { homeSave } from './loya-home-save.mjs';
import { KEY, savesFull, defeated, largeBattle } from '../island/island-saves.mjs';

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
  mark('game: menus');
  for (const s of ['main', 'raid', 'hideout', 'options']) { await page.evaluate((n) => uiOpen(n, n === 'main' ? [] : ['main']), s); await page.waitForTimeout(250); }
  const devOpen = await page.evaluate(() => { uiOpen('main', []); EFC_DEV.taps = 0; for (let i = 0; i < 7; i++) $('efcBuild').click(); const ok = $('efcDevMenu').open && document.querySelectorAll('#efcBattles button').length > 0; __walk(); $('efcDevMenu').close(); return ok; });
  assert.equal(devOpen, true, 'dev battles menu opened');
  const tabs = await page.locator('#optMenu .tabs button').count();
  assert.ok(tabs >= 4, 'Settings tabs: ' + tabs);
  for (let i = 0; i < tabs; i++) { await page.evaluate((k) => document.querySelectorAll('#optMenu .tabs button')[k].click(), i); await page.waitForTimeout(120); }
  mark('game: maps');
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
  mark('game: raid');
  await page.evaluate(async () => { await mapEnsure('claudov'); GPUX.halt = true; LOCK.fallback = true; startMatch({}); });
  await simRun(page, 0.5);
  await page.evaluate(() => {
    const step = (n) => { for (let i = 0; i < n; i++) { for (const b of entities) if (!b.isPlayer && b.alive) { b.pos.set(9999, 0, 9999); b.target = null; } matchTick(1 / 30, false); } }; // (hostiles kept out)
    const key = (code, type) => document.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }));
    efcUirOpen('inv'); step(5); efcUirClose();
    const c = efcCall('world:containers'); if (c && c.length) { efcUirOpen('cont', c[0].id); step(5); efcUirClose(); }
    key('KeyR', 'keydown'); step(40); key('KeyR', 'keyup'); step(60);
    // G53: Click to play, pause quit question, first-time tip, empty hands
    EFC_LOCKP.ev = null; showLockPrompt(true); efcLockPromptText(); __walk(); showLockPrompt(false);
    EFC_LOYA_RAID.op = { id: 'en-p', op: 'depot', map: 'claudov', rebel: { id: 'mila', name: 'Mila' } };
    pauseGame(); $('quitBtn').click(); __walk(); $('efcQuitStay').click(); MATCH.state = 'playing';
    localStorage.removeItem('loya-met'); EFC_MET_PAGE.clear(); EFC_MET.on = true; EFC_MET.n = 0; EFC_MET.hideAt = 0; EFC_MET.checkT = MATCH.time + 30;
    efcMetTell('mines'); __walk(); efcMetHide();
    const prevPrimary = EFC.inv.slots.primary, prevSide = EFC.inv.slots.sidearm;
    EFC.inv.slots.primary = EFC.inv.slots.sidearm = null; efcEmit('inv:changed'); PL.ent.arms.cur = 0; PL.knifeOut = false; step(10);
    PL.queued = true; matchTick(1 / 30, false); __walk();
    EFC.inv.slots.primary = prevPrimary; EFC.inv.slots.sidearm = prevSide; efcEmit('inv:changed');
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
  // ---------- G53: scouted town, town defence, large battle ----------
  mark('game: scout');
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0; GPUX.halt = true; LOCK.fallback = true;
    toMenu('main');
    const op = { id: 'en-sct', op: 'ambush', seed: 5, night: false, scout: true, free: true, cover: 1, known: 0, region: 'agia-marina', place: 'Marezha', map: 'claudov', allies: [], rebel: { id: 'player', name: 'Ana', level: 1, perks: {} } };
    EFC.loya.op = op; efcEmit('loya:op', op);
  });
  await page.waitForFunction(() => UI.screen === 'loyaop', null, { timeout: 60000 });
  await page.evaluate(() => {
    __walk();
    efcCall('loya:start', { op: EFC.loya.op, rebel: EFC.loya.op.rebel }); startMatch({});
    for (let i = 0; i < 15; i++) matchTick(1 / 30, false); __walk();
    toMenu('main');
  });
  mark('game: defend');
  await page.evaluate(() => {
    const defOp = { id: 'en-def', op: 'ambush', seed: 5, night: false, region: 'agia-marina', map: 'claudov', defend: 'Marezha', strength: 14, prepared: true, rebel: { id: 'player', name: 'Ana', level: 1, perks: {} }, allies: [['mila', 'Mila', 'marksman']].map(([id, name, c]) => ({ id, name, class: c, level: 2 })) };
    EFC.loya.op = defOp; efcCall('loya:start', { op: defOp, rebel: defOp.rebel }); startMatch({});
    for (let i = 0; i < 15; i++) matchTick(1 / 30, false); __walk();
    toMenu('main');
  });
  mark('game: battle');
  const battleLines = await page.evaluate(async () => {
    if (!EFC_LAZY.started) efcLazyStart('battle');
    await EFC_LAZY.promise;
    const bOp = Object.assign(efcBattleMake('suburbs', 'heavy'), { map: 'claudov' });
    if (!EFC_BATTLE.base) EFC_BATTLE.base = entities.length;
    Object.assign(EFC_BATTLE, { on: true, op: bOp, won: false });
    EFC.loya.op = null; EFC_ALLY.volunteers = bOp.volunteers.length;
    efcCall('loya:start', { op: bOp, rebel: bOp.rebel });
    startMatch({});
    EFC_BATTLE_FIGHT.next = 0;
    for (let i = 0; i < 6; i++) matchTick(1 / 30, false); __walk();
    const preObj = efcObjLines().map((l) => l[0]);
    efcBattleGo(); EFC_BATTLE_FIGHT.next = 0;
    for (let i = 0; i < 36; i++) matchTick(1 / 30, false); __walk();
    const liveObj = efcObjLines().map((l) => l[0]);
    for (const s of [...preObj, ...liveObj]) if (s) __seen[s] = 1;
    EFC_BATTLE.on = false; EFC_BATTLE.op = null; efcBattleTrim(null);
    toMenu('main');
    return { pre: preObj[0] || '', live: liveObj[0] || '' };
  });
  assert.match(battleLines.pre, /^Your squads attack soon/, 'pre-battle line: ' + battleLines.pre);
  assert.match(battleLines.live, /^Occupiers:/, 'live-battle line: ' + battleLines.live);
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
    efcTuneOpen(); __walk(); const tune = EFC_TUNE.open; if (EFC_TUNE.open) efcTuneClose();
    pauseGame(); __walk(); resumeGame();
    return [talk, tune];
  });
  assert.deepEqual(open, [true, true], 'Kaiser Cat and the tuning board open');
  judge('range page', await page.evaluate(() => Object.keys(__seen)));
  errors.push(...g.errors); await page.close();
}

async function camp() {
  const save = homeSave();
  const init = `${spy} if (!localStorage.getItem(${JSON.stringify(KEY)})) localStorage.setItem(${JSON.stringify(KEY)}, ${JSON.stringify(JSON.stringify(save))}); window.EFC_TEST = true;`;
  const g = await openGame({ browser, hash: '#camp=The%20camp', noMap: true, w: 960, h: 540, init, settings: { map: 'simoun', mode: 'raid' } }), page = g.page;
  await page.waitForFunction(() => typeof EFC_HOME !== 'undefined' && EFC_HOME.on && MATCH.state === 'playing' && efcRaidLive(), null, { timeout: 400000, polling: 500 });
  const res = await page.evaluate(() => {
    __spyOn(); GPUX.halt = true; window.requestAnimationFrame = () => 0; EFC.loya.test = true;
    const L = EFC_FOLK.list, lena = L.find((q) => q.name === 'Lena');
    if (lena) {
      const look = (p) => { const q = PL.ent.pos; PL.yaw = Math.atan2(-(p.x - q.x), -(p.z - q.z)); PL.pitch = Math.atan2(p.y - q.y - 1.62, Math.hypot(p.x - q.x, p.z - q.z)); };
      PL.ent.pos.copy(efcDefFloor(28.6, 20.2));
      for (let i = 0; i < 10; i++) { look(lena.model.J[J_CHE]); matchTick(1 / 30, true); }
      efcHomeTalk(); __walk();
    }
    const B = EFC_FOLK.beamAt;
    PL.ent.pos.copy(efcDefFloor(B.x, B.z + 2)); efcDoRead(); for (let i = 0; i < 20; i++) { matchTick(1 / 30, false); __walk(); }
    const rack = efcDoRack(); __walk(); if (rack) efcDoRackShut();
    const lines = [...efcDoNames(), ...L.flatMap((q) => efcFolkLines(q))];
    return { seen: Object.keys(__seen), lines, drawn: Object.keys(__drawn), hasLena: !!lena, rack };
  });
  assert.deepEqual([res.hasLena, res.rack], [true, true], 'camp Lena and gun rack');
  judge('camp page', [...new Set([...res.seen, ...res.lines])]);
  judge('camp canvases', res.drawn);
  errors.push(...g.errors); await page.close();
}

const DIST = path.join(REPO, 'dist');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { const p = path.join(DIST, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
async function island() {
  const seen = new Set();
  const collect = async (page) => { for (const s of await page.evaluate(() => { __walk(); return Object.keys(__seen); })) seen.add(s); };
  const openIsle = async ({ raw = null, hash = '#new', waitRescue = false }, fn) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
    page.on('pageerror', (e) => errors.push('[island] ' + e.message));
    await page.addInitScript(([k, r, s]) => {
      if (!sessionStorage.getItem('in')) {
        sessionStorage.setItem('in', '1');
        localStorage.clear();
        if (r) for (const [q, v] of Object.entries(r)) localStorage.setItem(q, v);
      }
      new Function(s)();
    }, [KEY, raw, spy]);
    await page.goto(`http://127.0.0.1:${srv.address().port}/island.html${hash}`, { timeout: 120000 });
    if (waitRescue) await page.waitForSelector('.save-rescue', { timeout: 120000 });
    else await page.waitForFunction(() => document.querySelectorAll('.tname').length >= 9 && localStorage.getItem('loya-campaign-v1') && document.querySelector('#loading')?.hidden !== false, null, { timeout: 180000 });
    await page.evaluate(() => __spyOn());
    if (fn) await fn(page);
    await collect(page);
    await page.close();
  };
  await openIsle({ hash: '#new' }, async (page) => {
    await page.click('.opening-skip', { timeout: 5000 }).catch(() => {}); // (no opening shown: nothing to skip)
    for (const k of ['p', 'Escape', 'j', 'Escape']) { await page.keyboard.press(k); await page.waitForTimeout(600); }
  });
  const full = savesFull().raw;
  await openIsle({ raw: full, hash: '' }, async (page) => {
    await page.evaluate((k) => localStorage.removeItem(k + '-saves'), KEY);
    await page.keyboard.press('p');
    await page.waitForSelector('.band-panel:not([hidden])');
    await page.evaluate(() => document.querySelector('#saves-title').scrollIntoView({ block: 'start' }));
  });
  await openIsle({ raw: full, hash: '' }, async (page) => {
    await page.keyboard.press('p');
    await page.waitForSelector('.band-panel:not([hidden])');
    await page.evaluate(() => document.querySelector('#saves-title').scrollIntoView({ block: 'start' }));
    await collect(page);
    await page.click('.save-back');
    await page.waitForSelector('.save-rescue');
  });
  await openIsle({ raw: full, hash: '#start-over', waitRescue: true });
  await openIsle({ raw: defeated().raw, hash: '', waitRescue: true });
  await openIsle({ raw: { [KEY]: JSON.stringify(largeBattle()) }, hash: '' }, async (page) => {
    await page.waitForSelector('.encounter:not([hidden])', { timeout: 60000 });
  });
  judge('island page', [...seen]);
}

const PARTS = new Set((process.env.PART || 'game,island,range,camp').split(','));
const mark = (s) => { if (process.env.EFC_EN_LOG) console.log(`[english ${Math.round(process.uptime())}s] ${s}`); };
const timed = async (k, fn) => { if (!PARTS.has(k)) return; mark(k + ' start'); await fn(); mark(k + ' done'); };
try {
  await Promise.all([timed('game', game), timed('island', island)]);
  await timed('range', range);
  await timed('camp', camp);
  console.log('texts checked', JSON.stringify(counts));
  for (const k of ['game', 'range', 'camp', 'island']) if (PARTS.has(k)) assert.ok(counts[k + ' page'] > 20, k + ' page: too little text read');
  assert.deepEqual([...new Set(bad)], [], 'French text');
  assert.deepEqual(errors, []);
  console.log('test-loya-english ok');
} finally { await browser.close(); srv.close(); }
