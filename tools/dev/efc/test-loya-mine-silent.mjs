// LoYa W119: a mine does not say where its owner is (97i). A mine far from you wounds or kills a Warden: he and the mates he calls look for you
// round the mine, not where you stand; a mate who had just seen you keeps what he knows; a shot and a grenade still tell; the gunner of a vehicle
// that survives a mine aims at nobody. Headless, muted, no rendering. node tools/dev/efc/test-loya-mine-silent.mjs
import { openGame } from './harness.mjs';

const fails = [], want = (ok, what, got) => { if (!ok) fails.push(`${what}: ${JSON.stringify(got)}`); };
const { browser, page, errors } = await openGame({ noMap: true, settings: { map: 'claudov', mode: 'raid', difficulty: 2 } });
const r = await page.evaluate(async () => {
  EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; efcOn('damage', (d, v) => (v === PL.ent ? 0 : undefined));
  const out = {}, step = (s, f) => { for (let i = 0; i < 30 * s; i++) { if (f) f(); matchTick(1 / 30, false); } }, flat = (a, b) => Math.round(hyp(a.x - b.x, a.z - b.z));
  // a post with two or more men, and a place for you well away from it, out of everybody's sight
  const begin = async () => {
    efcSumHide(); if (MATCH.state !== 'menu') toMenu(); await mapEnsure('claudov'); startMatch({}); step(1);
    const me = PL.ent, all = efcWardenBots().filter((b) => b.alive && !b.off && !b.weapon.ai.sniper), post = (b) => all.filter((o) => o.efcPost === b.efcPost), W = all.find((b) => post(b).length > 1), L = post(W);
    for (const b of efcWardenBots()) if (!L.includes(b)) { b.off = b.efcOff = true; b.alive = false; b.respawnT = Infinity; }
    let at = null; for (let i = 0; i < NAV.count; i++) { const p = new V3(NAV.nx[i], NAV.ny[i], NAV.nz[i]), d = flat(p, W.pos); if (NAV.comp[i] === NAV.mainComp && d > 60 && d < 90 && L.every((b) => !lineClear(entEye(b, new V3()), new V3(p.x, p.y + 1.5, p.z))) && (!at || d < flat(at, W.pos))) at = p; }
    const stay = () => { me.pos.copy(at); me.vel.set(0, 0, 0); me.health = 100; }; stay(); for (const b of L) { b.protT = 0; b.lastKnown.set(0, 0, 0); } return { me, W, L, stay };
  };
  // what the men think during the next seconds: how near to you, and how far from the bang
  const think = (S, p, s) => {
    const near = [], far = []; let told = 0;
    step(s, () => { S.stay(); for (const b of S.L) if (b.alive && b.lastSeenT > S.t0 - 1.5) { told = Math.max(told, S.L.filter((o) => o.alive && o.lastSeenT > S.t0 - 1.5).length); near.push(flat(b.lastKnown, S.me.pos)); far.push(flat(b.lastKnown, p)); } });
    return { told, you: Math.min(...near), bang: Math.max(...far), apart: flat(p, S.me.pos), seen: S.L.some((b) => b.visible) };
  };
  const mine = (S) => { S.t0 = MATCH.time; const p = S.W.pos.clone(), id = efcCall('mines:lay', { x: p.x, z: p.z, y: p.y }); return id === null ? null : p; };
  let S = await begin(); S.W.health = 900; let p = mine(S); matchTick(1 / 30, false); out.wound = { left: EFC_MINE.list.length, hurt: S.W.health < 900, alive: S.W.alive, aw: +(S.W.aw.get(S.me) || 0).toFixed(2), ...think(S, p, 6) };
  S = await begin(); S.W.health = 5; p = mine(S); matchTick(1 / 30, false); out.kill = { alive: S.W.alive, grudge: S.W.grudge && flat(S.W.grudge, p), ...think(S, p, 6) };
  // a mate who saw you a second ago
  S = await begin(); { const M = S.L.find((b) => b !== S.W), k = S.me.pos.clone(); S.W.health = 900; M.chaseE = S.me; M.contactT = MATCH.time; M.contactD = 40; M.lastKnown.copy(k); M.lastSeenT = MATCH.time - 1; efcWardenPost(S.W).alertT = -99; mine(S); S.stay(); matchTick(1 / 30, false); efcWardenAlert(S.W, S.me, MATCH.time, true); out.knew = flat(M.lastKnown, k); }
  // a grenade, and a bullet after a mine, tell as before
  S = await begin(); S.W.health = 900; S.t0 = MATCH.time; p = S.W.pos.clone(); explode(new V3(p.x + 0.5, p.y + 0.15, p.z), S.me, 'Grenade', 2, 140, S.me.spawnAt); out.grenade = { mined: S.W.efcMined || null, ...think(S, p, 6) };
  S = await begin(); S.W.health = 900; p = mine(S); matchTick(1 / 30, false); applyDamage(S.W, 5, S.me, 'AK-74M', false, S.W.pos.clone().sub(S.me.pos).normalize()); efcWardenPost(S.W).alertT = -99; efcWardenAlert(S.W, S.me, MATCH.time, true); out.shot = { mined: S.W.efcMined || null, you: Math.min(...S.L.filter((b) => b !== S.W).map((b) => flat(b.lastKnown, S.me.pos))) };
  out.pos = S.me.pos.distanceTo(PL.ent.pos);
  // a vehicle that survives
  const V = efcVehMake({ kind: 'mrap', x: S.W.pos.x, z: S.W.pos.z, dir: 1, hold: true }), m = { p: new V3(V.x, V.y, V.z), owner: S.me, life: S.me.spawnAt, mesh: new THREE.Group() };
  EFC_MINE.list.push(m); efcMineBlow(m, { V }); out.car = [V.alive, V.hp < V.K.hp, V.tgt === null]; efcVehHit(V, 1, S.me, 'side'); out.carShot = V.tgt === S.me; efcVehRemove(V);
  return out;
});
console.log(JSON.stringify(r)); await browser.close();
want(r.wound.left === 0 && r.wound.hurt && r.wound.alive && r.wound.told >= 2 && !r.wound.seen, 'a wounded man calls his mates', r.wound);
for (const k of ['wound', 'kill']) want(r[k].bang <= 20 && r[k].you > r[k].apart - 25 && !r[k].seen, k + ': they look round the mine', r[k]);
want(r.wound.aw < 0.5, 'he is not aware of you', r.wound.aw); want(!r.kill.alive && r.kill.told >= 1 && r.kill.grudge === 0, 'a dead man’s mates too', r.kill);
want(r.knew === 0, 'who had just seen you keeps it', r.knew);
want(!r.grenade.mined && r.grenade.you < 20, 'a grenade tells as before', r.grenade); want(!r.shot.mined && r.shot.you < 15, 'a bullet after a mine tells', r.shot);
want(r.car.every(Boolean) && r.carShot, 'the gunner of a vehicle', [r.car, r.carShot]); want(r.pos === 0, 'you are where you were', r.pos);
if (errors.length) fails.push(...errors.slice(0, 10));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-mine-silent ok');
