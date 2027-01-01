// Plays a whole LoYa campaign in the built game, headless and muted: a new save, the first hour, convoys, villages, towns, the fort, the city.
// Every raid is played by a stand-in player (play-bot.js) against the real enemies with the real allies, and everything on the island goes
// through its own buttons. It is a look at how the systems fit together, not a pass/fail test: read the log. About a minute and a half a raid.
// Usage: python3 build.py; node tools/dev/loya/play-campaign.mjs [dist] [out dir] ; SHOT=1 a picture per step, OPS=n at most n raids,
// FROM=save.json carries on from a save the script wrote, TOUGH=0.12 the share of damage the player takes.
// PLAYER=person the stand-in who plays like a person (play-person.js, U40), SKILL=novice|average|good; PROMPTS=1 writes down every line of text on the screen in a raid, when it
// came and how long it stood (prompts-<n>.json), and says which were gone before they could be read or stood over each other (U44).
// LARGE=1 with the campaign's large battles (SC7), CORE2=1 every raid on the second processor core (SC8), PC=weak a slow computer's sizes (else a normal one's).
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = process.argv[2] || 'dist', out = process.argv[3] || '/tmp/loya-play', KEY = 'loya-campaign-v1', OPS = +(process.env.OPS || 40);
fs.mkdirSync(out, { recursive: true });
const PERSON = process.env.PLAYER === 'person', BOT_SRC = fs.readFileSync(new URL('./play-bot.js', import.meta.url), 'utf8') + (PERSON ? fs.readFileSync(new URL('./play-person.js', import.meta.url), 'utf8') : '');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]) || 'index.html'); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
const U = `http://localhost:${srv.address().port}`, t0 = Date.now(), at = () => `${((Date.now() - t0) / 1000).toFixed(0)}s`;
const b = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 1280, height: 720 } }); pg.setDefaultTimeout(180000);
if (!process.env.SHOT) await pg.addInitScript(() => { for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) WebGL2RenderingContext.prototype[n] = () => {}; }); // nobody looks: no pictures, twice as fast
const errs = []; let n = 0, stage = 'start';
const log = (k, v) => { const l = `[${at()}] ${k}${v === undefined ? '' : ': ' + (typeof v === 'string' ? v : JSON.stringify(v))}`; console.log(l); fs.appendFileSync(path.join(out, 'log.txt'), l + '\n'); };
pg.on('pageerror', (e) => { errs.push([stage, e.message]); log('PAGE ERROR', `${stage}: ${e.message} ${(e.stack || '').split('\n').slice(1, 4).join(' ')}`); });
pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) { errs.push([stage, m.text()]); log('CONSOLE', `${stage}: ${m.text()}`); } });
const from = process.env.FROM ? JSON.parse(fs.readFileSync(process.env.FROM, 'utf8')) : null;
await pg.addInitScript(([s, from, large]) => { try { if (large) localStorage.setItem('loya-large', 'on'); if (!localStorage.getItem('dc_settings')) localStorage.setItem('dc_settings', s); if (from && !localStorage.getItem('play-in')) for (const [k, v] of Object.entries(from)) localStorage.setItem(k, v); localStorage.setItem('play-in', '1'); } catch (e) {} window.MATCH_COUNTDOWN = 0; window.EFC_TEST = true;
  addEventListener('DOMContentLoaded', () => { window.SAID = []; let last = ''; new MutationObserver(() => { const t = document.querySelector('#toast')?.textContent; if (t && t !== last) SAID.push((last = t)); }).observe(document, { subtree: true, childList: true, characterData: true }); });
}, [JSON.stringify({ quality: 'low', sv: 7, dynres: false, eco: false, map: 'claudov', mode: 'raid', difficulty: +(process.env.AI || 1) }), from, !!process.env.LARGE]);
const shot = async (name) => { if (process.env.SHOT) await pg.screenshot({ path: path.join(out, `${String(++n).padStart(2, '0')}-${name}.jpg`), type: 'jpeg', quality: 80 }).catch(() => {}); };
const save = () => pg.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
const keep = async (name) => fs.writeFileSync(path.join(out, name + '.json'), JSON.stringify(await pg.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => k !== 'play-in')))));
async function islandReady() {
  await pg.waitForFunction(() => window.PARP_MAP?.campaign, null, { timeout: 120000 }); await pg.waitForTimeout(1200);
  if (await pg.locator('.campaign-opening').count()) { log('opening', (await pg.locator('.campaign-opening').innerText()).replace(/\s+/g, ' ').slice(0, 200)); await pg.click('.opening-skip'); await pg.waitForFunction(() => !document.querySelector('.campaign-opening')); }
}
/* What the island says now, for the log and the choices */
const see = () => pg.evaluate(async () => {
  const c = PARP_MAP.travel.campaign, I = (p) => import(new URL('island/' + p, location.href).href), [C, R, F, T, H, Cf, Mo] = await Promise.all(['shared/campaign/contacts.js', 'shared/campaign/response.js', 'loya/first-hour.js', 'map/island.js', 'shared/campaign/operations.js', 'shared/campaign/defence.js', 'loya/moods.js'].map(I));
  const own = Object.fromEntries(T.SETTLEMENTS.map((s) => [s.id, C.ownerOf(c, s)])), F0 = Object.entries(c.band.fighters), fh = F.firstHour(c), camp = Cf.campOf(c, T.SETTLEMENTS);
  return { day: c.world.clock.day, hour: +c.world.clock.hour.toFixed(1), heat: Math.round(c.world.heat), tier: R.response(c).tier, score: R.response(c).score, fit: F0.filter(([, f]) => !f.wounded).length, all: F0.length, xp: F0.map(([i, f]) => `${i}:${f.class}:${f.xp}/${f.career || 0}${f.wounded ? ' W' + Math.ceil(f.healIn) : ''}`), stash: c.stash, goods: c.goods.length, own, moods: Object.fromEntries(T.SETTLEMENTS.filter((s) => s.kind !== 'camp').map((s) => [s.id, Mo.moodOf(c, s)])), men: Object.fromEntries(Object.entries(c.world.settlements).map(([k, s]) => [k, [s.garrison, s.militia]])), gone: Object.keys(C.SOURCES).filter((i) => C.isGone(c, i)), counter: Object.values(c.world.counterattacks || {}).map((a) => [a.id, a.state, a.strength]), hunters: c.world.hunters, step: fh && [fh.step.id, fh.text], op: H.operation(c).text, camp: camp && camp.id, said: SAID.splice(0) };
});
const panel = () => pg.evaluate(() => { const p = document.querySelector('.encounter'); return !p || p.hidden ? null : { title: p.querySelector('h2')?.textContent, text: p.innerText.replace(/\s+/g, ' ').slice(0, 420), dead: [...p.querySelectorAll('button')].filter((x) => x.disabled).map((x) => x.id), attack: !document.querySelector('#enc-attack')?.disabled, scatter: !!document.querySelector('#enc-scatter'), rear: !!document.querySelector('#enc-rearguard:not([disabled])') }; });
/* March to a place or a party by the map's own order, the world running in half-hours; stops at the first panel */
async function march(id, hours = 90) {
  const go = await pg.evaluate(async (id) => { const M = PARP_MAP, { byId } = await import(new URL('island/map/island.js', location.href).href), p = M.parties.parties.find((q) => q.id === id), s = byId(id), t = s || (p && { x: p.root.position.x, z: p.root.position.z }); if (!t) return null; return !!M.travel.moveTo(t.x, t.z); }, id);
  if (!go) { log('march', `no way to ${id}`); return null; }
  for (let i = 0; i < hours * 2; i++) {
    await pg.waitForTimeout(120); const p = await panel(); if (p) return p;
    const st = await pg.evaluate((id) => { const M = PARP_MAP, p = M.parties.parties.find((q) => q.id === id), T = M.travel; if (p && p.root.visible && Math.hypot(p.root.position.x - T.party.x, p.root.position.z - T.party.z) > 10) { const e = T.party.route?.points?.at(-1); if (!e || Math.hypot(e.x - p.root.position.x, e.z - p.root.position.z) > 8) T.moveTo(p.root.position.x, p.root.position.z); } M.campaign.world.skip(0.5); return { route: !!T.party.route, seen: !p || p.root.visible }; }, id);
    if (!st.route) { await pg.waitForTimeout(700); return await panel(); }
  }
  return null;
}
async function band(fn) { if (await panel()) { await pg.locator('#enc-leave, #enc-rearguard, #enc-scatter').first().click().catch(() => {}); await pg.waitForTimeout(400); } await pg.keyboard.press('p'); await pg.waitForSelector('.band-panel:not([hidden])'); const r = await fn(); await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); return r; }
const promote = () => band(async () => { const did = []; for (let i = 0; i < 12 && (await pg.locator('.band-panel .path.ready button').count()); i++) { did.push(await pg.locator('.band-panel .path.ready button').first().evaluate((x) => { const t = x.closest('.path')?.innerText.replace(/\s+/g, ' ').slice(0, 60); x.click(); return t; })); await pg.waitForTimeout(150); } return did; });
const recruit = () => band(async () => { let k = 0; for (; k < 4 && (await pg.locator('#village-recruit:not([disabled])').count()); k++) { await pg.locator('#village-recruit').evaluate((x) => x.click()); await pg.waitForTimeout(150); } return k; });
const restHere = (h) => band(async () => { const q = pg.getByRole('button', { name: `Rest ${h} h` }); if (await q.isDisabled()) return false; await q.evaluate((x) => x.click()); await pg.waitForTimeout(200); return true; });
/* In the page: what stands on the screen, five times a second of the raid's own time. One entry a text, its changing figures aside */
function watchPrompts() {
  const on = new Map(), L = []; let next = 0; const shown = (e) => { for (let n = e; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.3) return false; } return true; };
  const look = () => { const now = MATCH.time, seen = new Set(), me = PL.ent;
    for (const e of document.querySelectorAll('#hud *')) { if (e.childElementCount > 3) continue; const own = [...e.childNodes].some((n) => n.nodeType === 3 && /[a-z]{3}/i.test(n.data)); if (!own || (e.parentElement.closest('span,p') && e.tagName === 'B')) continue; const t = e.textContent.replace(/\s+/g, ' ').trim(); if (t.split(' ').length < 3 || !shown(e)) continue;
      const k = (e.closest('[id]')?.id || '') + '|' + t.replace(/\d+/g, '#'); seen.add(k); if (!on.has(k)) { const b = e.getBoundingClientRect(); const r = { at: +now.toFixed(1), box: e.closest('[id]')?.id, text: t, y: Math.round(b.top), x: Math.round(b.left), w: Math.round(b.width), h: Math.round(b.height), down: !!(me.efcDowned || !me.alive), hp: Math.round(me.health), foes: BOT.foes().filter((f) => f.target === me).length }; on.set(k, r); L.push(r); } }
    for (const [k, r] of on) if (!seen.has(k)) { r.for = +(now - r.at).toFixed(1); on.delete(k); } };
  efcOn('tick', () => { if (MATCH.time >= next && MATCH.state === 'playing') { next = MATCH.time + 0.2; look(); } });
  window.PROMPTS = { end: () => { for (const r of on.values()) r.for = +(MATCH.time - r.at).toFixed(1); return { secs: Math.round(MATCH.time), L }; } };
}
/* A line needs about 0.25 s a word and a second to notice it */
function judgePrompts({ secs, L }, note) {
  const words = (t) => t.split(' ').length, short = L.filter((r) => r.for < 1 + 0.25 * words(r.text) - 0.3), over = [];
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.text === b.text || a.text.includes(b.text) || b.text.includes(a.text)) continue; const t = Math.min(a.at + a.for, b.at + b.for) - Math.max(a.at, b.at); if (t > 0.5 && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h - 2 && b.y < a.y + a.h - 2) over.push([a.at, a.box, a.text.slice(0, 60), b.box, b.text.slice(0, 60), +t.toFixed(1)]); }
  const first = L.filter((r) => r.box === 'efcFirstRaid').map((r) => [r.at, r.for, r.text, r.foes ? 'shot at' : '']), said = L.map((r) => r.at).sort((a, b) => a - b); let gap = 0; for (let i = 1; i < said.length; i++) gap = Math.max(gap, said[i] - said[i - 1]);
  log('prompts ' + note, { secs, lines: L.length, longestSilence: Math.round(gap), lessons: first, tooShort: short.map((r) => [r.at, r.for, r.box, r.text.slice(0, 70)]), over: over.slice(0, 12) });
}
/* The fight on the open panel: the game page, the raid, the way back */
const raids = [];
async function fight(note, before) {
  const d = await panel(); log(`RAID ${raids.length + 1} ${note}`, d); await shot(`${note}-panel`);
  if (!process.env.NOPREP && (await pg.locator('#enc-prepare:not([disabled])').count())) { await pg.locator('#enc-prepare').click(); await pg.waitForTimeout(500); log('prepared', await panel()); await shot(`${note}-prepared`); }
  if (!/loya-op/.test(pg.url())) await Promise.all([pg.waitForURL(/index\.html#loya-op/, { timeout: 60000 }), pg.locator('#enc-attack').click()]); stage = `raid ${raids.length + 1} ${note}`;
  await pg.waitForFunction(() => typeof MATCH !== 'undefined' && MATCH.state === 'menu' && UI.screen === 'loyaop', null, { timeout: 300000, polling: 200 });
  const op = await pg.evaluate(() => { const { rebel, allies, ...o } = EFC.loya.op; return { ...o, lead: rebel.id, allies: allies.map((a) => a.id + ':' + a.class) }; }); log('operation', op);
  await pg.evaluate(BOT_SRC); // (the page's own rules block an added script tag)
  await pg.evaluate(([t, person]) => { BOT.hook(); BOT.tough = t; if (person) { BOT.careful = true; BOT.person(person); } }, [+(process.env.TOUGH || (PERSON ? 1 : 0.12)), PERSON && (process.env.SKILL || 'average')]);
  if (process.env.PROMPTS) await pg.evaluate(watchPrompts);
  // (nothing is drawn here, so this machine's own few threads and low quality say nothing about the size of a battle)
  await pg.evaluate(([core2, weak]) => { EFC_CORE2.all = core2; EFC_CORE2.wait = 180000; EFC_CORE2.lost = 60000; efcLargeWeak = () => weak; window.CORE2N = 0; }, [!!process.env.CORE2, process.env.PC === 'weak']); // eslint-disable-line no-undef await shot(`${note}-operator`);
  await pg.click('#efcLoActs [data-lo="ready"]');
  await pg.waitForFunction(() => MATCH.state === 'playing' && EFC_RAID.state === 'live', null, { timeout: 300000, polling: 200 });
  const start = await pg.evaluate(() => ({ map: MAPL.id, foes: BOT.foes().length, bots: entities.length, night: efcCall('raid:night'), weather: efcCall('raid:weather'), exits: efcRaidExtracts().map((x) => [x.id, x.openAt]), core2: EFC_CORE2.live || EFC_C2P.fail || false, differ: (EFC_C2P.diff || []).slice(0, 4), size: efcBattleOp() ? { ...efcBattleSize(), next: EFC_BATTLE_FIGHT.fresh, rebels: EFC_ALLY.on.length } : null })); log('start', start);
  await pg.evaluate(async () => { BOT.still(true); await BOT.step(3); }); await shot(`${note}-start`);
  if (before) await pg.evaluate(before);
  await pg.evaluate(() => BOT.objective()); await shot(`${note}-objective`);
  await pg.evaluate(async () => { if (BOT.live() && !EFC_DEF.on && !efcConvoyMap()) await BOT.loot(26, 7); }); await pg.evaluate(() => BOT.out());
  await pg.evaluate(() => { for (let i = 0; i < 400 && !EFC_RAID.overSent; i++) matchTick(1 / 30, false); });
  const rep = await pg.evaluate(() => ({ ...BOT.report(), result: efcCall('loya:raidState').result, sum: $('efcSumStats')?.innerText.replace(/\s+/g, ' '), title: $('efcSumTitle')?.textContent, log: BOT.log, core2: EFC_C2P.info ? { live: EFC_CORE2.live, fail: EFC_C2P.fail, errs: (EFC_C2P.errs || []).slice(0, 5), ...EFC_C2P.stats, lag: BOT.lag || 0, ms: EFC_C2P.info.ms } : null, battle: efcBattleOp() ? { lost: EFC_BATTLE_FIGHT.lost, fallen: EFC_BATTLE_FIGHT.fallen, fresh: EFC_BATTLE_FIGHT.fresh } : null }));
  await pg.evaluate(() => BOT.still(false));
  if (process.env.PROMPTS) { const P = await pg.evaluate(() => PROMPTS.end()); fs.writeFileSync(path.join(out, `prompts-${raids.length + 1}.json`), JSON.stringify(P, null, 1)); judgePrompts(P, note); }
  fs.writeFileSync(path.join(out, `raid-${raids.length + 1}-${note}.json`), JSON.stringify(rep, null, 1)); const { log: L, ...short } = rep; log('raid', short); raids.push({ note, ...short }); await shot(`${note}-summary`);
  if (!rep.result) { log('STUCK', 'the raid has no result'); throw new Error('no result'); }
  await pg.locator('#efcSumAgain:visible, #efcSumHide:visible').first().click();
  for (let i = 0; i < 40 && !/island\.html/.test(pg.url()); i++) { await pg.waitForTimeout(500); await pg.evaluate(() => typeof efcCall === 'function' && efcCall('loya:levelup')?.open && $('efcLvlGo')?.click()).catch(() => {}); }
  stage = `island after ${note}`; await pg.waitForURL(/island\.html/); await islandReady(); await pg.waitForTimeout(1500); await shot(`${note}-back`);
  const s = await see(); log('island', s); if (/^won|free/.test('') || s.said.length) log('said', s.said); await keep(`save-${raids.length}`); return { rep, s };
}
const HAVENS = ['oros-camp', 'lithia', 'korfos', 'pelekas', 'vrisi', 'agia-marina', 'myrtia', 'fort-orion'];
// FIT=7 fighters fit before the band moves on, LEAVE=armoured the parties (by title) it lets pass, as a careful player would
const FIT = +(process.env.FIT || 7), LEAVE = process.env.LEAVE ? new RegExp(process.env.LEAVE, 'i') : null;
/* Hunters on the way are fought when the band can, else shaken off */
async function meet(p, note) {
  if (((process.env.ONLY && /convoy/i.test(p.title)) || (LEAVE && LEAVE.test(p.title))) && (await pg.locator('#enc-leave:not([disabled])').count())) { await pg.locator('#enc-leave').click(); await pg.waitForTimeout(400); log('left the convoy alone', p.title); return { s: await see() }; }
  if (p.attack) return fight(note);
  await pg.locator(p.scatter ? '#enc-scatter' : p.rear ? '#enc-rearguard' : '#enc-leave').click(); await pg.waitForTimeout(400); const s = await see(); log(p.scatter ? 'scattered' : p.rear ? 'rearguard' : 'left', s.said); return { s };
}
async function heal(s) {
  for (let i = 0; i < 12 && s.fit < Math.min(s.all, FIT); i++) {
    const near = await pg.evaluate(async ([ids, own]) => { const { byId } = await import(new URL('island/map/island.js', location.href).href), T = PARP_MAP.travel.party; return ids.filter((h) => own[h] !== 'invader').map((h) => [h, Math.hypot(byId(h).x - T.x, byId(h).z - T.z)]).sort((a, b) => a[1] - b[1]); }, [HAVENS, s.own]);
    if (near[0][1] > 12) { const p = await march(near[0][0]); if (p) { const r = await meet(p, 'met-' + p.title.toLowerCase().replace(/\W+/g, '-')); s = r.s; continue; } }
    const ok = await restHere(24); await pg.waitForTimeout(500); const p = await panel(); s = await see(); log('rest 24h', { at: near[0][0], ok, fit: `${s.fit}/${s.all}`, day: s.day, heat: s.heat, said: s.said, counter: s.counter });
    if (p) { const r = await meet(p, 'met-' + p.title.toLowerCase().replace(/\W+/g, '-')); s = r.s; }
  }
  return s;
}
// (the towns between Fort Orion and Yantov are only there to win back after a counter-attack)
const PLAN = (process.env.PLAN || 'oros-roadblock,korfos-checkpoint,supply-convoy,myrtia,agia-marina,fort-orion,korfos,lithia,pelekas,vrisi,kastro').split(',');
try {
  stage = 'island'; await pg.goto(`${U}/island.html${from ? '' : '#new'}`); await islandReady(); let s = await see(); log('island', s); await shot('island-new');
  const tries = {};
  while (raids.length < OPS && Object.values(s.own).includes('invader')) {
    const did = await promote(); if (did.length) { log('promoted', did); await shot('promoted'); } const got = await recruit(); if (got) log('recruited', got);
    s = await heal(await see());
    const siege = !process.env.ONLY && s.counter.find((a) => ['marching', 'besieging'].includes(a[1])), next = siege ? siege[0].replace('retake-', '') : PLAN.find((i) => (s.own[i] ? s.own[i] === 'invader' : !s.gone.includes(i)) && (tries[i] || 0) < (i === 'kastro' ? 16 : 4)); // (Yantov falls district by district, W22)
    const gone = await pg.evaluate(() => PARP_MAP.travel.campaign.lost || null); if (gone) { log('THE WAR IS LOST', gone); await shot('lost'); break; } // the camp fell a second time
    if (!next) { log('nothing left on the plan'); break; }
    // a freed district of Yantov is held for a while before the next (CITY_RULE.hours): the world runs on until then, or until he strikes
    if (next === 'kastro' && !siege) {
      const waited = await pg.evaluate(async () => { const { cityState } = await import(new URL('island/loya/yantov.js', location.href).href), M = PARP_MAP, c = M.travel.campaign; let h = 0; while (cityState(c).hold > 0 && h < 48 && !Object.values(c.world.counterattacks).some((a) => ['marching', 'besieging'].includes(a.state))) { M.campaign.world.skip(1); h++; } return h; });
      if (waited) { log('held the district', { hours: waited }); s = await see(); if (s.counter.some((a) => ['marching', 'besieging'].includes(a[1]))) continue; }
    }
    let p = await march(next); if (siege) for (let i = 0; i < 40 && !p; i++) { await pg.evaluate(() => PARP_MAP.campaign.world.skip(1)); await pg.waitForTimeout(250); p = await panel(); }
    if (!p) { tries[next] = (tries[next] || 0) + 1; s = await see(); log('no panel', { next, said: s.said }); continue; }
    const r = await meet(p, next); if (!r.rep || r.rep.result.opId.includes(next)) tries[next] = (tries[next] || 0) + 1; s = r.s; // (a party met on the way is no try at the place)
  }
  if (!Object.values(s.own).includes('invader')) { await pg.waitForTimeout(9000); await shot('yantov-free'); log('YANTOV IS FREE', await pg.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 900))); await pg.waitForTimeout(6000); await shot('the-end'); }
} catch (e) { log('CRASH', `${stage}: ${e.message.split('\n')[0]} at ${pg.url()}`); await shot('crash'); process.exitCode = 1; } finally { log('raids', raids.map((r) => [r.note, r.map, r.result?.outcome, r.result?.objective?.done ?? r.result?.defence, r.secs])); log('page errors', errs.length ? errs : 'none'); await b.close(); srv.close(); }
