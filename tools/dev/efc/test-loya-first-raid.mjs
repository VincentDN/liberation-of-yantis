// The first raid's card (00e) and prompts (97e, GREATEST.md W25): stay low, take his gun once his body is open, the way out, in a campaign that has not won yet;
// only the last ones while the band has no stolen gun; nothing in Quick raids and later. Headless, muted.
// node tools/dev/efc/test-loya-first-raid.mjs ; SHOT_DIR=dir writes PNGs.
import { openGame } from './harness.mjs';
import assert from 'node:assert/strict';
import path from 'node:path';
const shots = process.env.SHOT_DIR;
const { browser, page, errors } = await openGame({ settings: { map: 'roadblock', mode: 'raid', difficulty: 1 }, ...(shots ? { w: 1280, h: 720 } : {}) });
const shot = async (n) => { if (shots) { await page.waitForTimeout(3000); await page.screenshot({ path: path.join(shots, n + '.png') }); } };
try {
  const need = await page.evaluate(() => {
    const c = (won, ledger = []) => efcFirstRaidNeed({ record: { roadblock: { won } }, ledger });
    return [c(0), c(1), c(1, [{ gear: 'ak74m', from: 'Oros roadblock' }]), c(1, [{ gear: 'ak74', from: 'Khorava barter' }]), c(3), efcFirstRaidNeed(null)];
  });
  assert.deepEqual(need, ['raid', 'gun', '', 'gun', '', '']);
  // the roadblock's vest: only there, only without one in the stash, only until the first promotion
  const vest = await page.evaluate(() => {
    const c = (o, cls = 'insurgent') => efcFirstRaidVest({ deployment: { source: 'oros-roadblock' }, stash: {}, band: { fighters: { player: { class: 'insurgent' }, mila: { class: 'marksman' }, sara: { class: cls } } }, ...o });
    return [c(), c({ deployment: { source: 'korfos-checkpoint' } }), c({ stash: { vest: 1 } }), c({}, 'guerrilla'), efcFirstRaidVest(null)];
  });
  assert.deepEqual(vest, [true, false, false, false, false]);
  await page.evaluate(() => {
    localStorage.setItem('loya-campaign-v1', JSON.stringify({ record: { roadblock: { played: 0, won: 0 } }, ledger: [], stash: {}, deployment: { id: 'op-1', source: 'oros-roadblock' }, band: { fighters: { player: { class: 'insurgent' } } } }));
    window.op = (o) => ({ id: 'op-1', region: 'korfos', op: 'checkpoint', level: 'roadblock', map: 'roadblock', night: false, seed: 7, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, ...o });
    window.go = (o) => { EFC.loya.test = true; EFC_LOYA_RAID.test = true; efcCall('loya:start', { op: op(o) }); LOCK.fallback = true; startMatch({}); };
    window.step = (n) => { for (let i = 0; i < n * 30; i++) { PL.ent.health = 100; matchTick(1 / 30, false); } };
    window.said = () => { const e = document.getElementById('efcFirstRaid'); return e && e.classList.contains('show') ? e.textContent : ''; };
    efcOn('damage', (d, v) => (v === PL.ent ? 0 : undefined));
  });
  // the card: the raid waits behind it, keys do nothing but begin, the keys on it are the player's own; a later raid has none
  const card = await page.evaluate(async () => {
    const o = {}, key = (code) => document.body.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true, cancelable: true })), wait = (ms) => new Promise((r) => setTimeout(r, ms));
    Settings.binds = { leanL: 'KeyJ' }; bindRebuild(); go(); step(1); const el = document.getElementById('efcFirstCard'); o.text = el.innerText.replace(/\s+/g, ' '); o.held = efcPauseHold(); const low = PL.crouchToggle;
    EFC_FC.at = performance.now(); key('Space'); o.early = efcFirstCardOn(); await wait(700); key('KeyC'); key('Escape'); o.still = efcFirstCardOn(); o.crouch = PL.crouchToggle !== low;
    key('Space'); o.open = efcFirstCardOn(); o.gone = !document.getElementById('efcFirstCard'); Settings.binds = {}; bindRebuild(); return o;
  });
  assert.match(card.text, /You are the Resistance\..*Use 1 \(listen\).*Free Yantis!.*J E.*Settings, Controls/i); assert.ok(card.held && card.early && card.still && !card.crouch && !card.open && card.gone, JSON.stringify(card));
  const a = await page.evaluate(() => { const o = {}; go(); step(3); o.brief = said(); step(4); o.low = said(); return o; });
  assert.equal(a.brief, ''); assert.match(a.low, /Stay low/); await shot('raid-1-low');
  // somebody of the target post carries the Railed AKMS a promotion asks for, until the first promotion or until the band has one (1 Jan 2027)
  const lead = await page.evaluate(() => {
    const c = efcLoyaRead(EFC_LOYA_KEYS.campaign), key = efcArmDef('railed').key;
    return { n: EFC_OBJ.foes.filter((b) => b.weapon.key === key && armsW(b).def.key === key).length, has: efcFirstRaidLeader({ ...c, stash: { ak74m: 1 } }), up: efcFirstRaidLeader({ ...c, band: { fighters: { player: { class: 'guerrilla' } } } }) };
  });
  assert.ok(lead.n >= 1, 'the leader carries a Railed AKMS ' + JSON.stringify(lead)); assert.equal(lead.has, null); assert.equal(lead.up, null);
  const b = await page.evaluate(() => {
    const o = {}; PL.ent.crouch = true; EFC_FR.t = 13; step(0.2); o.after = said();
    const foe = entities.find((e) => !e.isPlayer && e.alive && !e.off && e.team !== PL.ent.team); killEnt(foe, PL.ent, WEAPONS.ak47, false, new V3(0, 0, 1)); step(0.5); o.search = said();
    const body = efcCall('world:list').find((c) => c.kind === 'body'); o.body = !!body && body.items.map((i) => i.id);
    PL.ent.pos.set(body.x + 0.6, body.y ?? foe.pos.y, body.z); // a panel closes by itself away from its body
    efcUirOpen('loot', body.id); step(0.1); o.panel = said(); window.body = body; efcUirClose(true); step(0.1); o.gun = said();
    const vests = () => efcCall('loot:roll', 'warden', () => 0.99).filter((i) => i.id === 'armor_t1').length; o.next = vests(); EFC_FR.vest = true; efcCall('loot:roll', 'crate'); o.owed = EFC_FR.vest; EFC_FR.vest = false; return o;
  });
  assert.equal(b.body.filter((i) => i === 'armor_t1').length, 1, 'the first to fall wears a vest'); assert.ok(b.body.some((i) => i.startsWith('w_'))); assert.equal(b.next, 0, 'only the first'); assert.equal(b.owed, true, 'a crate does not use it up');
  assert.equal(b.after, ''); assert.equal(b.search, '', 'nothing tells you to search a body (Vincent, 1 Jan 2027)'); assert.equal(b.panel, '', 'quiet over an open panel'); assert.match(b.gun, /Take his gun/); await shot('raid-2-gun');
  const c = await page.evaluate(() => {
    const i = body.items.findIndex((x) => efcItemDef(x.id).kind === 'weapon'); efcCall('world:take', body.id, i); const o = { i }; let done = false;
    efcProvide('loya:objective', () => ({ done })); step(0.3); o.early = said(); done = true; step(0.3); o.out = said(); return o;
  });
  assert.ok(c.i >= 0, 'his gun is on him'); assert.equal(c.early, '', 'nobody is sent home before the objective is done'); assert.match(c.out, /when you get out: .+, \d+ m (ahead|behind you|to your (left|right))/); await shot('raid-3-out');
  // out: the line goes; later raids and quick raids say nothing
  const d = await page.evaluate(async () => {
    const o = {}; const leave = async () => { efcRaidExtract(efcCall('map:data').extracts[0]); step(3); o.over = said(); efcSumLeave('hideout'); await new Promise((r) => setTimeout(r, 60)); };
    await leave(); go({ quick: true }); step(8); o.quick = said(); await leave();
    localStorage.setItem('loya-campaign-v1', JSON.stringify({ record: { roadblock: { played: 1, won: 1 } }, ledger: [{ gear: 'ak74m', n: 1, from: 'Oros roadblock' }], band: { fighters: { player: {} } } }));
    go({ id: 'op-2' }); o.card = efcFirstCardOn(); step(8); o.later = said(); o.on = EFC_FR.on; return o;
  });
  assert.deepEqual(d, { over: '', quick: '', later: '', on: false, card: false });
  assert.deepEqual(errors, []);
  console.log('first raid prompts: ok', JSON.stringify({ a, b, c }));
} finally { await browser.close(); }
