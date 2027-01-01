// LoYa W14: a fighter can die for good (98h-efc-loya-loss.js). An ally who goes down is saved by hand and comes home wounded; the second time
// is final and their gun can be taken; left at the exit they die; an ally on their feet carries everybody home when you fall; with nobody
// standing the raid takes the one who went down first (or, the hard version, everybody and the one you played, never the Lead rebel); a place that held looks after its own; Quick raids lose nobody. The summary
// says it, the exit warns, the song loses a voice only then, a recovery raid works it out again, and the hideout's beam has the names.
// Headless and muted: node tools/dev/efc/test-loya-loss.mjs [save end hud over beam: only these]; SHOT=dir writes PNGs of the HUD, the summary and the beam
import assert from 'node:assert/strict';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';

const only = process.argv.slice(2), want = (n) => !only.length || only.includes(n), shot = process.env.SHOT, browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, settings: { map: 'claudov' } });
const ev = (f, a) => page.evaluate(f, a);
try {
  await ev(() => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; window.TA = {}; EFC.cfg.wDodge = false;
    TA.clear = () => { for (const e of entities) if (!e.off && e.alive && !allied(e, PL.ent)) { e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; } };
    TA.run = (s, f) => { let i = 0; for (; i < s * 30 && MATCH.state === 'playing'; i++) { TA.clear(); if (f && f(i / 30)) break; matchTick(1 / 30, false); } return i / 30; };
    TA.start = (n, more = {}, rebel = 'niko') => {
      Math.random = efcRng(5); efcSumHide(); EFC_LOYA_RAID.result = null; EFC_ALLY.log = [];
      const op = { id: 'l1', region: 'oros', op: 'checkpoint', map: 'claudov', night: false, seed: 42, rebel: { id: rebel, name: rebel === 'player' ? 'Lead rebel' : 'Niko', perks: {} },
        allies: ['Mila', 'Petar', 'Sara'].slice(0, n).map((name) => ({ id: name.toLowerCase(), name, class: 'insurgent', level: 2 })), ...more };
      efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({}); TA.run(0.4);
      return EFC_ALLY.on;
    };
    TA.kill = (b) => { b.vel.set(0, 0, 0); killEnt(b, PL.ent, WEAPONS.ak47, false, new V3(0, 0, 1)); TA.run(0.2); };
    TA.beside = (b) => { PL.ent.pos.set(b.pos.x + 0.8, b.pos.y, b.pos.z); PL.ent.vel.set(0, 0, 0); TA.run(0.1); };
    TA.hold = (s) => { const ok = efcCall('downed:reviveHold', true); TA.text = ''; TA.run(s, (t) => { if (t > 0.5) TA.text = $('efcRevive').textContent; }); return ok; };
    TA.end = (result) => efcLoyaResultOf({ result, kills: 0, items: [] });
    TA.who = (r) => (r.fallen || []).map((f) => `${f.id} ${f.how}${f.gun ? ' gun' : ''}`);
  });

  // saved by hand, then lost for good, and their gun
  if (want('save')) {
  const save = await ev(() => {
    const [a] = TA.start(2), out = {}; TA.kill(a); out.down = !a.alive; out.left = TA.who(TA.end('extracted'));
    PL.ent.pos.set(a.pos.x + 6, a.pos.y, a.pos.z); /* no tick here: the start's container would push him back beside her */ out.far = !!efcReviveTarget();
    TA.beside(a); out.ask = $('efcRevive').textContent; out.hold = TA.hold(3); out.early = a.alive; out.doing = TA.text; TA.run(3, () => a.alive); out.up = a.alive; out.health = Math.round(a.health);
    const r = TA.end('extracted'); out.saved = TA.who(r); out.wounded = r.allies.mila.down; out.other = r.allies.petar.down;
    TA.kill(a); out.surgeon = efcAcFallen(a); out.gone = TA.who(TA.end('dead')); TA.beside(a); out.askGun = $('efcRevive').textContent;
    TA.hold(2.2); out.still = !a.alive; out.gun = TA.who(TA.end('extracted')); out.gunLost = TA.who(TA.end('dead')); out.no = !!efcReviveTarget(); return out;
  });
  console.log('save', JSON.stringify(save));
  assert.ok(save.down && !save.far && save.hold && !save.early && save.up && save.health >= 20 && save.health <= 30);
  assert.match(save.ask, /Hold to revive Mila/); assert.match(save.doing, /Reviving Mila/); assert.deepEqual(save.left, ['mila left']);
  assert.deepEqual(save.saved, []); assert.equal(save.wounded, true, 'saved: home wounded'); assert.equal(save.other, false);
  assert.equal(save.surgeon, false, 'nobody helps the dead'); assert.deepEqual(save.gone, ['mila twice']); assert.match(save.askGun, /Hold to take Mila's gun/);
  assert.ok(save.still); assert.deepEqual(save.gun, ['mila twice gun']); assert.deepEqual(save.gunLost, ['mila twice'], 'the gun has to come out'); assert.equal(save.no, false);
  }

  // who carries whom home
  if (want('end')) {
  const end = await ev(() => {
    const out = {}; let L = TA.start(2); TA.kill(L[1]); out.standing = TA.who(TA.end('dead')); const title = () => [efcCall('sum:title', { result: 'dead' }), efcExhRememberLines().join(' ')]; out.titles = [title()]; out.standingLate = TA.who(TA.end('mia'));
    TA.kill(L[0]); EFC_LOSS.wipe = 99; out.hard = TA.who(TA.end('dead')); EFC_LOSS.wipe = 1; const w = TA.end('dead'); out.none = TA.who(w); out.titles.push(title()); out.hurt = w.allies.mila.down; out.line = efcLossLine(w.fallen); out.noneLate = TA.who(TA.end('mia')); out.both = TA.who(TA.end('extracted'));
    out.alone = (L = TA.start(0, { allies: [] }), TA.who(TA.end('dead'))); out.titles.push(title());
    L = TA.start(1, {}, 'player'); TA.kill(L[0]); out.player = TA.who(TA.end('dead'));
    L = TA.start(1, { quick: true }); TA.kill(L[0]); TA.kill(L[0]); const q = TA.end('dead'); out.quick = TA.who(q); out.quickAsk = !!(TA.beside(L[0]), efcReviveTarget());
    L = TA.start(1, { volunteers: [{ id: 'from-myrtia', name: 'Toma', from: 'Khorava', class: 'volunteer', level: 1 }] }); TA.kill(L[0]); TA.kill(L[1]); out.town = TA.end('extracted').fallen;
    EFC_DEF.on = true; const phase = EFC_DEF.phase; EFC_DEF.phase = 'held'; EFC_LOYA_RAID.op.defend = 'Khorava'; out.held = [TA.who(efcLoyaResultOf({ result: 'extracted', items: [] })), efcLossFallenAt({ result: 'dead' }).length]; EFC_DEF.on = false; EFC_DEF.phase = phase; delete EFC_LOYA_RAID.op.defend;
    return out;
  });
  console.log('end', JSON.stringify(end));
  assert.deepEqual(end.titles, [['Carried home wounded', ''], ['Carried home wounded', 'PETAR. YANTIS REMEMBERS.'], ['', 'NIKO. YANTIS REMEMBERS.']], 'only the dead are mourned');
  assert.deepEqual(end.standing, []); assert.deepEqual(end.standingLate, []); assert.deepEqual(end.none, ['petar all'], 'the first to go down'); assert.ok(end.hurt); assert.equal(end.line, 'Petar did not come home. The others got away wounded.');
  assert.deepEqual(end.hard, ['petar all', 'mila all', 'niko lead']); assert.deepEqual(end.noneLate, ['petar all']); assert.deepEqual(end.alone, ['niko lead']);
  assert.deepEqual(end.both, ['petar left', 'mila left']); assert.deepEqual(end.player, ['mila all'], 'never the Lead rebel'); assert.deepEqual(end.quick, []); assert.equal(end.quickAsk, false);
  assert.deepEqual(end.town.map((f) => [f.id, f.name, f.from]), [['mila', 'Mila', null], ['from-myrtia', 'Toma', 'Khorava']]); assert.deepEqual(end.held, [[], 0]);
  }

  // the HUD: where they lie, and the word at the exit
  if (want('hud')) {
  const hud = await ev(() => {
    const [a] = TA.start(1), out = {}; TA.run(1); TA.kill(a);
    const me = PL.ent; me.pos.set(a.pos.x, a.pos.y, a.pos.z + 5); PL.yaw = me.yaw = 0; PL.pitch = 0; TA.run(0.1); renderFrame(0); TA.run(0.1); out.mark = $('efcLossMarks').textContent;
    const said = [], h0 = hudMsg; hudMsg = (t, ...r) => { said.push(t); h0(t, ...r); };
    const X = efcRaidExtracts()[0], f0 = efcRaidExtracts; efcRaidExtracts = () => [{ ...X, x: me.pos.x, z: me.pos.z, r: 6, d: 0, open: true }]; TA.run(1); efcRaidExtracts = f0; TA.run(0.2); hudMsg = h0; out.said = said; return out;
  });
  console.log('hud', JSON.stringify(hud));
  assert.match(hud.mark, /Mila is down 5 m/); assert.equal(hud.said.filter((t) => /Mila is still down\. Leave now and they die here/.test(t)).length, 1);
  if (shot) await page.screenshot({ path: path.join(shot, 'w14-down.png') });
  }

  // the summary, the song, and a recovery raid
  if (want('over')) {
  const over = await ev(() => {
    const out = {}, left = () => efcMissingLeft(), line = () => ($('efcSumLost').hidden ? '' : $('efcSumLost').textContent); efcMissingSet(0);
    let L = TA.start(2); efcRaidEnd('extracted', 0); out.fine = [line(), left()];
    L = TA.start(2); TA.kill(L[0]); efcRaidEnd('extracted', 0); out.lost = [line(), left()];
    efcMissingSet(1); L = TA.start(2); PL.ent.efcDowned = null; TA.kill(L[0]); TA.kill(L[1]); killEnt(PL.ent, L[0], WEAPONS.ak47, true, new V3(0, 0, 1)); TA.run(12, () => EFC_SUM.s);
    out.first = [line(), left(), TA.who(EFC_LOYA_RAID.result)]; $('efcSumAgain').click(); out.back = [left(), PL.ent.alive, EFC_LOYA_RAID.result];
    TA.beside(L[1]); TA.hold(5.5); out.up = L[1].alive; efcRaidEnd('extracted', 0); out.second = [line(), left(), TA.who(EFC_LOYA_RAID.result)]; efcMissingSet(0); return out;
  });
  console.log('over', JSON.stringify(over));
  assert.deepEqual(over.fine, ['', 0]); assert.deepEqual(over.lost, ['Mila did not come home.', 3]);
  assert.match(over.first[0], /^Mila is still out there\. A recovery raid/); assert.equal(over.first[1], 3); assert.deepEqual(over.back, [1, true, null]);
  assert.ok(over.up); assert.deepEqual(over.second, ['Mila did not come home.', 3, ['mila left']]);
  if (shot) await page.screenshot({ path: path.join(shot, 'w14-summary.png') });
  }

  assert.deepEqual(errors, []);
  await page.close();

  // the beam: bare, then with the names from the campaign, many of them still inside it
  if (want('beam')) {
  const g = await openGame({ browser, hash: '#range', noMap: true, w: 1920, h: 1080, settings: { map: 'claudov', mode: 'raid', quality: shot ? 'high' : 'low' } });
  await g.page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 400000, polling: 500 });
  const beam = await g.page.evaluate(() => {
    window.requestAnimationFrame = () => 0; const out = { bare: EFC_BEAM.face.userData.names.length, meshes: EFC_BEAM.meshes.length };
    const people = [['Mila', 'Vrisi', 9], ['Petar', 'Yantov', 14], ['Ana', 'Lithia', 21], ['Zhivko', 'Marezha', 21], ['Sara', 'Ghoravi', 33]];
    const grp = EFC_BEAM.meshes[0].parent, carve = (n) => {
      for (const m of EFC_BEAM.meshes) grp.remove(m);
      localStorage.setItem(EFC_LOYA_KEYS.campaign, JSON.stringify({ band: { fighters: {}, fallen: Array.from({ length: n }, (_, i) => ({ name: people[i % 5][0], homeName: people[i % 5][1], day: people[i % 5][2] })) } }));
      efcRangeBeamBuild(grp); return EFC_BEAM.face.userData.names.length;
    };
    out.many = [30, 5].map(carve); return out;
  });
  console.log('beam', JSON.stringify(beam));
  assert.deepEqual(beam, { bare: 0, meshes: 4, many: [30, 5] });
  if (shot) for (const [name, pos, at] of [['w14-beam-spawn', [2.2, 0, 4.2], [0.6, 2.4, 12]], ['w14-beam-close', [1.5, 0, 6.4], [1.8, 3.3, 9.6]]]) {
    await g.page.evaluate(([pos, at]) => {
      const me = PL.ent; for (let k = 0; k < 40; k++) { me.pos.set(...pos); me.vel.set(0, 0, 0); const d = new V3(...at).sub(entEye(me, new V3())); PL.yaw = Math.atan2(-d.x, -d.z); PL.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); matchTick(1 / 30, false); }
      $('msg').className = 'msg'; HUD.msgT = 0; renderer.info.reset(); renderFrame(0); renderFrame(0);
    }, [pos, at]);
    await g.page.screenshot({ path: path.join(shot, name + '.png'), timeout: 300000 });
  }
  assert.deepEqual(g.errors, []);
  }
  console.log('ok');
} finally { await browser.close(); }
