// LoYa W107: the game's half of what a raid leaves behind (99i-efc-loya-felt.js): the result says whether the alarm was raised, a place silenced
// before has a dead radio set and no answer from headquarters, burnt armour is not on the street, and the operation card says both.
// Headless and muted: python3 build.py; node tools/dev/efc/test-loya-felt.mjs
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';

const browser = await launchEfcBrowser(['--mute-audio']), { page, errors } = await openGame({ browser, settings: { map: 'claudov' } });
try {
  const o = await page.evaluate(async () => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; efcOn('damage', (d, v) => (v === PL.ent ? 0 : undefined));
    const run = (s) => { for (let i = 0; i < s * 30 && MATCH.state === 'playing'; i++) { for (const e of entities) if (!e.off && e.alive && !allied(e, PL.ent)) { e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; } matchTick(1 / 30, false); } }, out = {};
    const start = async (more = {}) => {
      efcSumHide(); if (MATCH.state !== 'menu') toMenu(); EFC_LOYA_RAID.result = null; EFC_ESC.off = true; // the men taken off the map by run() are no news to headquarters
      const op = { id: 'x1', region: 'oros', op: 'checkpoint', map: 'claudov', night: false, seed: 42, response: 3, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies: [], ...more };
      EFC_LOYA_OP.op = op; EFC_LOYA_OP.rebel = op.rebel; Settings.map = op.map; await mapEnsure(op.map); efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({}); run(0.4); return op;
    };
    const end = () => { const r = efcLoyaResultOf({ result: 'extracted', kills: 1, items: [] }); return { alarm: r.alarm, radio: (r.extras || []).filter((x) => x.id === 'radio').map((x) => x.done) }; };
    const card = () => { const d = document.createElement('div'); d.innerHTML = efcLoyaOpCardHtml(); return [...d.querySelectorAll('dt')].map((t) => `${t.textContent}: ${t.nextElementSibling.textContent}`).filter((t) => /^(Armour|Their radio)/.test(t)); };
    await start(); out.plain = { ...end(), card: card(), armour: !!EFC_ARM.V, down: EFC_CUT.down, set: !!EFC_CUT.set };
    EFC_ESC.off = false; for (const b of entities) if (b.squad === 'w') b.efcStarted = true; run(1); out.loud = { ...end(), tier: EFC_ESC.tier };
    efcCutDown(PL.ent, false); out.cutLate = end();
    await start(); out.again = end(); efcCutDown(PL.ent, false); efcEscHeat(9, 'wipe', efcCall('warden:posts')[0]); out.cutFirst = end();
    await start({ radioSilent: true, armourBurnt: 'APC' }); efcEscHeat(9, 'wipe', efcCall('warden:posts')[0]);
    out.felt = { ...end(), card: card(), armour: !!EFC_ARM.V, down: EFC_CUT.down, dead: EFC_CUT.set.dead.visible && !EFC_CUT.set.live.visible, squads: EFC_ESC.squads, lines: [...EFC_OBJ.el.children].map((d) => d.textContent) };
    await start(); out.after = { down: EFC_CUT.down, was: EFC_CUT.was, live: EFC_CUT.set.live.visible, armour: !!EFC_ARM.V };
    for (const [k, m] of [['quick', { quick: true }], ['defend', { defend: 'Marezha', op: 'ambush' }], ['scout', { scout: true }], ['convoy', { op: 'column', map: 'convoy' }]]) { await start(m); out[k] = end().alarm ?? null; }
    return out;
  });
  console.log(JSON.stringify(o, null, 1));
  assert.equal(o.plain.alarm, false); assert.deepEqual(o.plain.radio, [false]); assert.ok(o.plain.armour && !o.plain.down && o.plain.set); assert.match(o.plain.card.join(), /^Armour: An armoured vehicle patrols/);
  assert.ok(o.loud.alarm && o.loud.tier > 0); assert.equal(o.cutLate.alarm, true, 'they had heard by then'); assert.deepEqual(o.cutLate.radio, [true]);
  assert.equal(o.again.alarm, false, 'each raid starts quiet'); assert.equal(o.cutFirst.alarm, false, 'the radio first: nobody hears');
  assert.deepEqual(o.felt.radio, [], 'no goal and no pay for a radio that is dead already'); assert.equal(o.felt.alarm, false); assert.equal(o.felt.squads, 0);
  assert.ok(o.felt.down && o.felt.dead && !o.felt.armour); assert.ok(!o.felt.lines.some((t) => /radio/.test(t)), o.felt.lines);
  assert.deepEqual(o.felt.card.sort(), ['Armour: None. They have not replaced the APC you burnt.', 'Their radio: Still silent since your last raid. Headquarters sends nobody.']);
  assert.deepEqual(o.after, { down: false, was: false, live: true, armour: true });
  for (const k of ['quick', 'defend', 'scout', 'convoy']) assert.equal(o[k], null, k);
  assert.deepEqual(errors, []); console.log('felt: ok');
} finally { await browser.close(); }
