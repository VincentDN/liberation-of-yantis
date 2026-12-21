/* LoYa S44 + gore ramp (Vincent, 11 Dec): built on Claudov's own blood (bloodFx, FX.blood particles, FX.splats decals in 04-fx.js),
   only turned up. A soldier who goes down throws a big red burst (mist cloud, spray, heavy drops), a pool spreads under the body
   once it has fallen, hits throw more blood with drops on the ground below, and a badly wounded soldier drips as he moves.
   No new art: the engine's smoke sprite and blood decal, tinted dark red. Settings.efcGore === false gives Claudov's level back. */
Settings.efcGore ??= true;
/* Developer tuning (Settings > Game > Blood tuning, shown in developer mode only): multipliers, 1 = the 11 Dec defaults, 0 = off */
const EFC_GORE_TUNE = [
  ['efcGoreBurst', 'Burst spray (drops thrown when a soldier goes down)'],
  ['efcGoreMist', 'Burst mist (size and hang time of the red cloud)'],
  ['efcGoreHit', 'Hit spray (extra blood on every hit)'],
  ['efcGoreSplat', 'Wall and floor splats (size)'],
  ['efcGorePool', 'Pool under the body (size; 0 = none)'],
  ['efcGoreDrip', 'Wounded drip (how much badly hurt soldiers bleed)'],
];
for (const [k] of EFC_GORE_TUNE) Settings[k] ??= 1;
function efcGoreK(k) { const v = +Settings[k]; return Number.isFinite(v) ? Math.max(0, v) : 1; }
/* A count scaled by a multiplier, the fraction kept as a chance (0.5 x 3 drops = 1 or 2) */
function efcGoreN(n, k) { const x = n * efcGoreK(k); return Math.floor(x) + (Math.random() < x % 1 ? 1 : 0); }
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
  const n = efcGoreN(head ? 18 : 10, 'efcGoreHit'), kh = efcGoreK('efcGoreHit'), ks = efcGoreK('efcGoreSplat');
  if (kh <= 0) return;
  for (let i = 0; i < n; i++) efcGoreDrop(p, dir.x * rand(1.5, 5) + rand(-1.6, 1.6), rand(-0.3, 2.8), dir.z * rand(1.5, 5) + rand(-1.6, 1.6), rand(0.4, 0.9), rand(0.05, 0.11));
  FX.blood.spawn(p.x, p.y, p.z, dir.x * 1.2, 0.3, dir.z * 1.2, 0.7, 0.3, (head ? 1.6 : 1.1) * Math.min(kh, 2), 0.32, 0.02, 0.02, 0.8, 0, 0, 1.6, rand(-1, 1));
  const h = rayWorld(p.x, p.y, p.z, dir.x, dir.y, dir.z, 5);
  if (h && ks > 0) { const w = new V3(p.x + dir.x * h.t, p.y + dir.y * h.t, p.z + dir.z * h.t); FX.splats.add(w, new V3(h.nx, h.ny, h.nz), (head ? 1.8 : 1.2) * ks); }
  if (ks > 0) efcGoreFloor(new V3(p.x + dir.x * rand(0.3, 1.2), p.y, p.z + dir.z * rand(0.3, 1.2)), (head ? 0.9 : 0.6) * ks);
  efcGoreLog('hit', n);
};

/* S44: the big puff when a soldier goes down. at: the chest; dir: the killing shot (horizontal is fine); head: headshot */
function efcGoreBurst(at, dir, head) {
  if (!efcGoreOn() || !efcGoreSane(at)) return 0;
  const d = new V3(dir ? dir.x : 0, 0, dir ? dir.z : 1); if (d.lengthSq() < 1e-4) d.set(0, 0, 1); d.normalize();
  const p = at.clone(); if (head) p.y += 0.35;
  let n = 0; const km = efcGoreK('efcGoreMist'), ks = efcGoreK('efcGoreSplat'), sb = efcGoreN(46, 'efcGoreBurst'), hv = efcGoreN(10, 'efcGoreBurst');
  // the cloud: big soft red mist that opens out and hangs for a second and a half
  for (let i = 0, nm = efcGoreN(9, 'efcGoreMist'); i < nm; i++, n++) {
    const t = rand(0, TAU), r = rand(0.3, 1.1);
    FX.blood.spawn(p.x + rand(-0.15, 0.15), p.y + rand(-0.2, 0.25), p.z + rand(-0.15, 0.15), d.x * rand(0.6, 2) + Math.cos(t) * r, rand(-0.3, 0.35), d.z * rand(0.6, 2) + Math.sin(t) * r,
      rand(1.2, 2) * Math.max(0.3, km), rand(0.35, 0.6), rand(1.6, 2.6) * Math.min(Math.max(km, 0.3), 2.5), rand(0.28, 0.36), 0.015, 0.02, rand(0.6, 0.8), 0, 0, 1.3, rand(-0.8, 0.8));
  }
  // the spray: a cone of drops thrown out of the exit wound, and a ring around the body
  for (let i = 0; i < sb; i++, n++) {
    const cone = i < sb * 0.65, t = rand(0, TAU), sp = cone ? rand(3, 8) : rand(1, 3.5);
    const vx = cone ? d.x * sp + rand(-1.8, 1.8) : Math.cos(t) * sp, vz = cone ? d.z * sp + rand(-1.8, 1.8) : Math.sin(t) * sp;
    efcGoreDrop(p, vx, rand(0.2, 4), vz, rand(0.6, 1.3), rand(0.08, 0.2));
  }
  // heavy drops that land and leave marks a few metres out
  for (let i = 0; i < hv; i++, n++) FX.blood.spawn(p.x, p.y, p.z, d.x * rand(2, 6) + rand(-1, 1), rand(1, 3.5), d.z * rand(2, 6) + rand(-1, 1), rand(0.9, 1.4), 0.16, 0.12, 0.22, 0, 0, 1, 1, 12, 0.3);
  if (ks > 0) for (let i = 0; i < 5; i++) efcGoreFloor(new V3(p.x + d.x * rand(0.6, 3.5) + rand(-0.6, 0.6), p.y, p.z + d.z * rand(0.6, 3.5) + rand(-0.6, 0.6)), rand(0.7, 1.4) * ks);
  // the wall behind takes the big splash
  const h = rayWorld(p.x, p.y, p.z, d.x, 0.05, d.z, 6);
  if (h && ks > 0) for (let i = 0; i < 3; i++) FX.splats.add(new V3(p.x + d.x * h.t + rand(-0.3, 0.3), p.y + rand(-0.4, 0.2), p.z + d.z * h.t + rand(-0.3, 0.3)), new V3(h.nx, h.ny, h.nz), rand(1.6, 2.4) * ks);
  efcGoreLog('burst', n);
  return n;
}

/* A point we can safely look the ground up at: finite and within a few hundred metres of the map */
function efcGoreSane(p) {
  return !!p && Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z) && p.x > MAP.x0 - 200 && p.x < MAP.x1 + 200 && p.z > MAP.z0 - 200 && p.z < MAP.z1 + 200;
}

/* The pool: three growing stains under the chest after the body has landed (1, 2.5 and 5 s) */
function efcGorePool(e, s) {
  const k = efcGoreK('efcGorePool'); if (!efcGoreOn() || !e || k <= 0) return;
  const c = entChest(e, new V3());
  if (!efcGoreSane(c)) return; // S50: a broken ragdoll (NaN or far off the map) gets no pool
  const y = groundHeight(c.x, c.z, c.y + 0.4, 0);
  if (!(Math.abs(c.y - y) < 1.2)) return; // fell off something: no pool in the air
  FX.splats.add(new V3(c.x + rand(-0.1, 0.1), y, c.z + rand(-0.1, 0.1)), new V3(0, 1, 0), s * k);
  efcGoreLog('pool', s * k);
}

const efcGoreKillBase = killEnt;
killEnt = function (v, a, weapon, head, dir, life) { // eslint-disable-line no-func-assign
  let at = v && !v.isPlayer ? entChest(v, new V3()) : null;
  if (at && (Math.hypot(at.x - v.pos.x, at.z - v.pos.z) > 2 || Math.abs(at.y - v.pos.y) > 2.5)) at.set(v.pos.x, v.pos.y + 1.1, v.pos.z); // pose not drawn yet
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
    const kd = efcGoreK('efcGoreDrip'); if (kd <= 0) break;
    if (!e.alive || e.isPlayer || e.off || !(e.health < 45) || !e.model) continue;
    const nx = EFC_LGORE.drip.get(e) || 0; if (now < nx) continue;
    EFC_LGORE.drip.set(e, now + rand(0.3, 0.7));
    const c = entChest(e, new V3()); if (c.distanceToSquared(camera.position) > 60 * 60) continue;
    for (let i = 0, nd = efcGoreN(3, 'efcGoreDrip'); i < nd; i++) efcGoreDrop(new V3(c.x + rand(-0.12, 0.12), c.y - 0.2, c.z + rand(-0.12, 0.12)), rand(-0.3, 0.3), rand(-0.5, 0), rand(-0.3, 0.3), 0.8, rand(0.05, 0.08));
    if (Math.random() < Math.min(1, 0.5 * kd)) efcGoreFloor(c, rand(0.25, 0.45) * Math.min(kd, 2));
  }
};
efcOn('raid:begin', () => { EFC_LGORE.q = []; });
/* Developer mode (seven taps on the build number, 56-efc-devmenu.js) shows the tuning rows; it stays on across reloads until left */
function efcGoreDevOn() { return typeof EFC_DEV !== 'undefined' && !!EFC_DEV.on; }
function efcGoreTuneRows() {
  const pct = (v) => Math.round(v * 100) + '%';
  return [['head', 'Blood tuning (developer)'], ...EFC_GORE_TUNE.map(([k, label]) => ['range', k, label, 0, 3, 0.05, pct, null, 'dev']),
    ['button', 'Reset blood tuning', () => { for (const [k] of EFC_GORE_TUNE) Settings[k] = 1; saveSettings(); syncOptions(); }, null, null, 'dev']];
}
/* The rows close the group of "Heavy blood" (09e-menus.js, Raid realism): with developer mode off none of them shows, so neither does
   their heading, and the player's own rows stay under "Raid realism" */
for (const [, rows] of typeof OPT_TABS !== 'undefined' ? OPT_TABS : []) {
  const i = rows ? rows.findIndex((r) => r[1] === 'efcGore') : -1;
  if (i >= 0) { const n = rows.findIndex((r, k) => k > i && r[0] === 'head'); rows.splice(n < 0 ? rows.length : n, 0, ...efcGoreTuneRows()); break; }
}
