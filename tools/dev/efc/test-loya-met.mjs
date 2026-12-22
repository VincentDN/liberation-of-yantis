// LoYa W105: a system is named the first time the player meets it (99i-efc-loya-met.js): one line that says which Handbook entry has the rest, in a
// quiet moment, never twice on this browser, at most two a raid, and what is met in a fight waits for the quiet after it, in the next raid if need be. None in the
// first raid's lessons or a walk unarmed. The loading tips: each new system has one, the slice has none about the campaign, and half of them fit the raid being loaded.
// Headless and muted: python3 build.py; node tools/dev/efc/test-loya-met.mjs ; SHOT=dir writes a picture of a line (slow)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser, REPO } from './harness.mjs';

const browser = await launchEfcBrowser(['--mute-audio']), { page, errors } = await openGame({ browser, settings: { map: 'claudov' }, w: 1280, h: 720 });
const ev = (f, a) => page.evaluate(f, a);
try {
  await ev(() => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; efcOn('damage', (d, v) => (v === PL.ent ? 0 : undefined)); EFC_MET.log = []; localStorage.removeItem('loya-met');
    window.TA = {
      line: () => { const el = EFC_FR.el; return el && el.classList.contains('show') ? el.textContent.replace('\n', ' ') : ''; },
      // nobody of theirs acts unless `noisy`
      run(s, noisy = false) {
        const seen = [];
        for (let i = 0; i < s * 30 && MATCH.state === 'playing'; i++) {
          for (const e of entities) if (!e.off && e.alive && !allied(e, PL.ent)) { e.visible = false; e.target = null; e.tactic = 'roam'; e.warnT = 0; e.lastSeenT = -99; e.pos.y = -60; if (noisy) e.lastShotT = MATCH.time; }
          if (noisy) { const e = entities.find((x) => x.alive && !x.off && !allied(x, PL.ent)); if (e) e.pos.copy(PL.ent.pos); }
          matchTick(1 / 30, false); const t = TA.line(); if (t && seen.at(-1) !== t) seen.push(t);
        }
        return seen;
      },
      async start(more = {}) {
        efcSumHide(); if (MATCH.state !== 'menu') toMenu(); EFC_LOYA_RAID.result = null; EFC_DEV.on = true; Settings.efcArmour = 'off';
        const op = { id: 'x1', region: 'oros', op: 'checkpoint', map: 'claudov', time: 'day', seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies: [{ id: 'mila', name: 'Mila', level: 1, class: 'marksman' }], ...more };
        Settings.map = op.map; efcCall('loya:start', { op, rebel: op.rebel }); await mapEnsure(op.map); LOCK.fallback = true; startMatch({});
      },
      saved: () => JSON.parse(localStorage.getItem('loya-met') || 'null'),
    };
  });

  // every row has its Handbook entry, and they fit the line
  for (const [id, r] of Object.entries(await ev(() => EFC_MET_ROWS))) {
    assert.ok(await ev((t) => EFC_HANDBOOK.some((h) => h.title === t), r.title), `${id}: no Handbook entry "${r.title}"`);
    assert.ok(r.text.length <= 80, `${id}: ${r.text.length} letters`);
  }

  // at dusk with something optional to do: two lines, one after the other, the Handbook opens at the last
  const a = await ev(async () => { await TA.start({ time: 'dusk' }); const early = TA.run(15), lines = TA.run(150); return { early, lines, saved: TA.saved(), open: efcHbOpen, after: TA.line() }; });
  console.log(JSON.stringify(a));
  assert.deepEqual(a.early, [], 'the operation speaks first'); assert.equal(a.lines.length, 2); assert.match(a.lines[0], /low light.*Handbook: Night, fog and rain$/); assert.match(a.lines[1], /optional.*Handbook: Extras$/);
  assert.deepEqual(a.saved, { told: ['dusk', 'extras'], met: [] }); assert.equal(a.open, 'Extras'); assert.equal(a.after, '', 'it goes by itself');
  if (process.env.SHOT) {
    await ev(() => { EFC_MET_PAGE.clear(); localStorage.removeItem('loya-met'); efcMetTell('operator'); renderFrame?.(1 / 30); });
    await page.setViewportSize({ width: 1024, height: 640 }); await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(process.env.SHOT, 'met-line.png'), timeout: 240000 });
    await ev(() => { efcMetHide(); EFC_MET_PAGE.clear(); localStorage.setItem('loya-met', JSON.stringify({ told: ['dusk', 'extras'], met: [] })); });
  }

  // never twice, also on a page opened later
  const b = await ev(async () => { EFC_MET_PAGE.clear(); await TA.start({ time: 'dusk' }); return TA.run(150); });
  assert.deepEqual(b, []);

  // met in a fight: not a word until it is quiet, and a fight that starts takes the line away
  const c = await ev(async () => {
    await TA.start(); TA.run(1); efcEmit('raid:thunder', { secs: 3 }); const b = entities.find((e) => e.alive && !e.off && !allied(e, PL.ent)); efcEmit('operator:dead', b, { calling: false, left: 0 });
    const o = { fight: TA.run(60, true), saved: TA.saved() }; o.soon = TA.run(8); o.quiet = TA.run(5); o.shown = TA.line(); TA.run(1, true); o.cut = TA.line(); return o;
  });
  console.log(JSON.stringify(c));
  assert.deepEqual(c.fight, []); assert.deepEqual(c.saved.met.sort(), ['operator', 'thunder']); assert.deepEqual(c.soon, []); assert.match(c.quiet[0], /tall antenna.*Handbook: The radio operator$/); assert.ok(c.shown); assert.equal(c.cut, '');

  // the raid ends before it is quiet again: the other line comes in the next one
  const d = await ev(async () => { await TA.start(); return { lines: TA.run(60), saved: TA.saved() }; });
  assert.match(d.lines[0], /thunder/); assert.equal(d.lines.length, 1); assert.deepEqual(d.saved.met, []);

  // none in a walk unarmed, in the first raid's lessons, or in the slice for what only the campaign has
  const e = await ev(async () => {
    localStorage.removeItem('loya-met'); EFC_MET_PAGE.clear(); const o = {};
    await TA.start({ time: 'dusk', scout: true, allies: [] }); o.walk = EFC_MET.on;
    localStorage.setItem(EFC_LOYA_KEYS.campaign, JSON.stringify({ version: 1, world: {}, band: {}, record: {}, ledger: [] })); await TA.start({ time: 'dusk' }); o.first = [EFC_FR.on, EFC_MET.on]; localStorage.removeItem(EFC_LOYA_KEYS.campaign);
    await TA.start({ quick: true, time: 'dusk' }); o.quick = EFC_MET.wait.slice(); return o;
  });
  assert.deepEqual(e, { walk: false, first: [true, false], quick: ['dusk'] });

  // the tips
  const T = await ev(() => EFC_LOYA_TIPS), has = (re) => T.some((t) => re.test(t));
  for (const re of [/tall antenna/, /pale smock/, /thunder/, /leaves/, /dusk/, /supply cache/, /optional/, /Orion patrol/, /mines/]) assert.ok(has(re), `a tip for ${re}`);
  assert.ok(T.every((t) => t.length <= 120), T.filter((t) => t.length > 120)); assert.equal(new Set(T).size, T.length);
  const left = readFileSync(path.join(REPO, 'shell.html'), 'utf8').match(/data-campaign-tips="([\d,]+)"/)[1].split(',').map(Number);
  for (const [i, t] of T.entries()) assert.equal(left.includes(i), /convoy|won place by place|allies|friend is down|Clear the post|arm the next|the Occupier does not hold|supply cache|optional|Orion|tape means/i.test(t) && !/^Hold F to give your allies/.test(t) || i === 13 || (i === 11), `tip ${i} in the slice: "${t}"`);
  const fit = await ev(() => {
    const share = (op, t, w, re) => { EFC_LOYA_RAID.op = op; EFC_NIGHT.time = t; EFC_WX.kind = w; let n = 0; for (let i = 0; i < 400; i++) if (re.test(efcLoyaTip(true))) n++; return n / 400; };
    return { rain: share({}, 'day', 'rain', /thunder|less far/), patrol: share({ patrol: true }, 'day', 'clear', /Orion/), dusk: share({}, 'dusk', 'clear', /At dawn/), day: share({}, 'day', 'clear', /thunder/) };
  });
  console.log(JSON.stringify(fit)); assert.ok(fit.rain > 0.35 && fit.patrol > 0.25 && fit.dusk > 0.25 && fit.day < 0.12);
  assert.deepEqual(errors, []);
  console.log('first meetings ok');
} finally { await browser.close(); }
