// S53 Escalation (96-efc-loya-escalation.js): a wiped guard post raises the wanted level; tier 1 telegraphs a reinforcement squad on the
// enemy net, which walks in later from a post far from the player, out of the spare bots; tier 2 fires a mortar mission (ranging round
// plus barrage) on the last sighting; tier 3 squads come as elites hunting the sighting; tier 4 launches a kamikaze drone. Squad size
// follows the AI preset (Easy smaller than Skynet).
// Run: node tools/dev/efc/test-loya-escalation.mjs
import assert from 'node:assert/strict';
import { openGame, startSolo, simRun } from './harness.mjs';

const { browser, page, errors } = await openGame({ settings: { map: 'claudov' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  await simRun(page, 0.5);
  const r = await page.evaluate(() => {
    const me = PL.ent, radio = [], step = (s) => { for (let i = 0; i < s * 30; i++) { me.health = 1e6; matchTick(1 / 30, false); } };
    const lineInks = [], ends = [], end0 = window.fpvEnd;
    window.fpvEnd = (d, boom, ...a) => { if (d.efcEsc && !d.dead) ends.push({ boom, t: +d.t.toFixed(1), dist: +d.pos.distanceTo(me.pos).toFixed(1), tgt: d.tgt === me }); return end0(d, boom, ...a); };
    efcOn('radio:intercept', (d) => { radio.push(d.text); const l = EFC_RADIO_UI.lines[EFC_RADIO_UI.lines.length - 1]; if (l && d.efcEsc) lineInks.push([l.el.className, getComputedStyle(l.el).color]); });
    const ann = [], huds = [], ann0 = window.sfxAnnounce, hud0 = window.hudMsg; // spies: the engine's arena announcer and HUD banner
    window.sfxAnnounce = (l, ...a) => { ann.push(l); return ann0(l, ...a); }; window.hudMsg = (m, ...a) => { huds.push(String(m)); return hud0(m, ...a); };
    EFC_DEV.aggro = true; EFC_ESC.log = []; EFC_RTO.off = true; // (HQ by itself; his call: test-loya-radio-operator)
    Settings.efcAiPreset = '1'; efcAiPresetPick(); // Casual
    const D = efcEscD(), pool0 = efcEscPool().length;
    const posts = efcCall('warden:posts'), p = posts.find((q) => q.members.length && q.members.every((b) => b.alive));
    for (const b of p.members) applyDamage(b, 500, me, 'test', true, new V3(0, 0, -1));
    step(1);
    const t1 = { tier: EFC_ESC.tier, radio: radio.slice(), arrivedEarly: EFC_ESC.log.some((l) => l.k === 'arrive') };
    step(D.lead + 2);
    const arrive = EFC_ESC.log.find((l) => l.k === 'arrive');
    const reinf = entities.filter((b) => b.efcEsc && b.alive);
    const minDist = Math.min(...EFC_ESC.log.filter((l) => l.k === 'arrive').map(() => Math.min(...reinf.map((b) => hyp(b.pos.x - me.pos.x, b.pos.z - me.pos.z)))));
    // tier 2: a Warden saw the player just now
    const w = reinf[0]; w.chaseE = me; w.lastSeenT = MATCH.time; w.lastKnown.copy(me.pos);
    radio.length = 0; efcEscHeat(D.tiers[1] - EFC_ESC.heat, 'test', null);
    const mortar = { tier: EFC_ESC.tier, radio: radio.slice() };
    for (let i = 0; i < 30 * 25; i++) { me.health = 1e6; w.lastSeenT = MATCH.time; matchTick(1 / 30, false); }
    const shells = EFC_ESC.log.filter((l) => l.k === 'shell').length;
    // tier 3 (room in the pool and the cap for one more squad), then tier 4
    EFC_ESC.squads = 0;
    efcEscHeat(D.tiers[2] - EFC_ESC.heat, 'test', p);
    efcEscHeat(D.tiers[3] - EFC_ESC.heat, 'test', p);
    const elite = EFC_ESC.log.filter((l) => l.k === 'say').map((l) => l.kind);
    for (let i = 0; i < 30 * (D.lead + 8); i++) { me.health = 1e6; w.lastSeenT = MATCH.time; matchTick(1 / 30, false); }
    const arrivals = EFC_ESC.log.filter((l) => l.k === 'arrive');
    const out = { pool0, D, t1, arrive, reinfN: reinf.length, minDist, mortar, shells, elite, arrivals, drone: EFC_ESC.log.filter((l) => l.k === 'drone'), level: efcCall('esc:level'), ann, huds, drones: DRONES.length,
      wanted: $('efcRadio') && $('efcRadio').dataset.efcWanted, tickInk: $('efcRadio') && getComputedStyle($('efcRadio').querySelector('.efcr-run')).color,
      lineInks, ends,
      inMap: EFC_ESC.log.filter((l) => l.k === 'drone').every((l) => l.from[0] > MAP.x0 && l.from[0] < MAP.x1 && l.from[2] > MAP.z0 && l.from[2] < MAP.z1) };
    // squad size by preset
    out.sizes = [0, 3].map((i) => { Settings.efcAiPreset = String(i); efcAiPresetPick(); return efcEscD().squad; });
    Settings.efcAiPreset = '1'; efcAiPresetPick();
    return out;
  });
  console.log(JSON.stringify(r));
  assert.ok(r.pool0 >= 2, 'spare bots for reinforcements ' + r.pool0);
  assert.equal(r.t1.tier, 1, 'a wiped post is tier 1');
  assert.ok(r.t1.radio.some((t) => /squad/i.test(t)), 'tier 1 is called on the enemy net first ' + JSON.stringify(r.t1.radio));
  assert.equal(r.t1.arrivedEarly, false, 'the squad arrives after the lead, not with the call');
  assert.ok(r.arrive && r.arrive.n === r.D.squad, 'a squad of the preset size arrives ' + JSON.stringify(r.arrive));
  assert.ok(r.minDist >= 40, 'reinforcements appear far from the player ' + r.minDist);
  assert.equal(r.mortar.tier, 2);
  assert.ok(r.mortar.radio.some((t) => /fire mission|mortar/i.test(t)), 'the fire mission is announced');
  assert.equal(r.shells, r.D.rounds + 1, 'ranging round plus barrage');
  assert.ok(r.elite.includes('elite'), 'tier 3 announces elites ' + JSON.stringify(r.elite));
  assert.ok(r.arrivals.some((a) => a.elite), 'an elite squad arrives ' + JSON.stringify(r.arrivals));
  assert.equal(r.drone.length, r.D.drones, 'tier 4 launches the drones of the preset ' + JSON.stringify(r.drone));
  // cover near the player can stop one of them a few metres short: each ends close by, and at least one gets through
  assert.ok(r.ends.length && r.ends.every((e) => e.boom && e.dist < 15) && r.ends.some((e) => e.dist < 8), 'the drones fly in from the edge and reach the player ' + JSON.stringify(r.ends));
  assert.ok(r.inMap, 'drones start inside the map bounds (outside, the engine blows them up)');
  assert.equal(r.wanted, '4', 'the radio scroller carries the wanted level');
  assert.equal(r.tickInk, 'rgb(255, 59, 107)', 'tier 4 ticker colour');
  assert.ok(r.lineInks.some(([c, ink]) => /efc-esc-t1/.test(c) && ink === 'rgb(242, 208, 75)') && r.lineInks.some(([c, ink]) => /efc-esc-t4/.test(c) && ink === 'rgb(255, 59, 107)'), 'escalation lines keep their tier colour ' + JSON.stringify(r.lineInks));
  assert.ok(!r.ann.some((l) => /fpv/.test(l)) && !r.huds.some((m) => /drone/i.test(m)), 'no English arena announcer or HUD banner for the drone ' + JSON.stringify([r.ann, r.huds]));
  assert.ok(r.sizes[0] < r.sizes[1], 'Easy sends smaller squads than Skynet');
  // no hidden way in: the announced squad stays on its way, tries every 5 s and comes as soon as there is one; after 12 tries it gives up
  const wait = await page.evaluate(() => {
    const E = EFC_ESC, entry0 = efcEscEntry, step = (s) => { for (let i = 0; i < s * 30; i++) { PL.ent.health = 1e6; matchTick(1 / 30, false); } };
    const send = () => { const j = { k: 'squad', at: MATCH.time, to: -1, elite: false, tries: 0 }; E.jobs.length = 0; E.log = []; E.jobs.push(j); return j; }, arrived = () => E.log.filter((l) => l.k === 'arrive').length;
    let shut = true; efcEscEntry = () => (shut ? null : entry0()); // eslint-disable-line no-global-assign
    const a = send(); step(12);
    const mid = { tries: a.tries, queued: E.jobs.filter((j) => j === a).length, arrived: arrived() };
    shut = false; step(6);
    const open = { queued: E.jobs.includes(a), arrived: arrived() };
    shut = true; const b = send(); step(62);
    const gave = { tries: b.tries, queued: E.jobs.includes(b), log: E.log.filter((l) => l.k === 'noentry').length, arrived: arrived() };
    efcEscEntry = entry0; E.jobs.length = 0; return { mid, open, gave }; // eslint-disable-line no-global-assign
  });
  assert.deepEqual(wait, { mid: { tries: 3, queued: 1, arrived: 0 }, open: { queued: false, arrived: 1 }, gave: { tries: 12, queued: false, log: 1, arrived: 0 } }, 'a squad with no way in keeps trying ' + JSON.stringify(wait));
  // the raid is over and its summary is up: the posts that fell are not counted again, HQ sends nobody (W32)
  const after = await page.evaluate(() => {
    for (const b of entities) if (b.squad === 'w') { b.efcStarted = true; b.alive = false; }
    EFC_RAID.overSent = true; efcEmit('raid:over'); for (let i = 0; i < 90; i++) matchTick(1 / 30, false);
    const over = { heat: EFC_ESC.heat, squads: EFC_ESC.squads, jobs: EFC_ESC.jobs.length };
    EFC_RAID.overSent = false; for (let i = 0; i < 90; i++) matchTick(1 / 30, false); return { over, live: EFC_ESC.heat };
  });
  assert.deepEqual(after.over, { heat: 0, squads: 0, jobs: 0 }, 'HQ keeps calling over the summary ' + JSON.stringify(after));
  assert.ok(after.live > 0, 'and the same dead posts do count in a live raid ' + JSON.stringify(after));
  assert.deepEqual(errors, []);
  console.log('test-loya-escalation ok');
} finally { await browser.close(); }
