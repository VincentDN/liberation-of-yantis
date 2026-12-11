/* LoYa S44 + gore ramp (Vincent, 11 Dec): built on Claudov's own blood (bloodFx, FX.blood particles, FX.splats decals in 04-fx.js),
   only turned up. A soldier who goes down throws a big red burst (mist cloud, spray, heavy drops), a pool spreads under the body
   once it has fallen, hits throw more blood with drops on the ground below, and a badly wounded soldier drips as he moves.
   No new art: the engine's smoke sprite and blood decal, tinted dark red. Settings.efcGore === false gives Claudov's level back. */
Settings.efcGore ??= true;
const EFC_LGORE = {
  q: [], // delayed pools { t (MATCH.time), e (body), s (scale) }
  drip: new WeakMap(), // wounded soldier -> next drip time
  log: null, // array of { k: 'burst' | 'pool' | 'hit', n } (tests)
};
function efcGoreOn() { return Settings.efcGore !== false && typeof FX !== 'undefined' && FX && FX.blood; }
function efcGoreLog(k, n) { if (EFC_LGORE.log) EFC_LGORE.log.push({ k, n }); }

/* Bigger pools: the burst alone spawns about 90 particles, and 60 decals would wipe the first fights' blood within a minute */
const efcGoreInitFxBase = initFx;
initFx = function () { // eslint-disable-line no-func-assign
  efcGoreInitFxBase();
  scene.remove(FX.blood.points); FX.blood = new Particles(1600, FXT.smoke, false);
  scene.remove(FX.splats.mesh); FX.splats = new Decals(200, FXT.blood, 0.6, { k: 3.4 });
};

/* A red drop: rgb of fresh blood, a little lighter than the engine's so it still reads as red in night raids */
function efcGoreDrop(p, vx, vy, vz, life, s) { FX.blood.spawn(p.x, p.y, p.z, vx, vy, vz, life, s, s * 0.6, 0.3, 0.012, 0.012, 1, 0.85, 11, 0.6); }
/* A drop of blood on whatever is below p (ground, floor, roof), within 3 m */
function efcGoreFloor(p, scale) {
  const h = rayWorld(p.x, p.y, p.z, 0, -1, 0, 3);
  if (h) FX.splats.add(new V3(p.x, p.y - h.t, p.z), new V3(h.nx, h.ny, h.nz), scale);
  else if (!VOID.on) FX.splats.add(new V3(p.x, gy0(p.x, p.z), p.z), new V3(0, 1, 0), scale);
}

/* Every hit: Claudov's bloodFx, then more spray, a longer streak on the wall behind and drops on the floor */
const efcGoreBloodBase = bloodFx;
bloodFx = function (p, dir, head) { // eslint-disable-line no-func-assign
  efcGoreBloodBase(p, dir, head);
  if (!efcGoreOn() || p.distanceToSquared(camera.position) < 2.5) return; // the player's own wounds: the view stays clear
  const n = head ? 18 : 10;
  for (let i = 0; i < n; i++) efcGoreDrop(p, dir.x * rand(1.5, 5) + rand(-1.6, 1.6), rand(-0.3, 2.8), dir.z * rand(1.5, 5) + rand(-1.6, 1.6), rand(0.4, 0.9), rand(0.05, 0.11));
  FX.blood.spawn(p.x, p.y, p.z, dir.x * 1.2, 0.3, dir.z * 1.2, 0.7, 0.3, head ? 1.6 : 1.1, 0.32, 0.02, 0.02, 0.8, 0, 0, 1.6, rand(-1, 1));
  const h = rayWorld(p.x, p.y, p.z, dir.x, dir.y, dir.z, 5);
  if (h) { const w = new V3(p.x + dir.x * h.t, p.y + dir.y * h.t, p.z + dir.z * h.t); FX.splats.add(w, new V3(h.nx, h.ny, h.nz), head ? 1.8 : 1.2); }
  efcGoreFloor(new V3(p.x + dir.x * rand(0.3, 1.2), p.y, p.z + dir.z * rand(0.3, 1.2)), head ? 0.9 : 0.6);
  efcGoreLog('hit', n);
};

/* S44: the big puff when a soldier goes down. at: the chest; dir: the killing shot (horizontal is fine); head: headshot */
function efcGoreBurst(at, dir, head) {
  if (!efcGoreOn()) return 0;
  const d = new V3(dir ? dir.x : 0, 0, dir ? dir.z : 1); if (d.lengthSq() < 1e-4) d.set(0, 0, 1); d.normalize();
  const p = at.clone(); if (head) p.y += 0.35;
  let n = 0;
  // the cloud: big soft red mist that opens out and hangs for a second and a half
  for (let i = 0; i < 9; i++, n++) {
    const t = rand(0, TAU), r = rand(0.3, 1.1);
    FX.blood.spawn(p.x + rand(-0.15, 0.15), p.y + rand(-0.2, 0.25), p.z + rand(-0.15, 0.15), d.x * rand(0.6, 2) + Math.cos(t) * r, rand(-0.3, 0.35), d.z * rand(0.6, 2) + Math.sin(t) * r,
      rand(1.2, 2), rand(0.35, 0.6), rand(1.6, 2.6), rand(0.28, 0.36), 0.015, 0.02, rand(0.6, 0.8), 0, 0, 1.3, rand(-0.8, 0.8));
  }
  // the spray: a cone of drops thrown out of the exit wound, and a ring around the body
  for (let i = 0; i < 46; i++, n++) {
    const cone = i < 30, t = rand(0, TAU), sp = cone ? rand(3, 8) : rand(1, 3.5);
    const vx = cone ? d.x * sp + rand(-1.8, 1.8) : Math.cos(t) * sp, vz = cone ? d.z * sp + rand(-1.8, 1.8) : Math.sin(t) * sp;
    efcGoreDrop(p, vx, rand(0.2, 4), vz, rand(0.6, 1.3), rand(0.08, 0.2));
  }
  // heavy drops that land and leave marks a few metres out
  for (let i = 0; i < 10; i++, n++) FX.blood.spawn(p.x, p.y, p.z, d.x * rand(2, 6) + rand(-1, 1), rand(1, 3.5), d.z * rand(2, 6) + rand(-1, 1), rand(0.9, 1.4), 0.16, 0.12, 0.22, 0, 0, 1, 1, 12, 0.3);
  for (let i = 0; i < 5; i++) efcGoreFloor(new V3(p.x + d.x * rand(0.6, 3.5) + rand(-0.6, 0.6), p.y, p.z + d.z * rand(0.6, 3.5) + rand(-0.6, 0.6)), rand(0.7, 1.4));
  // the wall behind takes the big splash
  const h = rayWorld(p.x, p.y, p.z, d.x, 0.05, d.z, 6);
  if (h) for (let i = 0; i < 3; i++) FX.splats.add(new V3(p.x + d.x * h.t + rand(-0.3, 0.3), p.y + rand(-0.4, 0.2), p.z + d.z * h.t + rand(-0.3, 0.3)), new V3(h.nx, h.ny, h.nz), rand(1.6, 2.4));
  efcGoreLog('burst', n);
  return n;
}

/* The pool: three growing stains under the chest after the body has landed (1, 2.5 and 5 s) */
function efcGorePool(e, s) {
  if (!efcGoreOn() || !e) return;
  const c = entChest(e, new V3()), y = groundHeight(c.x, c.z, c.y + 0.4, 0);
  if (!(Math.abs(c.y - y) < 1.2)) return; // fell off something: no pool in the air
  FX.splats.add(new V3(c.x + rand(-0.1, 0.1), y, c.z + rand(-0.1, 0.1)), new V3(0, 1, 0), s);
  efcGoreLog('pool', s);
}

const efcGoreKillBase = killEnt;
killEnt = function (v, a, weapon, head, dir, life) { // eslint-disable-line no-func-assign
  const at = v && !v.isPlayer ? entChest(v, new V3()) : null;
  const r = efcGoreKillBase(v, a, weapon, head, dir, life);
  if (at && efcGoreOn()) {
    efcGoreBurst(at, dir, head);
    const t = MATCH.time; EFC_LGORE.q.push({ t: t + 1, e: v, s: 1.6 }, { t: t + 2.5, e: v, s: 2.4 }, { t: t + 5, e: v, s: 3.2 });
  }
  return r;
};

/* Each frame: pools that are due, and drips from badly hurt soldiers (under 45 health, every 0.3 to 0.7 s) */
const efcGoreUpdateBase = updateFx;
updateFx = function (dt) { // eslint-disable-line no-func-assign
  efcGoreUpdateBase(dt);
  if (!efcGoreOn() || typeof MATCH === 'undefined') return;
  const now = MATCH.time;
  if (EFC_LGORE.q.length) EFC_LGORE.q = EFC_LGORE.q.filter((j) => { if (now < j.t) return true; if (j.e && !j.e.alive) efcGorePool(j.e, j.s); return false; });
  if (typeof entities === 'undefined') return;
  for (const e of entities) {
    if (!e.alive || e.isPlayer || e.off || !(e.health < 45) || !e.model) continue;
    const nx = EFC_LGORE.drip.get(e) || 0; if (now < nx) continue;
    EFC_LGORE.drip.set(e, now + rand(0.3, 0.7));
    const c = entChest(e, new V3()); if (c.distanceToSquared(camera.position) > 60 * 60) continue;
    for (let i = 0; i < 3; i++) efcGoreDrop(new V3(c.x + rand(-0.12, 0.12), c.y - 0.2, c.z + rand(-0.12, 0.12)), rand(-0.3, 0.3), rand(-0.5, 0), rand(-0.3, 0.3), 0.8, rand(0.05, 0.08));
    if (Math.random() < 0.5) efcGoreFloor(c, rand(0.25, 0.45));
  }
};
efcOn('raid:begin', () => { EFC_LGORE.q = []; });
