/* LoYa S24a Molotov (Vincent, ROADMAP S24): an incendiary bottle on the engine's grenade system (NADE_TYPES, spawnNade, updateNades,
   nadeBurst in 06i-armes.js and 07-bots.js), added as one more grenade type, the way the engine adds frag, flash and smoke. It is thrown
   like a smoke grenade (no cooking: the rag is lit on the pull, nothing goes off in the hand), breaks on the first thing it touches and
   leaves a burning pool: EFC_MOLOTOV.r m wide on the ground under the break, EFC_MOLOTOV.life s long, damage over time to anyone standing
   in it (the thrower too). The Quick raid's free loadout carries one Molotov instead of the class's two frag grenades.
   The engine's hand rig, grip and finger tables get a 'molotov' entry here (a bottle with a rag) rather than in their own files.
   The damage is decided by the machine that simulates the thrower, like explode(): never for a remote owner. */
const EFC_MOLOTOV = {
  r: 2.6, life: 9, grow: 0.6, // pool radius (m), burn time (s), time to spread to full size (s)
  dps: 22, tick: 0.25, // damage per second in the flames, applied every tick s (90 % of a full health bar in about 4 s)
  high: 1.6, // flames reach a soldier whose feet are within this height above the pool (and 0.6 m below it)
  fires: [], // { p: ground centre, t: age, owner, life: thrower's spawnAt, dmgT, fxT, lightT, crkT, snd }
  ragSnd: null,
  sndStats: { started: 0, stopped: 0, whoosh: 0 },
};
const EFC_MOLOTOV_FREE_KIT = 1; // Molotovs in the free loadout (Vincent, S24: one Molotov replaces the two grenades)

/* ---------- the grenade type ---------- */
NADE_TYPES.molotov = {
  fuse: 4, // safety: it bursts on its first impact (efcMolotovHit); a bottle that never touches anything bursts after 4 s
  name: 'Molotov', long: 'Molotov cocktail',
  icon: '<path d="M10.5 3.5h3v4l2 3v10.5h-7V10.5l2-3z"/><path d="M11 3.5c-.6-1.3.4-2.1 1-1.6.6-.5 1.6.3 1 1.6"/>',
  desc: 'A bottle of fuel with a burning rag. It breaks where it lands and sets the ground on fire for a few seconds.',
};
if (!NADE_IDS.includes('molotov')) NADE_IDS.push('molotov');
// hand rig: held like the smoke grenade (same grip and fingers), the bottle model below
NADE_GRIP.molotov = { p: NADE_GRIP.smoke.p.slice(), r: NADE_GRIP.smoke.r.slice() };
if (HAND_POSES.nsmoke && !HAND_POSES.nmolotov) HAND_POSES.nmolotov = JSON.parse(JSON.stringify(HAND_POSES.nsmoke));

/* The bottle in the hand (buildGrenadeModel) and in flight (spawnNade): brown glass, a neck and a rag; low-poly, flat colours */
const EFC_MOLOTOV_MAT = { glass: null, rag: null };
function efcMolotovMats() {
  if (!EFC_MOLOTOV_MAT.glass) {
    EFC_MOLOTOV_MAT.glass = new THREE.MeshStandardMaterial({ color: 0x4a3618, roughness: 0.25, metalness: 0.1 });
    EFC_MOLOTOV_MAT.rag = new THREE.MeshStandardMaterial({ color: 0xb9ab8a, roughness: 0.95 });
  }
  return EFC_MOLOTOV_MAT;
}
/* Adds the bottle to group g, centred on the body (grip point), neck towards +y; s scales it */
function efcMolotovBottle(g, s = 1) {
  const M = efcMolotovMats(), add = (geo, mat, y, sx, sy, sz) => { const o = new THREE.Mesh(geo, mat); o.position.y = y * s; o.scale.set(sx * s, sy * s, sz * s); o.castShadow = true; g.add(o); return o; };
  const cyl = EFC_MOLOTOV_MAT.cyl || (EFC_MOLOTOV_MAT.cyl = new THREE.CylinderGeometry(1, 1, 1, 10));
  const cone = EFC_MOLOTOV_MAT.cone || (EFC_MOLOTOV_MAT.cone = new THREE.CylinderGeometry(0.4, 1, 1, 10));
  add(cyl, M.glass, -0.015, 0.03, 0.11, 0.03); // body
  add(cone, M.glass, 0.055, 0.03, 0.03, 0.03); // shoulder
  add(cyl, M.glass, 0.09, 0.012, 0.045, 0.012); // neck
  add(cyl, M.rag, 0.12, 0.014, 0.03, 0.014); // rag wrapped round the mouth
  const tail = add(cyl, M.rag, 0.135, 0.006, 0.04, 0.012); tail.position.x = 0.01 * s; tail.rotation.z = -0.7; // loose end
  const rf = efcMolotovRagFlame(s);
  if (rf) { g.add(rf); g.userData.ragFlame = rf; }
  return g;
}
/* Shared flame geometry and additive materials (reused by rag flame, ground fire, and warmup cone to avoid shader compiles) */
const EFC_MOLOTOV_FLAME = { geo: null, outer: null, inner: null, n: 26, warm: null };
function efcMolotovFlameMats() {
  const F = EFC_MOLOTOV_FLAME;
  if (!F.geo && typeof THREE !== 'undefined') {
    F.geo = new THREE.ConeGeometry(1, 1, 5, 1, true); F.geo.translate(0, 0.5, 0);
    const mat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: true });
    F.outer = mat(0xff5a12, 0.75); F.inner = mat(0xffc040, 0.8);
  }
  return F;
}
function efcMolotovRagFlame(s = 1) {
  const F = efcMolotovFlameMats(); if (!F.geo) return null;
  const g = new THREE.Group(); g.name = 'molotov rag flame';
  g.position.set(0.018 * s, 0.148 * s, 0);
  const ph = Math.random() * TAU;
  for (const [mat, sx, sy] of [[F.outer, 0.018, 0.068], [F.inner, 0.01, 0.042]]) {
    const m = new THREE.Mesh(F.geo, mat); m.frustumCulled = false; m.renderOrder = 4;
    m.scale.set(sx * s, sy * s, sx * s);
    m.userData = { sx: sx * s, sy: sy * s, ph };
    g.add(m);
  }
  g.userData.s = s; g.userData.ph = ph;
  return g;
}
function efcMolotovRagFlameStep(rf, t) {
  if (!rf || !rf.visible) return;
  for (let i = 0; i < rf.children.length; i++) {
    const m = rf.children[i], u = m.userData, fl = 0.8 + 0.25 * Math.sin(t * 14 + u.ph + i) + 0.12 * Math.sin(t * 27 + u.ph * 1.9);
    m.scale.set(u.sx * (0.9 + 0.15 * fl), Math.max(0.005, u.sy * fl), u.sx * (0.9 + 0.15 * fl));
    m.rotation.set(0.14 * Math.sin(t * 11 + u.ph), t * 2.1 + u.ph, 0.16 * Math.cos(t * 9.5 + u.ph));
  }
}
const efcMolotovModelBase = buildGrenadeModel;
buildGrenadeModel = function (M, type = 'frag') { // eslint-disable-line no-func-assign
  if (type !== 'molotov') return efcMolotovModelBase(M, type);
  const g = efcMolotovBottle(new THREE.Group());
  if (g.userData.ragFlame) g.userData.ragFlame.visible = false; // lit on pull (efcMolotovTick)
  g.userData.spoon = new THREE.Object3D(); g.userData.spoon.visible = false; g.userData.ring = new THREE.Object3D(); g.add(g.userData.ring); // (no spoon, no ring)
  return g;
};
// no spoon flies off a bottle (the rig resets the spoon's visibility at every pull)
const efcMolotovSpoonBase = vmSpoon;
vmSpoon = function () { if (PL.nadeType === 'molotov') return; efcMolotovSpoonBase(); }; // eslint-disable-line no-func-assign
// in flight: the engine's grenade group, its body and cap swapped for the bottle
const efcMolotovSpawnBase = spawnNade;
spawnNade = function (owner, p, v, fuse, type = 'frag') { // eslint-disable-line no-func-assign
  efcMolotovSpawnBase(owner, p, v, fuse, type);
  if (type !== 'molotov') return;
  const n = NADES[NADES.length - 1]; if (!n || n.type !== 'molotov') return;
  n.mesh.clear(); efcMolotovBottle(n.mesh, 0.85);
};
// it breaks on its first impact: ground, wall, prop or body (the burst follows at the end of the same update)
const efcMolotovHitBase = nadeHit;
nadeHit = function (n, nx, ny, nz, soft, wall) { // eslint-disable-line no-func-assign
  if (n && n.type === 'molotov') { n.fuse = 0; n.v.multiplyScalar(0.2); return 0; }
  return efcMolotovHitBase(n, nx, ny, nz, soft, wall);
};
const efcMolotovBurstBase = nadeBurst;
nadeBurst = function (type, p, owner, life) { // eslint-disable-line no-func-assign
  if (type === 'molotov') efcMolotovBurst(p, owner, life);
  else efcMolotovBurstBase(type, p, owner, life);
};

/* ---------- the fire ---------- */
/* Breaks the bottle at p: glass and a whoosh, then a burning pool on the ground below (none in water: it only splashes) */
function efcMolotovBurst(p, owner, life) {
  const ws = typeof waterSurfaceAt === 'function' ? waterSurfaceAt(p.x, p.z) : null;
  if (typeof sfxPropBreak === 'function') sfxPropBreak(p, 'glass');
  if (ws !== null && p.y < ws + 0.3) { if (typeof waterBlastFx === 'function') waterBlastFx(p, 0.3); return null; }
  const g = groundHeight(p.x, p.z, p.y + 0.3), c = new V3(p.x, Math.min(p.y, Math.max(g, p.y - 4)), p.z);
  const f = { p: c, t: 0, owner: owner || null, life, dmgT: 0, fxT: 0, lightT: 0, crkT: 0.15, snd: null };
  EFC_MOLOTOV.fires.push(f);
  if (typeof scene !== 'undefined' && scene) f.g = efcMolotovFlames(f);
  if (typeof sfxSmokePop === 'function' && !sfxHas('lx_fire_burst')) sfxSmokePop(c);
  efcMolotovWhoosh(c);
  f.snd = efcMolotovLoopStart(c, false);
  if (typeof FX !== 'undefined' && FX) {
    for (let i = 0; i < 26; i++) { const a = rand(0, TAU), s = rand(1, 4.5); FX.add.spawn(c.x, c.y + 0.3, c.z, Math.cos(a) * s, rand(1, 3.5), Math.sin(a) * s, rand(0.3, 0.6), rand(0.5, 0.9), rand(1.4, 2.2), 1.7, rand(0.55, 0.85), 0.15, 0.55, 0, -1.5, 2.4, rand(-2, 2)); }
    for (let i = 0; i < 10; i++) FX.add.spawn(c.x, c.y + 0.2, c.z, rand(-5, 5), rand(2, 7), rand(-5, 5), rand(0.5, 1.1), 0.05, 0.015, 4, 1.6, 0.4, 1, 0.3, 14, 0.4); // glass and burning droplets
    if (FX.scorch) FX.scorch.add(new V3(c.x, c.y + 0.01, c.z), new V3(0, 1, 0), 0.75);
  }
  if (typeof flashLight === 'function') flashLight(new V3(c.x, c.y + 1, c.z), 9, 16, 0.5, 0xff8a30);
  if (owner && typeof soundEvents !== 'undefined') { soundEvents.push({ pos: c.clone(), team: owner.team, squad: owner.squad, who: owner, t: MATCH.time, loud: true }); while (soundEvents.length > 60) soundEvents.shift(); }
  efcEmit('molotov:burst', c.clone(), owner);
  return f;
}
/* Positional fire sounds: the recorded-style takes of the loya_field pack (S83), or synthesized (AU.noise, auOut, nz) until it is decoded */
function efcMolotovWhoosh(pos) {
  EFC_MOLOTOV.sndStats.whoosh++;
  if (typeof AU === 'undefined' || !AU.ready || !AU.ctx || !AU.noise) return;
  const o = auOut(pos, 0.35, 0.9, 1.0, 5), t = AU.ctx.currentTime + 0.005;
  if (sfxPlay('lx_fire_burst', o, t, { gain: 0.6, rate: rand(0.95, 1.05) })) return;
  nz(o, t, 0.55, 'lowpass', 900, 180, 1.1, 0.75, 0.03);
  nz(o, t, 0.42, 'bandpass', 1800, 520, 1.5, 0.42, 0.02);
}
function efcMolotovLoopStart(pos, rag) {
  if (typeof AU === 'undefined' || !AU.ready || !AU.ctx || !AU.noise) return null;
  const ctx = AU.ctx, t = ctx.currentTime;
  const take = rag ? null : sfxPick('lx_fire_loop');
  const src = ctx.createBufferSource(); src.buffer = take ? take.b : AU.noise; src.loop = true;
  if (take) { src.loopStart = take.o; src.loopEnd = take.o + take.d; }
  const out = ctx.createGain(); out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(rag ? 0.12 : take ? 0.75 : 0.42, t + (rag ? 0.08 : 0.18));
  const dest = auOut(rag ? null : pos, rag ? 0 : 0.25, 1, 1.15, 4.5);
  const nodes = [src, out, dest];
  if (rag) {
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 2.6;
    src.connect(bp); bp.connect(out); nodes.push(bp);
  } else if (take) src.connect(out);
  else {
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 360; lp.Q.value = 0.9;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 2.4;
    const gHi = ctx.createGain(); gHi.gain.value = 0.35;
    src.connect(lp); lp.connect(out);
    src.connect(bp); bp.connect(gHi); gHi.connect(out);
    nodes.push(lp, bp, gHi);
  }
  out.connect(dest);
  src.start(t, take ? take.o + Math.random() * take.d : Math.random() * 1.5);
  EFC_MOLOTOV.sndStats.started++;
  return { src, out, nodes, stopped: false };
}
function efcMolotovLoopStop(snd) {
  if (!snd || snd.stopped) return;
  snd.stopped = true;
  EFC_MOLOTOV.sndStats.stopped++;
  try {
    const ctx = AU.ctx, t = ctx.currentTime;
    snd.out.gain.cancelScheduledValues(t);
    snd.out.gain.setValueAtTime(Math.max(0.0001, snd.out.gain.value || 0.0001), t);
    snd.out.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    snd.src.stop(t + 0.14);
  } catch (e) { /* already stopped */ }
  setTimeout(() => { for (const n of snd.nodes) { try { n.disconnect(); } catch (e) { /* ignore */ } } }, 220);
}
function efcMolotovRagSound(on) {
  if (on) {
    if (!EFC_MOLOTOV.ragSnd || EFC_MOLOTOV.ragSnd.stopped) EFC_MOLOTOV.ragSnd = efcMolotovLoopStart(null, true);
  } else if (EFC_MOLOTOV.ragSnd) {
    efcMolotovLoopStop(EFC_MOLOTOV.ragSnd); EFC_MOLOTOV.ragSnd = null;
  }
}
function efcMolotovStopLoops() {
  efcMolotovRagSound(false);
  for (const f of EFC_MOLOTOV.fires) if (f.snd) { efcMolotovLoopStop(f.snd); f.snd = null; }
}
/* Pre-warm shared flame materials inside the scene at raid start so the first throw compiles zero new WebGL programs */
function efcMolotovWarm() {
  const F = efcMolotovFlameMats();
  if (!F.geo || typeof scene === 'undefined' || !scene) return;
  if (F.warm && F.warm.parent === scene) return;
  const g = new THREE.Group(); g.name = 'molotov flame warm'; g.position.set(0, -100, 0); g.scale.setScalar(0.001);
  for (const mat of [F.outer, F.inner]) { const m = new THREE.Mesh(F.geo, mat); m.frustumCulled = false; g.add(m); }
  F.warm = g; scene.add(g);
}
/* Low-poly flames (the art style: flat colours, few faces): a ring of orange cones with yellow cores over the pool, each flickering on its
   own phase; one shared geometry and two shared additive materials */
function efcMolotovFlames(f) {
  const F = efcMolotovFlameMats();
  const g = new THREE.Group(); g.position.copy(f.p); g.name = 'molotov fire';
  for (let i = 0; i < F.n; i++) {
    const a = (i / F.n) * TAU * 2.4 + rand(-0.3, 0.3), r = Math.sqrt((i + 0.5) / F.n) * 0.88; // a spiral fills the disc
    for (const inner of [false, true]) {
      const m = new THREE.Mesh(F.geo, inner ? F.inner : F.outer); m.frustumCulled = false; m.renderOrder = 4;
      m.userData = { x: Math.cos(a) * r, z: Math.sin(a) * r, ph: rand(0, TAU), w: rand(7, 12), h: rand(0.55, 1.1) * (inner ? 0.55 : 1) * (1.15 - 0.5 * r), s: rand(0.2, 0.34) * (inner ? 0.55 : 1), tl: rand(-0.25, 0.25) };
      g.add(m);
    }
  }
  scene.add(g); return g;
}
function efcMolotovFlamesStep(f, R) {
  if (!f.g) return;
  const k = R / EFC_MOLOTOV.r, t = f.t;
  for (const m of f.g.children) {
    const u = m.userData, fl = 0.75 + 0.25 * Math.sin(t * u.w + u.ph) + 0.12 * Math.sin(t * u.w * 2.3 + u.ph * 1.7);
    m.position.set(u.x * R, 0.02, u.z * R); m.scale.set(u.s * (0.6 + 0.4 * k), Math.max(0.01, u.h * fl * (0.4 + 0.6 * k)), u.s * (0.6 + 0.4 * k));
    m.rotation.set(u.tl + 0.12 * Math.sin(t * 3.1 + u.ph), t * 0.8 + u.ph, 0.12 * Math.cos(t * 2.7 + u.ph));
  }
}
function efcMolotovFlamesDrop(f) { if (f.g) { scene.remove(f.g); f.g = null; } }
/* Radius of a fire now: spreads in EFC_MOLOTOV.grow s, shrinks over its last 1.5 s */
function efcMolotovR(f) {
  const K = EFC_MOLOTOV;
  return K.r * Math.min(1, f.t / K.grow) * (1 - 0.6 * Math.min(1, Math.max(0, f.t - (K.life - 1.5)) / 1.5));
}
/* True when soldier e stands in fire f */
function efcMolotovIn(f, e) {
  const R = efcMolotovR(f), dx = e.pos.x - f.p.x, dz = e.pos.z - f.p.z, dy = e.pos.y - f.p.y;
  return R > 0.3 && dx * dx + dz * dz < R * R && dy > -0.6 && dy < EFC_MOLOTOV.high;
}
const _efcMolDir = new V3(0, 1, 0);
/* Every logic step (spliced after updateSmokes in the game loop): flames, smoke and flicker, and the burn damage */
function efcMolotovTick(dt) {
  const K = EFC_MOLOTOV, live = typeof MATCH !== 'undefined' && (MATCH.state === 'playing' || MATCH.state === 'paused');
  const nowT = typeof MATCH !== 'undefined' ? MATCH.time : 0;
  // lit rag on held bottle (visible from pull until thrown/dead) and quiet crackle loop
  const heldOn = !!(live && MATCH.state === 'playing' && typeof PL !== 'undefined' && PL.ent && PL.ent.alive && PL.nadeType === 'molotov' && PL.nadeState && !PL.nadeThrown);
  const heldModel = typeof NADE_RIG !== 'undefined' && NADE_RIG.models && NADE_RIG.models.molotov;
  if (heldModel && heldModel.userData.ragFlame) {
    heldModel.userData.ragFlame.visible = heldOn;
    if (heldOn) efcMolotovRagFlameStep(heldModel.userData.ragFlame, nowT);
  }
  efcMolotovRagSound(heldOn && (PL.nadeState === 'pull' || PL.nadeState === 'cook'));
  // lit rag on flying bottles
  if (typeof NADES !== 'undefined') {
    for (const n of NADES) if (n && n.type === 'molotov' && n.mesh && n.mesh.userData.ragFlame) {
      n.mesh.userData.ragFlame.visible = true;
      efcMolotovRagFlameStep(n.mesh.userData.ragFlame, nowT);
    }
  }
  for (let i = K.fires.length - 1; i >= 0; i--) {
    const f = K.fires[i]; f.t += dt;
    if (f.t > K.life || !live) { if (f.snd) { efcMolotovLoopStop(f.snd); f.snd = null; } efcMolotovFlamesDrop(f); K.fires.splice(i, 1); continue; }
    const R = efcMolotovR(f);
    efcMolotovFlamesStep(f, R);
    if ((f.crkT -= dt) <= 0 && typeof AU !== 'undefined' && AU.ready && AU.ctx && AU.noise) {
      f.crkT = rand(0.14, 0.34);
      nz(auOut(f.p, 0.15, 0.25, 1.3, 3.5), AU.ctx.currentTime + 0.005, rand(0.03, 0.07), 'bandpass', rand(1600, 3400), rand(900, 2200), 3.0, rand(0.12, 0.28), 0.002);
    }
    // flames: additive glow tongues over the pool, a thin black smoke above
    if ((f.fxT -= dt) <= 0 && typeof FX !== 'undefined' && FX) {
      f.fxT = 0.04;
      // small rising sparks over the cones, denser towards the middle, and a low glow
      for (let j = 0; j < 3; j++) {
        const a = rand(0, TAU), r = Math.pow(Math.random(), 0.7) * R * 0.92, x = f.p.x + Math.cos(a) * r, z = f.p.z + Math.sin(a) * r, k = 1 - 0.5 * r / K.r;
        FX.add.spawn(x, f.p.y + 0.05, z, rand(-0.15, 0.15), rand(0.9, 2) * k, rand(-0.15, 0.15), rand(0.25, 0.55) * k, rand(0.18, 0.34) * k, 0.04, 1.9, rand(0.45, 0.85), 0.12, 0.6, 0, -1.6, 1.2, rand(-2, 2));
      }
      if (Math.random() < 0.5) { const a = rand(0, TAU), r = Math.random() * R * 0.6; FX.add.spawn(f.p.x + Math.cos(a) * r, f.p.y + 0.15, f.p.z + Math.sin(a) * r, 0, 0.3, 0, rand(0.4, 0.7), rand(0.7, 1.1), rand(0.9, 1.3), 1.2, 0.35, 0.06, 0.22, 0, 0, 0.5, 0); }
      if (Math.random() < 0.35) FX.smoke.spawn(f.p.x + rand(-0.5, 0.5) * R, f.p.y + 1.2, f.p.z + rand(-0.5, 0.5) * R, rand(-0.3, 0.3), rand(1.2, 2.2), rand(-0.3, 0.3), rand(2.2, 3.4), rand(0.6, 0.9), rand(2, 3), 0.12, 0.11, 0.1, 0.5, 0, -0.4, 0.6, rand(-0.4, 0.4));
    }
    if ((f.lightT -= dt) <= 0 && typeof flashLight === 'function') { f.lightT = 0.12; flashLight(new V3(f.p.x, f.p.y + 0.8, f.p.z), rand(3.5, 5) * (R / K.r), 9, 0.2, 0xff7a2a); }
    // damage: decided where the thrower is simulated (never for a remote thrower's fire)
    if (!live || MATCH.state !== 'playing' || (f.owner && f.owner.isRemote) || (f.dmgT -= dt) > 0) continue;
    f.dmgT = K.tick;
    const owner = f.owner || PL.ent;
    for (const e of entities) {
      if (!e.alive || e.off || !efcMolotovIn(f, e)) continue;
      if (e !== owner && typeof allied === 'function' && allied(e, owner)) continue;
      e.lastForce = { dir: _efcMolDir.clone(), mag: 1, lift: 1, part: 'body' }; // (a kill always has a force with lift: PERF-S50 freeze)
      if (!e.isPlayer) e.forceDecide = true; // a bot in the flames rethinks where to stand
      applyDamage(e, K.dps * K.tick, owner, 'Molotov', false, _efcMolDir.clone(), f.p, f.life);
    }
  }
}
const efcMolotovSmokesBase = updateSmokes;
updateSmokes = function (dt) { efcMolotovSmokesBase(dt); efcMolotovTick(dt); }; // eslint-disable-line no-func-assign
function efcMolotovClear() {
  efcMolotovStopLoops();
  for (const f of EFC_MOLOTOV.fires) efcMolotovFlamesDrop(f);
  EFC_MOLOTOV.fires.length = 0;
  const hm = typeof NADE_RIG !== 'undefined' && NADE_RIG.models && NADE_RIG.models.molotov;
  if (hm && hm.userData.ragFlame) hm.userData.ragFlame.visible = false;
}
efcOn('raid:begin', () => { efcMolotovClear(); efcMolotovWarm(); });
efcOn('raid:over', efcMolotovClear);
efcOn('match:left', efcMolotovClear);
efcOn('died', (v) => { if (typeof PL !== 'undefined' && v === PL.ent) efcMolotovStopLoops(); });

/* ---------- the free loadout carries one Molotov ---------- */
/* True when the raid kit is the free loadout (its weapon items are marked free: 22-efc-stash efcFreeKit) */
function efcMolotovFreeKit() {
  const s = typeof EFC !== 'undefined' && EFC.inv && EFC.inv.slots;
  return !!(s && ((s.primary && s.primary.free) || (s.sidearm && s.sidearm.free)));
}
const efcMolotovLoadoutBase = giveLoadout;
giveLoadout = function () { // eslint-disable-line no-func-assign
  efcMolotovLoadoutBase();
  if (efcRaidMode() && efcMolotovFreeKit()) { PL.nadeType = 'molotov'; PL.nades = EFC_MOLOTOV_FREE_KIT; }
};
efcProvide('molotov:fires', () => EFC_MOLOTOV.fires.map((f) => ({ x: f.p.x, y: f.p.y, z: f.p.z, t: f.t, r: efcMolotovR(f) })));
efcProvide('molotov:audio', () => ({
  fireLoops: EFC_MOLOTOV.fires.filter((f) => f.snd && !f.snd.stopped).length,
  ragLoop: !!(EFC_MOLOTOV.ragSnd && !EFC_MOLOTOV.ragSnd.stopped),
  ...EFC_MOLOTOV.sndStats,
}));

// HUD: a bottle-shaped pip, and no empty pip for the class's second grenade
(function efcMolotovCss() {
  if (typeof document === 'undefined' || document.getElementById('efcMolotovCss')) return;
  const st = document.createElement('style'); st.id = 'efcMolotovCss';
  st.textContent = '#nades i.molotov { width: calc(7 * var(--hu)); height: calc(13 * var(--hu)); border-radius: 2px 2px 3px 3px; }'
    + ' #nades i.molotov::before { left: 30%; width: 40%; } #nades i.molotov::after { display: none; } #nades i.molotov.off { display: none; }';
  document.head.appendChild(st);
})();
