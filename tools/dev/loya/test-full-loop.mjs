// LoYa full loop, headless and muted, on the built dist/ (both pages served from one origin, as on Pages): a fresh island campaign,
// the band meets an enemy party and attacks, the game page opens the operator screen, Ready up starts the real raid, the rebel picks up
// loot and extracts, the summary and the level-up screen show, Continue goes back to the island, which books XP, journal and the
// deployment; then a Quick raid from the title menu, twice, and back on the island. Prints a step-by-step report, exits 1 on a failure.
// Usage: python3 build.py && node tools/dev/loya/test-full-loop.mjs [dist] ; SHOT=dir writes a screenshot per step.
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = process.argv[2] || 'dist', SHOT = process.env.SHOT;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => {
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0].split('#')[0]) || 'index.html');
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
}).listen(0);
const U = `http://localhost:${srv.address().port}`;
const b = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = [], report = [], fails = [];
pg.on('pageerror', (e) => errs.push(`[${new URL(pg.url()).pathname}] ${e.message}`));
pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) errs.push(`[${new URL(pg.url()).pathname}] console: ${m.text()}`); });
await pg.addInitScript(`try{if(!localStorage.getItem('dc_settings'))localStorage.setItem('dc_settings', ${JSON.stringify(JSON.stringify({ quality: 'low', sv: 7, dynres: false, eco: false, map: 'claudov', mode: 'raid', difficulty: 1 }))})}catch(e){}; window.MATCH_COUNTDOWN = 0; window.EFC_TEST = true;`);
pg.setDefaultTimeout(180000);
let n = 0;
const ok = (step, cond, detail) => { report.push(`${cond ? 'OK  ' : 'FAIL'} ${step}${detail ? ': ' + detail : ''}`); if (!cond) fails.push(step); console.log(report.at(-1)); return cond; };
const shot = async (name) => { if (SHOT) await pg.screenshot({ path: path.join(SHOT, `${String(++n).padStart(2, '0')}-${name}.png`) }); };
const save = () => pg.evaluate(() => JSON.parse(localStorage.getItem('loya-campaign-v1') || 'null'));
const stashIds = () => pg.evaluate(() => { const st = efcCall('stash:get'); return (st.items || []).map((i) => i.id); });

async function islandReady() {
  await pg.waitForFunction(() => window.PARP_MAP && window.PARP_MAP.travel, null, { timeout: 120000 });
  await pg.waitForTimeout(1500);
  // the opening pauses the campaign: skip it when it is there, and make sure it has gone
  if (await pg.locator('.campaign-opening').count()) {
    await pg.click('.opening-skip', { timeout: 15000 });
    await pg.waitForFunction(() => !document.querySelector('.campaign-opening'), null, { timeout: 15000 });
  }
  await pg.waitForTimeout(1000);
}
async function gameMenu() {
  await pg.waitForFunction(() => typeof MATCH !== 'undefined' && MATCH.state === 'menu' && typeof UI !== 'undefined', null, { timeout: 300000, polling: 300 });
}
/* The raid runs as fast logic ticks (real frames are very slow headless): loot in the bag, walk into the nearest open extract */
/* The rebel cannot be hurt in these raids (damage to the player logged instead): the loop is under test, not the fight */
const god = () => pg.evaluate(() => { if (window.__god) return; window.__god = 1; window.__dmg = [];
    efcOn('damage', (d, v, a, w) => { if (v === PL.ent) { window.__dmg.push([+(+d).toFixed(1), a && a.name, typeof w === 'string' ? w : w && (w.id || w.name), MATCH.state, MATCH.time.toFixed(1)].join(' ')); return 0; } }); });
async function lootAndExtract(lootIds) {
  await pg.waitForFunction(() => MATCH.state === 'playing' && EFC_RAID.state === 'live', null, { timeout: 300000, polling: 500 });
  return pg.evaluate((lootIds) => {
    for (let i = 0; i < 14 * 30; i++) matchTick(1 / 30, false); // 14 s at the insert (the convoy map's charges go off after 12 s)
    const added = lootIds.filter((id) => efcCall('inv:add', EFC.inv, { id }));
    PL.ent.health = 100;
    const xs = efcRaidExtracts(); MATCH.timeLeft = Math.max(MATCH.timeLeft, EFC.cfg.raidMinutes * 60 - Math.max(...xs.map((x) => x.openAt)) - 5);
    const x = efcRaidExtracts().filter((q) => q.open).sort((a, c) => a.d - c.d)[0];
    PL.ent.pos.x = x.x; PL.ent.pos.z = x.z;
    const trace = [];
    let t = 0; for (; t < 30 * 30 && EFC_RAID.state === 'live'; t++) {
      PL.ent.health = 100; PL.ent.pos.x = x.x; PL.ent.pos.z = x.z; matchTick(1 / 30, false);
      if (t % 30 === 0) { const q = efcRaidExtracts().find((e) => e.id === x.id); trace.push([t / 30, +PL.ent.pos.y.toFixed(1), PL.ent.alive, !!PL.ent.efcDowned, +PL.ent.health.toFixed(0), q && q.open, q && +q.d.toFixed(1), +EFC_RAID.hold.toFixed(1)].join(' ')); }
    }
    window.__trace = trace;
    for (let i = 0; i < 120 && !EFC_RAID.overSent; i++) matchTick(1 / 30, false);
    return { added, extract: x.name, state: EFC_RAID.state, secs: Math.round(t / 30), killer: EFC_RAID.killer, dmg: window.__dmg.slice(0, 6), trace: window.__trace.slice(0, 8), r: x.r, summary: EFC_RAID.summary && { result: EFC_RAID.summary.result, items: EFC_RAID.summary.items.map((i) => i.id), value: EFC_RAID.summary.value } };
  }, lootIds);
}

/* On the island: walk the band onto the first enemy party that opens the encounter panel, then press its attack button. `weather`: the
 * campaign's seed is moved until that meeting falls on a day of fog, or of rain (the island draws the weather from the seed itself) */
async function meetAndAttack(tag, weather) {
  const met = await pg.evaluate(async (weather) => {
    const M = window.PARP_MAP, ps = M.parties.parties.filter((p) => p.id && p.root.visible);
    const { encounterFor } = await import(new URL('island/shared/campaign/contacts.js', location.href).href), c = M.travel.campaign;
    for (const p of ps) {
      for (let i = 0; i < 200 && encounterFor(c, p.id)?.variant.weather !== weather; i++) c.seed++;
      Object.assign(M.travel.party, { x: p.root.position.x + 2, z: p.root.position.z, route: null }); M.travel.place && M.travel.place();
      // the panel opens on a later frame, and headless frames can take seconds: wait for it, up to 8 s per party
      let panel = null;
      for (let i = 0; i < 40; i++) { await new Promise((r) => setTimeout(r, 200)); panel = document.querySelector('.encounter'); if (panel && !panel.hidden) break; }
      if (panel && !panel.hidden) return { id: p.id, title: panel.querySelector('h2')?.textContent, buttons: [...panel.querySelectorAll('button')].map((x) => x.textContent.trim()) };
    }
    return { tried: ps.map((p) => p.id) };
  }, weather);
  ok(`${tag}: encounter panel opens on contact`, !!met.title, JSON.stringify(met));
  await shot(tag.replace(/ /g, '') + '-encounter');
  const attackBtn = met.buttons && met.buttons.find((t) => /^(attack|ambush|raid|assault|hit|storm|strike|liberate)/i.test(t));
  ok(`${tag}: an attack button`, !!attackBtn, attackBtn);
  await Promise.all([pg.waitForURL(/index\.html#loya-op/, { timeout: 30000 }), pg.locator('.encounter button', { hasText: attackBtn }).first().click()]);
}

try {
  // ---------- 1. a fresh campaign on the island ----------
  await pg.goto(`${U}/island.html#new`); await islandReady();
  const c0 = await save();
  ok('island: fresh campaign saved', !!(c0 && c0.band && c0.band.fighters), c0 ? Object.keys(c0.band.fighters).join(', ') : 'no save');
  await shot('island-new');

  // ---------- 2. the band meets an enemy party: the encounter panel, Attack ----------
  await meetAndAttack('island', 'fog');
  const c1 = await save();
  ok('island: deployment written and entered', !!(c1.deployment && c1.deployment.entered), c1.deployment && `${c1.deployment.id}, ${c1.deployment.level}, fighters ${c1.deployment.fighters.join(',')}`);
  const lead = c1.deployment.fighters[0], career0 = c1.band.fighters[lead].career || 0;

  // ---------- 3. the game page: operator screen for the lead rebel ----------
  await gameMenu();
  await pg.waitForFunction(() => UI.screen === 'loyaop', null, { timeout: 30000 }).catch(() => {});
  const op = await pg.evaluate(() => ({ screen: UI.screen, op: EFC.loya.op, key: localStorage.getItem('loya-op'), card: document.getElementById('efcLoCard')?.textContent }));
  ok('game: operator screen opens on the operation', op.screen === 'loyaop' && op.op && op.op.id === c1.deployment.id, `${op.screen}, op ${op.op && op.op.id} ${op.op && op.op.op} on ${op.op && op.op.map}, rebel ${op.op && op.op.rebel && op.op.rebel.id}`);
  ok('game: loya-op consumed', op.key === null);
  ok('game: lead rebel on the card', op.op && op.op.rebel && op.op.rebel.id === lead, op.card);
  const mapName = await pg.evaluate((id) => (MAPS.find((m) => m.id === id) || {}).name, op.op.map);
  ok('game: the card names the raid map', !!mapName && (op.card || '').includes('Map' + mapName), `${op.op.map} = ${mapName}`);
  await shot('operator');
  const stash0 = await stashIds();

  // ---------- 4. Ready up: the real raid on the operation's map ----------
  await god(); await pg.click('#efcLoActs [data-lo="ready"]');
  const ex = await lootAndExtract(['loot_wrench', 'med_kit']);
  const raidMap = await pg.evaluate(() => MAPL.id);
  ok('raid: started on the operation map', raidMap === (op.op && op.op.map) || (op.op.map === 'sable' && raidMap === 'sable'), `${raidMap} (op ${op.op.map})`);
  const wx = await pg.evaluate(() => efcCall('raid:weather'));
  ok('raid: the fog of the island meeting', c1.deployment.variant.weather === 'fog' && op.op.weather === 'fog' && /Fog/i.test(op.card || '') && wx === 'fog', `${c1.deployment.variant.weather}, op ${op.op.weather}, map ${wx}`);
  ok('raid: extracted with loot', ex.state === 'out' && ex.summary && ex.summary.result === 'extracted' && ex.summary.items.includes('loot_wrench'), JSON.stringify(ex));
  await pg.waitForFunction(() => !document.getElementById('efcSum').hidden && document.getElementById('efcSum').offsetParent !== null, null, { timeout: 20000 }).catch(() => {});
  const sum = await pg.evaluate(() => ({ again: $('efcSumAgain').textContent, stats: $('efcSumStats') && $('efcSumStats').textContent, res: efcCall('loya:raidState').result }));
  ok('result: summary (S30) shows stats and Back to the island', /Back to the island/.test(sum.again) && /XP earned/.test(sum.stats || ''), `${sum.again} | ${sum.stats}`);
  await shot('summary');

  // ---------- 5. level-up screen, Continue, back to the island ----------
  await pg.click('#efcSumAgain');
  const lv = await pg.evaluate(() => efcCall('loya:levelup'));
  ok('result: level-up screen opens', lv && lv.open, JSON.stringify(lv && lv.plan));
  await pg.waitForFunction(() => !efcCall('loya:levelup').busy, null, { timeout: 15000 }).catch(() => {});
  const lvBusy = await pg.evaluate(() => efcCall('loya:levelup').busy);
  if (lvBusy) await pg.click('#efcLvlGo'); // still filling (slow headless frames): the first click skips to the end, as for a player
  const lvText = await pg.evaluate(() => ({ name: $('efcLvlName')?.textContent, gain: $('efcLvlGain')?.textContent, next: $('efcLvlNext')?.textContent }));
  await shot('levelup');
  const stash1 = await stashIds();
  ok('stash: extracted loot banked in the Resistance stash', stash1.filter((i) => i === 'loot_wrench').length > stash0.filter((i) => i === 'loot_wrench').length, `wrench ${stash0.filter((i) => i === 'loot_wrench').length} -> ${stash1.filter((i) => i === 'loot_wrench').length}`);
  const xpRaid = sum.res && sum.res.xp;
  await Promise.all([pg.waitForURL(/island\.html#result/, { timeout: 30000 }), pg.click('#efcLvlGo')]);
  ok('result: Continue goes to island.html#result', true, `${lvText.name}: ${lvText.gain}, ${lvText.next}`);
  await islandReady();
  const c2 = await save();
  const toast = await pg.locator('body').innerText();
  ok('island: loya-result taken', (await pg.evaluate(() => localStorage.getItem('loya-result'))) === null);
  ok('island: lead rebel earned the raid XP', (c2.band.fighters[lead].career || 0) - career0 === xpRaid, `${lead} career ${career0} -> ${c2.band.fighters[lead].career} (raid xp ${xpRaid})`);
  ok('island: deployment settled', !c2.deployment && c2.settled.includes(c1.deployment.id), `deployment ${c2.deployment ? c2.deployment.id : 'none'}, settled ${c2.settled.slice(-3).join(',')}`);
  const logNew = c2.log.slice(c1.log.length).map((e) => e.kind + (e.outcome ? ':' + e.outcome : ''));
  ok('island: journal has the fight', logNew.length > 0, logNew.join(', '));
  ok('island: XP line on the map', new RegExp(`earned ${xpRaid} XP`).test(toast), (toast.match(/[^\n]*earned[^\n]*/) || ['no line'])[0]);
  await shot('island-back');

  // ---------- 6. a second operation, the rebel is killed: back to the island, the lead carried off, the result booked ----------
  await meetAndAttack('island 2', 'rain');
  const d1 = await save(), lead2 = d1.deployment.fighters[0], career2 = d1.band.fighters[lead2].career || 0;
  await gameMenu();
  await pg.waitForFunction(() => UI.screen === 'loyaop', null, { timeout: 30000 }).catch(() => {});
  ok('op 2: operator screen', await pg.evaluate(() => UI.screen === 'loyaop'), `${d1.deployment.id} ${d1.deployment.level}, lead ${lead2}`);
  await god(); await pg.click('#efcLoActs [data-lo="ready"]');
  await pg.waitForFunction(() => MATCH.state === 'playing' && EFC_RAID.state === 'live', null, { timeout: 300000, polling: 500 });
  const wx2 = await pg.evaluate(() => [efcCall('raid:weather'), EFC.loya.op && EFC.loya.op.weather, !!EFC_WX.mesh]);
  ok('op 2: the rain of the island meeting', d1.deployment.variant.weather === 'rain' && wx2[0] === 'rain' && wx2[2], `${d1.deployment.variant.weather}, map, op, rain mesh: ${wx2.join(', ')}`);
  const died = await pg.evaluate(() => {
    for (let i = 0; i < 14 * 30; i++) matchTick(1 / 30, false);
    PL.ent.health = 0; efcEmit('died', PL.ent, null);
    for (let i = 0; i < 30 * 30 && !EFC_RAID.overSent; i++) matchTick(1 / 30, false);
    return { state: EFC_RAID.state, over: EFC_RAID.overSent, again: $('efcSumAgain').textContent, hide: $('efcSumHide').textContent, res: efcCall('loya:raidState').result };
  });
  ok('op 2: killed, summary offers the way back', died.over && died.res && died.res.outcome === 'killed' && /island/i.test(died.hide), `${died.state}; "${died.again}" / "${died.hide}"; ${JSON.stringify(died.res)}`);
  await shot('op2-summary');
  await pg.locator('#efcSumHide:visible, #efcSumAgain:visible').first().click(); // one button when both would lead to the island
  await pg.waitForTimeout(1000);
  const onGame = () => pg.evaluate(() => typeof efcCall === 'function').catch(() => false);
  const lv2 = (await onGame()) ? await pg.evaluate(() => efcCall('loya:levelup')) : { open: false };
  for (let i = 0; i < 3 && !/island\.html/.test(pg.url()); i++) {
    if ((await onGame()) && (await pg.evaluate(() => efcCall('loya:levelup').open))) await pg.click('#efcLvlGo').catch(() => {});
    await pg.waitForTimeout(1500);
  }
  ok('op 2: back on the island', /island\.html#result/.test(pg.url()), `${pg.url().replace(U, '')}, level-up ${lv2.open}`);
  if (/island\.html/.test(pg.url())) {
    await islandReady();
    const d2 = await save(), t2 = await pg.locator('#toast').textContent(); // (read hidden too: it shows for 10 s, a slow machine gets here later)
    ok('op 2: deployment settled as lost', !d2.deployment && d2.settled.includes(d1.deployment.id) && d2.log.slice(d1.log.length).some((e) => e.outcome === 'lost'),
      d2.log.slice(d1.log.length).map((e) => e.kind + ':' + (e.outcome || '')).join(', '));
    ok('op 2: the lead is wounded, kill XP booked', d2.band.fighters[lead2].wounded && (d2.band.fighters[lead2].career || 0) - career2 === (died.res ? died.res.xp : -1),
      `${lead2} wounded ${JSON.stringify(d2.band.fighters[lead2].wounded)}, career ${career2} -> ${d2.band.fighters[lead2].career}`);
    await pg.waitForTimeout(2500);
    ok('op 2: the lost fight does not reopen its panel at once', await pg.evaluate(() => { const p = document.querySelector('.encounter'); return !p || p.hidden; }));
    ok('op 2: line on the map', /earned/.test(t2), (t2.match(/[^\n]*earned[^\n]*/) || ['no line'])[0]);
    await shot('island-after-death');
  }

  // ---------- 7. Quick raid from the title menu, twice, then the island ----------
  await pg.goto(`${U}/index.html`); await gameMenu();
  // a lost operation wounds everyone who went; when that was the whole band, heal one so the XP path below has a fit rebel
  const fit = await pg.evaluate(() => {
    const first = () => efcLoyaRoster().find((x) => x && !x.wounded);
    if (first()) return first();
    const K = 'loya-campaign-v1', c = JSON.parse(localStorage.getItem(K)), id = Object.keys(c.band.fighters).find((i) => i !== 'player');
    c.band.fighters[id].wounded = false; c.band.fighters[id].healIn = 0;
    localStorage.setItem(K, JSON.stringify(c));
    return first();
  });
  const career1 = ((await save()).band.fighters[fit.id] || {}).career || 0;
  const quick = [];
  for (let i = 0; i < 2; i++) {
    if (i) { await pg.goto(`${U}/index.html`); await gameMenu(); }
    await pg.click('#efcMmRaid'); await pg.waitForFunction(() => UI.screen === 'raid');
    await pg.click('#efcRaidGo'); await pg.waitForFunction(() => UI.screen === 'loyaop');
    const q = await pg.evaluate(() => EFC.loya.op);
    if (!i) await shot('quick-operator');
    await god(); await pg.click('#efcLoActs [data-lo="ready"]');
    const qx = await lootAndExtract(['loot_tobacco']);
    ok(`quick ${i + 1}: free loadout raid extracted`, q.quick && q.free && qx.state === 'out', `${q.rebel.id} on ${q.map}, ${JSON.stringify(qx.summary)}`);
    await pg.waitForTimeout(500);
    const res = await pg.evaluate(() => efcCall('loya:raidState').result);
    await pg.click('#efcSumAgain');
    await pg.waitForTimeout(300);
    const lq = await pg.evaluate(() => efcCall('loya:levelup'));
    if (lq && lq.open) { await pg.keyboard.press('Escape'); await pg.keyboard.press('Escape'); }
    await pg.waitForTimeout(500);
    const r = await pg.evaluate(() => ({ url: location.pathname, screen: UI.screen, r: JSON.parse(localStorage.getItem('loya-result') || 'null') }));
    quick.push({ xp: res && res.xp, r: r.r });
    ok(`quick ${i + 1}: stays on the game page, result adds up`, !/island/.test(r.url) && r.r && r.r.quick && r.r.raids === i + 1, `screen ${r.screen}, level-up ${lq && lq.open}, ${JSON.stringify(r.r)}`);
  }
  const qXp = quick.reduce((s, q) => s + (q.xp || 0), 0);
  ok('quick: XP summed', quick[1].r && quick[1].r.xp === qXp, `${quick[1].r && quick[1].r.xp} vs ${qXp}`);
  // a waiting operation result is never overwritten by a quick raid (unit-tested in test-loya-quick; here: the island takes the sum)
  await pg.goto(`${U}/island.html`); await islandReady();
  const c3 = await save(), t3 = await pg.locator('body').innerText();
  ok('island: quick XP to the first fit fighter', ((c3.band.fighters[fit.id] || {}).career || 0) - career1 === qXp, `${fit.id} ${career1} -> ${(c3.band.fighters[fit.id] || {}).career}`);
  const qj = c3.log.filter((e) => e.kind === 'quick-raid').at(-1);
  ok('island: quick-raid journal entry', qj && qj.raids === 2 && qj.items === 2, JSON.stringify(qj));
  ok('island: quick line on the map', /2 quick raids: 2 items/.test(t3), (t3.match(/[^\n]*quick raids[^\n]*/) || ['no line'])[0]);
  ok('island: no deployment from quick raids', !c3.deployment);
  await shot('island-quick');
  ok('no page errors', errs.length === 0, errs.slice(0, 8).join(' | '));
} catch (e) {
  ok('script', false, e.message.split('\n')[0]);
  await shot('crash').catch(() => {});
} finally { await b.close(); srv.close(); }
console.log('\n' + report.join('\n'));
if (fails.length) { console.error(`\n${fails.length} failed: ${fails.join('; ')}`); process.exit(1); }
console.log('\nloya full loop: ok');
