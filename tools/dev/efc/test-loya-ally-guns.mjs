// LoYa W76: every class of the band carries in a raid the gun of its soldier card (island/band/troops.js), the band's standard gun takes its
// place only for the kinds it may (99c), the allies of a raid hold that gun and shoot with it, and a machine gunner counts as one whichever
// model he has. Needs python3 build.py. Headless and muted: node tools/dev/efc/test-loya-ally-guns.mjs
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { openGame, launchEfcBrowser, REPO } from './harness.mjs';

registerHooks({ resolve: (s, c, next) => next(s.startsWith('pp/') ? pathToFileURL(path.join(REPO, 'island', s.slice(3))).href : s, c) });
const { TROOPS, GEAR } = await import('pp/band/troops.js');
const { kitFor } = await import('pp/convoy/abilities.js');
const ROCKET = 'set-rocket'; // the launcher itself is 98g's: between shots these classes hold the AK-74 of their kit (kitFor, island/convoy/abilities.js)
const kindOf = (sprite) => Object.keys(GEAR).find((k) => GEAR[k].gun === sprite);
const cardGun = (id) => (TROOPS[id].gun === ROCKET && kitFor(id).includes('ak') ? GEAR.ak74.gun : TROOPS[id].gun);
const want = Object.fromEntries(Object.keys(TROOPS).map((id) => [id, kindOf(cardGun(id))]));

const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, settings: { map: 'claudov', mode: 'raid' } });
try {
  const r = await page.evaluate((classes) => {
    const R = {}, save = (guns) => localStorage.setItem('loya-campaign-v1', JSON.stringify({ band: { fighters: {} }, arms: guns ? { issue: { gun: null, guns } } : undefined }));
    const guns = () => Object.fromEntries(classes.map((c) => [c, efcAllyGun({ id: 'x', class: c }, 0)]));
    save(); R.kinds = Object.fromEntries(classes.map((c) => [c, efcAllyKind(c)])); R.own = guns(); R.nobody = [efcAllyKind(undefined), efcAllyKind('gone')];
    R.missing = Object.values(EFC_ALLY_GUNS).flat().filter((k) => !efcGunOf(k)); R.named = Object.values(EFC_ALLY_KINDS).join(' ').split(' ');
    save({ smg: 'w_mp5' }); R.smg = guns(); save({ ak15k: 'w_ak15k', rpk: 'w_rpkc' }); R.ak15k = guns(); save();
    // a raid with four of them: the gun in hand, in the model and in the magazine
    EFC.loya.test = true; EFC_LOYA_RAID.test = true;
    const allies = [['a', 'marksman'], ['b', 'heavygunner'], ['c', 'medic'], ['d', 'breacher']].map(([id, c]) => ({ id, name: id, class: c, level: 3 }));
    const op = { id: 's', region: 'oros', op: 'checkpoint', map: 'claudov', night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies };
    efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({});
    for (let i = 0; i < 30; i++) matchTick(1 / 30, false);
    R.raid = EFC_ALLY.on.map((b) => ({ kind: b.efcAlly.kind, gun: b.weapon.key, model: b.model.gunKey, mag: armsW(b).mag, full: b.weapon.mag, mg: efcAllyMg(b) }));
    // and it fires: one hostile in the open, everybody else out of it
    PL.ent.efcGod = true; efcOn('damage', (d, v) => (v === PL.ent || v.efcAlly ? 0 : undefined));
    const foe = entities.find((e) => !e.isPlayer && !e.efcAlly && e.team === 1); R.fired = EFC_ALLY.on.map((b) => b.arms.shots);
    for (const e of entities) if (e !== foe && !e.isPlayer && !e.efcAlly) { e.off = true; e.alive = false; }
    let spot = null; const me = PL.ent.pos;
    for (let d = 10; d >= 4 && !spot; d--) for (let i = 0; i < 40 && !spot; i++) {
      const a = i / 40 * TAU, x = me.x + Math.sin(a) * d, z = me.z + Math.cos(a) * d, id = navNode(x, me.y, z); if (id < 0 || Math.abs(NAV.ny[id] - me.y) > 0.6) continue;
      const dx = NAV.nx[id] - me.x, dz = NAV.nz[id] - me.z, L = hyp(dx, dz); // open to the eye as well as to a shot: cloth and dark glass stop a look (U22)
      const sees = (h, s) => lineClear(new V3(me.x + dz / L * s, me.y + h, me.z - dx / L * s), new V3(NAV.nx[id] + dz / L * s, NAV.ny[id] + h, NAV.nz[id] - dx / L * s));
      if (L > 3 && !rayWorld(me.x, me.y + 1.4, me.z, dx / L, 0, dz / L, L, 1) && [1, 1.4, 1.75].every((h) => [-0.3, 0, 0.3].every((s) => sees(h, s)))) spot = [NAV.nx[id], NAV.ny[id], NAV.nz[id]];
    }
    R.spot = spot; if (!spot) return R;
    const at = me.clone(), aside = EFC_ALLY.on.map((b) => b.pos.clone());
    EFC_ALLY.on.forEach((b, k) => { // one after the other where the player stood, the line to the hostile open
      for (let i = 0; i < 30 * 12 && b.arms.shots <= R.fired[k]; i++) {
        foe.off = false; foe.efcOff = false; foe.alive = true; foe.health = 100; foe.pos.set(...spot); foe.vel.set(0, 0, 0);
        me.copy(aside[k]); b.pos.copy(at); b.vel.set(0, 0, 0); if (i % 15 === 0) efcAllyHeat('test');
        EFC_ALLY.on.forEach((o, n) => { if (o !== b) o.pos.copy(aside[n]); });
        if (!b.visible) b.yaw = b.lookYaw = Math.atan2(-(spot[0] - at.x), -(spot[2] - at.z));
        matchTick(1 / 30, false);
      }
    });
    R.fired = EFC_ALLY.on.map((b, k) => b.arms.shots - R.fired[k]); return R;
  }, Object.keys(want));
  assert.deepEqual(r.kinds, want, 'the gun of the soldier card'); assert.deepEqual(r.nobody, ['ak74', 'ak74']); assert.deepEqual(r.missing, []);
  assert.deepEqual(r.named.filter((c) => !TROOPS[c]), [], 'no class the band does not have'); assert.equal(new Set(r.named).size, r.named.length, 'each class once');
  for (const [c, kind] of Object.entries(want)) {
    assert.equal(r.smg[c], kind === 'smg' ? 'w_mp5' : r.own[c], `${c} with standard submachine guns`);
    assert.equal(r.ak15k[c], /^ak/.test(kind) ? 'w_ak15k' : kind === 'rpk' ? 'w_rpkc' : r.own[c], `${c} with the AK-15K and the RPK standard`);
  }
  console.log('ok   every class has the gun of its card,', Object.keys(want).length, 'classes; the standard gun only for its own kind');
  assert.deepEqual(r.raid.map((a) => a.kind), ['hunting', 'pkm', 'smg', 'shotgun']); assert.deepEqual(r.raid.map((a) => a.mg), [false, true, false, false]);
  for (const a of r.raid) { assert.equal(a.model, a.gun); assert.equal(a.mag, a.full); }
  assert.ok(r.spot, 'an open place for the hostile'); assert.ok(r.fired.every((n) => n > 0), `they all fire: ${r.fired}`); assert.deepEqual(errors, []);
  console.log('ok   in the raid they hold it and shoot with it', JSON.stringify(r.raid.map((a, i) => [a.gun, r.fired[i]])));
} finally { await browser.close(); }
