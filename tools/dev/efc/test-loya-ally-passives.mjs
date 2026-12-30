// LoYa W65: Partisan's class passives on the allies in a raid (98p-efc-loya-ally-passives.js): names, numbers and classes against Partisan's own
// files, then each effect measured on an ally in a raid against one without a class.
// Headless and muted: node tools/dev/efc/test-loya-ally-passives.mjs
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { openGame, launchEfcBrowser, REPO } from './harness.mjs';

registerHooks({ resolve: (s, c, next) => next(s.startsWith('pp/') ? pathToFileURL(path.join(REPO, 'island', s.slice(3))).href : s, c) });
const { TROOPS } = await import('pp/band/troops.js');
const { PASSIVES, modsFor } = await import('pp/convoy/abilities.js');
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a}, expected ${b}`);

const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 320, h: 180, settings: { map: 'convoy' } });
const ev = (f, a) => page.evaluate(f, a);
try {
  const R = await ev((L) => ({ mods: EFC_AP.mods, own: EFC_AP.own, all: Object.fromEntries(L.map((c) => [c, efcApMods(c)])), pass: Object.keys(EFC_AC.pass), odd: efcApMods('nobody') }), Object.keys(TROOPS));
  const elsewhere = new Set(['cooldown', 'suppOut', 'vehicleDamage', 'interact']); // 98e and 98g have the first three; allies do not loot or repair
  for (const [n, p] of Object.entries(PASSIVES)) {
    const want = Object.fromEntries(Object.entries(p).filter(([k]) => !elsewhere.has(k)));
    assert.deepEqual(R.mods[n] || {}, want, n);
    if (Object.keys(p).some((k) => k !== 'interact' && elsewhere.has(k))) assert.ok(R.pass.includes(n), n);
  }
  for (const [id, t] of Object.entries(TROOPS)) {
    assert.deepEqual([...(R.own[id] || [])].sort(), t.abilities.map((a) => a.name).filter((n) => R.mods[n]).sort(), id);
    const M = modsFor(id); for (const [k, v] of Object.entries(R.all[id])) near(v, M[k], 1e-9, `${id} ${k}`);
  }
  assert.ok(Object.values(R.odd).every((v) => v === 1)); console.log('rules ok');

  const r = await ev(() => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; Math.random = efcRng(7);
    const allies = ['ghost', 'veteran', 'sniper', 'nobody'].map((c, i) => ({ id: 'a' + i, name: 'N' + i, class: c, level: 2 }));
    const op = { id: 'p', region: 'lykos', op: 'convoy', map: 'convoy', night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies };
    efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({}); for (let i = 0; i < 15; i++) matchTick(1 / 30, false); efcAmbClear();
    const [ghost, vet, sniper, plain] = EFC_ALLY.on, me = PL.ent, W = entities.find((e) => e.squad === 'w' && !e.efcAlly), out = {};
    for (const e of entities) if (!e.isPlayer && !e.efcAlly && e !== W) { e.off = true; e.alive = false; if (e.model) e.model.root.visible = false; }
    W.off = W.efcOff = false; spawnEntity(W); W.efcElite = false; W.protT = 0; for (const b of EFC_ALLY.on) b.protT = 0;
    // damage, through the whole filter
    const hurt = (v, a, d) => { v.health = 100; applyDamage(v, d, a, WEAPONS.ak47, false, new V3(1, 0, 0)); const l = 100 - v.health; v.health = 100; return l; };
    out.taken = hurt(vet, W, 20) / hurt(plain, W, 20); out.dealt = hurt(W, sniper, 10) / hurt(W, plain, 10); out.mine = efcApOf(me) === EFC_AP.none && efcApOf(W) === EFC_AP.none;
    out.err = efcAiDiff(vet).err / vet.efcAlly.diff.err; out.see = efcAiDiff(sniper).see / sniper.efcAlly.diff.see; out.same = efcAiDiff(vet) === efcAiDiff(vet) && efcAiDiff(plain) === plain.efcAlly.diff;
    // noticed
    out.eye = efcAiSee(W, ghost) / efcAiSee(W, plain); out.steps = efcAiHear(W, ghost) / efcAiHear(W, plain);
    const reach = (who) => { let far = 0; for (let d = 1; d < 80; d++) if (soundFoe({ who, pos: new V3(W.pos.x + d, W.pos.y, W.pos.z) }, W)) far = d; return far; }; out.shot = [reach(ghost), reach(plain) > 70, soundFoe({ who: ghost, pos: plain.pos }, plain)];
    // pace: straight along the road for two seconds
    const run = (b) => { b.pos.set(-50, gy0(-50, 0), 0); b.vel.set(0, 0, 0); b.yaw = -Math.PI / 2; b.arms.reload = null; for (let i = 0; i < 60; i++) { Object.assign(b.input, { mx: 0, mz: 1, sprint: true, ads: false, crouch: false, jump: false }); ctlMove(b, 1 / 30); } return b.pos.x + 50; };
    const was = ghost.arms.slots[0].def; out.pace = run(ghost) / run(plain) / (ghost.weapon.move / plain.weapon.move); out.def = ghost.arms.slots[0].def === was;
    // reload and nerves, in the running game
    const time = (b) => { const w = armsW(b); w.mag = 1; w.reserve = 90; b.arms.reload = null; ctlStartReload(b); const need = b.arms.reload.dur; let t = 0; while (b.arms.reload && t < 12) { matchTick(1 / 60, false); t += 1 / 60; } return t / need; };
    W.off = true; W.alive = false; out.reload = [time(vet), time(plain)];
    const calm = (b) => { for (const k of efcAcOf(b).has) efcAcOf(b).cd[k] = 1e9; efcAcOf(b).duck = undefined; b.suppr = 1.2; for (let i = 0; i < 20; i++) matchTick(1 / 30, false); return 1.2 - b.suppr; }; out.nerve = [calm(vet), calm(plain)];
    applyDamage(me, 500, sniper, WEAPONS.ak47, false, new V3(0, 0, 1)); out.downed = me.alive && !!me.efcDowned; // a friend's stray shot puts you down, it does not kill
    return out;
  });
  console.log('raid', JSON.stringify(r));
  const g = modsFor('ghost'), v = modsFor('veteran'), s = modsFor('sniper');
  near(r.taken, v.taken / v.hp, 0.01, 'taken'); near(r.dealt, s.damage, 0.02, 'dealt'); assert.ok(r.mine && r.same && r.def && r.downed);
  near(r.err, v.spread, 1e-6, 'err'); near(r.see, s.range, 1e-6, 'see'); near(r.eye, g.noise, 1e-6, 'eye'); near(r.steps, g.noise, 1e-6, 'steps');
  near(r.shot[0], 34 * g.noise, 1, 'shot'); assert.deepEqual(r.shot.slice(1), [true, false]); near(r.pace, g.speed, 0.03, 'pace');
  near(r.reload[0], v.reload, 0.04, 'reload'); near(r.reload[1], 1, 0.04, 'plain reload'); near(r.nerve[0] / r.nerve[1], v.recover, 0.1, 'nerve');
  assert.deepEqual(errors, []);
  console.log('test-loya-ally-passives ok');
} finally { await browser.close(); }
