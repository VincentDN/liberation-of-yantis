// LoYa W86: a raid names its optional objectives (99h-efc-loya-extras.js), pays experience for the ones done, and tells the island which.
// The radio, the armour and everyone home, each done and missed; none in a Quick raid, a defence, a walk unarmed or the first raid; only
// 'home' on the convoy map; the summary and the level-up screen count them; the main goal does not depend on them.
// Headless and muted: python3 build.py; node tools/dev/efc/test-loya-extras.mjs ; SHOT=dir writes the HUD at five window sizes (slow)
import assert from 'node:assert/strict';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';

const browser = await launchEfcBrowser(['--mute-audio']), { page, errors } = await openGame({ browser, settings: { map: 'claudov' } });
const ev = (f, a) => page.evaluate(f, a);
try {
  await ev(() => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; efcOn('damage', (d, v) => (v === PL.ent ? 0 : undefined)); window.TA = {};
    TA.run = (s) => { for (let i = 0; i < s * 30 && MATCH.state === 'playing'; i++) { for (const e of entities) if (!e.off && e.alive && !allied(e, PL.ent)) { e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; } matchTick(1 / 30, false); } };
    TA.start = async (more = {}, armour = 'off', n = 2) => {
      efcSumHide(); if (MATCH.state !== 'menu') toMenu(); EFC_LOYA_RAID.result = null; EFC_DEV.on = true; Settings.efcArmour = armour; EFC_ARM.kind = 'apc'; // (a coin toss otherwise)
      const op = { id: 'x1', region: 'oros', op: 'checkpoint', map: 'claudov', night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies: ['Mila', 'Petar'].slice(0, n).map((name) => ({ id: name.toLowerCase(), name, class: 'insurgent', level: 2 })), ...more };
      Settings.map = op.map; await mapEnsure(op.map); efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({}); TA.run(0.4); return TA.lines();
    };
    TA.lines = () => { const el = efcConvoyMap() ? EFC_AMB.el : EFC_OBJ.el; return [...(el ? el.children : [])].map((d) => (d.className === 'ok' ? '+ ' : '') + d.textContent); };
    TA.kill = (b) => { killEnt(b, PL.ent, WEAPONS.ak47, false, new V3(0, 0, 1)); TA.run(0.2); };
    TA.end = (result) => { const r = efcLoyaResultOf({ result, kills: 1, items: [] }); return { x: (r.extras || []).map((x) => `${x.id} ${x.done ? '+' : '-'} ${x.xp}`), xp: r.xp, won: r.objective && r.objective.done }; };
  });
  const opt = (L) => L.filter((t) => /optional/.test(t));

  const a = await ev(async () => {
    const o = {}; o.start = await TA.start({}, 'stand'); o.none = TA.end('extracted'); o.dead0 = TA.end('dead');
    efcCutDown(PL.ent, false); TA.run(0.1); o.radio = TA.lines(); o.r1 = TA.end('extracted'); o.dead = TA.end('dead');
    EFC_ARM.told = true; efcObjDraw(); o.told = TA.lines();
    efcVehHit(EFC_ARM.V, 9999, EFC_ALLY.on[0], 'side'); TA.run(0.1); o.armour = TA.lines(); o.r2 = TA.end('extracted'); // an ally's hit counts
    TA.kill(EFC_ALLY.on[0]); o.down = TA.lines(); o.left = TA.end('extracted'); efcAcRise(EFC_ALLY.on[0], 50); TA.run(0.1); o.saved = TA.end('extracted');
    TA.kill(EFC_ALLY.on[0]); o.gone = TA.lines(); o.twice = TA.end('extracted');
    EFC_LVL.force = true; efcEmit('raid:over', { result: 'extracted', kills: 1, items: [] }); o.sum = $('efcSumStats').textContent; o.rows = EFC_LVL.plan && EFC_LVL.plan.rows.map((w) => `${w.label} ${w.n} ${w.xp}`); o.gain = EFC_LVL.plan && EFC_LVL.plan.gain; EFC_LVL.force = false; return o;
  });
  console.log(JSON.stringify(a, null, 1));
  assert.deepEqual(opt(a.start), ['Silence their radio (optional)', 'Knock out the APC (optional)', 'Bring everyone home (optional)']);
  assert.deepEqual(a.none.x, ['radio - 0', 'armour - 0', 'home + 40']); assert.deepEqual(a.dead0.x, ['radio - 0', 'armour - 0'], 'nobody is brought home from a lost raid');
  assert.ok(a.radio.includes('+ Silence their radio (optional)')); assert.equal(a.r1.xp, a.none.xp + 40); assert.equal(a.dead.xp, a.dead0.xp + 40, 'done is paid, also when you fall');
  assert.ok(!a.told.some((t) => /Knock out/.test(t)) && a.told.some((t) => /^APC on /.test(t)), 'one line for it, not two');
  assert.ok(a.armour.includes('+ APC destroyed') && !a.armour.some((t) => /Knock out/.test(t))); assert.deepEqual(a.r2.x, ['radio + 40', 'armour + 40', 'home + 40']);
  assert.ok(opt(a.down).includes('Bring everyone home (optional)'), 'still possible'); assert.equal(a.left.x[2], 'home - 0'); assert.equal(a.saved.x[2], 'home + 40');
  assert.ok(!a.gone.some((t) => /everyone home/.test(t))); assert.equal(a.twice.x[2], 'home - 0'); assert.equal(a.r2.won, false, 'the main goal is its own');
  assert.match(a.sum, /Extras2 of 3/); assert.ok(a.rows.includes('Extras 2 80'), a.rows); assert.equal(a.rows.reduce((n, t) => n + +t.split(' ').at(-1), 0), a.gain);

  const b = await ev(async () => {
    const o = {}, K = 'loya-campaign-v1', camp = (won) => localStorage.setItem(K, JSON.stringify({ record: { roadblock: { won } }, band: { fighters: { player: { class: 'insurgent' } } }, ledger: [] }));
    for (const [k, more, n] of [['quick', { quick: true }], ['defend', { defend: 'Marezha', op: 'ambush' }], ['scout', { scout: true }], ['alone', {}, 0]]) o[k] = [await TA.start(more, 'off', n), TA.end('extracted').x];
    camp(0); o.first = [await TA.start(), TA.end('extracted').x]; camp(5); o.later = [await TA.start(), TA.end('extracted').x]; localStorage.removeItem(K);
    o.convoy = [await TA.start({ op: 'column', map: 'convoy' }), TA.end('extracted').x]; return o;
  });
  console.log(JSON.stringify(b, null, 1));
  for (const k of ['quick', 'defend', 'scout', 'first']) assert.deepEqual([opt(b[k][0]), b[k][1]], [[], []], k);
  assert.deepEqual(b.alone[1], ['radio - 0'], 'nobody to bring home'); assert.equal(b.later[1].length, 2);
  assert.deepEqual(opt(b.convoy[0]), ['Bring everyone home (optional)']); assert.deepEqual(b.convoy[1], ['home + 40']); assert.ok(b.convoy[0].length > 2);

  if (process.env.SHOT) {
    await ev(() => TA.start({}, 'stand'));
    for (const [w, h] of [[1024, 640], [1280, 720], [1920, 1080], [2560, 1440], [3440, 1440]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(1500); await page.screenshot({ path: path.join(process.env.SHOT, `extras-${w}x${h}.png`), timeout: 120000 }); }
  }
  assert.deepEqual(errors, []); console.log('extras: ok');
} finally { await browser.close(); }
