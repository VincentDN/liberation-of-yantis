/* LoYa: the second core's side of a large battle (99zx; docs/loya/LARGE-BATTLES.md). Only in the worker (EFC_CORE2.worker): this script has booted
   there on the stand-in page (src/core2/page.js), and here it
   1. starts the same operation as the page, without building the picture (no shaders, no satellite view, no reflections),
   2. lets go of the pictures and shapes nobody looks at here (efcC2Strip: 430 MB of numbers become about 100),
   3. steps the raid until it has reached the page's own time, so pause and slow motion follow by themselves,
   4. sends every step what the page needs: where each soldier's bones are, and the calls that make a sound, a mark or a line of text. */
const EFC_C2W = { took: {}, ready: false, target: 0, asked: false, player: null, calls: [], in: [], depth: 0, look: '', stepMs: 0, steps: 0, chan: null, errs: 0 };

/* ---------- Coming up ---------- */
function efcC2WorkerRun(job) {
  const none = async () => {}, nothing = () => {};
  /* eslint-disable no-func-assign */
  const cls = hudCls, text = hudText; hudCls = (e, ...a) => e && cls(e, ...a); hudText = (e, ...a) => e && text(e, ...a);
  mapCompile = async () => { botArmForMap(); botArmPrebuild(); BOT_ARM.map = MAPL.id; };
  renderer.render = nothing; renderer.compile = nothing;
  gpuCompileScene = none; gpuDryWarm = none; mapEnvironment = none; buildSatelliteMap = none; waterProbes = none; warmupRender = nothing; shadowWarm = nothing;
  efcGunWarmOne = nothing; efcGunWarmLoad = none; efcRaidWarmRun = none; efcSoundWarm = none; efcStartWarm = none; efcLateWarm = none; // your hands and guns, seen from close by: 3 s of 12
  efcBattleMake = () => job.op;
  if (job.large) efcLargeSize = () => job.large; // how many stand there at once is the page's choice (99ze)
  efcRaidExtract = (...a) => { efcC2Call('efcRaidExtract', a); }; // the end of a raid is the page's
  updatePlayer = efcC2Puppet; // he is moved by the page
  /* eslint-enable no-func-assign */
  efcProvide('time:scale', () => 1); // slow motion: the page's time runs slower, and this follows it
  LOCK.fallback = true;
  const t0 = performance.now();
  const go = () => {
    if (MATCH.state !== 'menu' || UI.busy || EFC_BATTLE.opening) { if (performance.now() - t0 < 30000) setTimeout(go, 30); else efcC2Post({ k: 'failed', why: 'no menu' }); return; }
    EFC_C2W.took.menu = EFC_C2W.took.menu || Math.round(performance.now()); if (!EFC_LAZY.started) efcLazyStart('battle'); if (!efcC2Loaded() && performance.now() - t0 < 15000) { setTimeout(go, 30); return; }
    EFC_C2W.took.models = Math.round(performance.now());
    if (!job.op.battle) { EFC.loya.op = job.op; if (!efcCall('loya:start', { op: job.op, rebel: job.rebel })) efcC2Post({ k: 'failed', why: 'the raid did not start' }); return; }
    efcBattleStart(job.op.battle, job.op.size).then((ok) => { if (!ok) efcC2Post({ k: 'failed', why: 'the battle did not start' }); });
  };
  efcOn('ui:screen', (name) => { if (name === 'deploy' && !EFC_C2W.asked) { EFC_C2W.asked = true; setTimeout(efcC2Begin, 0); } });
  efcOn('ui:screen', (name) => { if (name !== 'deploy' && EFC_C2W.asked && !EFC_C2W.ready) efcC2Post({ k: 'failed', why: 'the map did not load' }); });
  go();
}
const efcC2Loaded = () => !self.CORE2_LOADS && !EFC_LAZY.pending;
function efcC2Begin() {
  const J = self.EFC_CORE2_JOB; if (J.apcs.some((k) => !EFC_VEH_APCS.includes(k)) && (J.late = (J.late || 0) + 1) < 200) { setTimeout(efcC2Begin, 50); return; } // a vehicle's model is still on its way
  try {
    EFC_C2W.took.map = Math.round(performance.now()); // ms since the worker began: menu, models, map, all
    if (J.odds) efcOddsApply(J.odds); // easier or harder numbers (99zzc)
    EFC_WARDEN_OUTFITS.splice(0, 99, ...J.outfits); EFC_VEH_APCS.splice(0, 99, ...J.apcs); EFC.cfg.lootSeed = J.op.seed; // the looks and vehicles the page has loaded
    efcC2StartSame(J.op.seed, () => startMatch());
    const print = efcC2Print(), s = efcC2Strip();
    efcC2Services(efcC2Wrap); EFC_CORE2.live = true; EFC_C2W.ready = true;
    EFC_C2W.took.all = Math.round(performance.now()); efcC2Post({ k: 'ready', took: EFC_C2W.took, n: entities.length, stripped: s, map: MAPL.id, print });
    efcC2Send();
  } catch (e) { efcC2Post({ k: 'failed', why: e.stack }); }
}
/* From everything the script keeps (CORE2_ALL, written by build.py): the numbers of every shape and picture. What reads them later finds nothing to draw */
function efcC2Strip() {
  const done = new Set(), st = self.CORE2_ALL(); let bytes = 0;
  const drop = (a) => { const o = a && (a.data && a.data.isInterleavedBuffer ? a.data : a); if (o && o.array && o.array.length > 60) { bytes += o.array.byteLength; o.array = new o.array.constructor(0); o.count = 0; } };
  while (st.length) {
    const v = st.pop(); if (!v || (typeof v !== 'object' && typeof v !== 'function') || done.has(v)) continue; done.add(v);
    if (ArrayBuffer.isView(v) || v instanceof ArrayBuffer || v === self) continue;
    if (v.isBufferGeometry) {
      try { if (!v.boundingSphere) v.computeBoundingSphere(); if (!v.boundingBox) v.computeBoundingBox(); } catch (e) { /* no positions */ }
      for (const a of Object.values(v.attributes)) drop(a); drop(v.index); for (const a of Object.values(v.morphAttributes || {}).flat()) drop(a);
      continue;
    }
    if (v.isTexture) { const im = v.image; if (im && im.data && im.data.length > 64) { bytes += im.data.byteLength; v.image = { width: 1, height: 1, data: new im.data.constructor(4) }; } continue; }
    if (v instanceof Map) { st.push(...v.values(), ...v.keys()); continue; }
    if (v instanceof Set) { st.push(...v); continue; }
    for (const p of Object.keys(v)) { let x; try { x = v[p]; } catch (e) { continue; } if (x && (typeof x === 'object' || typeof x === 'function')) st.push(x); }
  }
  return Math.round(bytes / 1048576);
}

/* ---------- Calls the page makes instead ---------- */
function efcC2Post(m, move) { postMessage(m, move || []); }
function efcC2Call(name, a) { EFC_C2W.calls.push([name, a.map((x) => efcC2Pack(x))]); }
/* `also`: runs here too (it changes something both sides keep); otherwise it is only a sound or a picture and runs on the page alone */
function efcC2Out(name, also) {
  const f = self[name]; if (typeof f !== 'function') { console.error('[efc] core2: no function ' + name); return; }
  const loud = EFC_C2_LOUD.test(name), mine = EFC_C2_MINE.test(name);
  self[name] = function (...a) {
    const W = EFC_C2W, top = (!W.depth || loud) && !(W.mine && mine) && !W.still; let h;
    if (top && !(W.nade && name === 'explode')) { efcC2Call(name, a); if (!also && EFC_C2_GIVES.test(name)) { h = { efcC2N: ++efcC2HandleN }; W.calls[W.calls.length - 1][2] = h.efcC2N; } }
    if (!also) return h;
    W.depth++; try { return f.apply(this, a); } finally { W.depth--; }
  };
}
const EFC_C2_GIVES = /^sfxEmitter$|SoundStart$/; // these give back something that is used later
const EFC_C2_SFX_OWN = /^sfx(Tick|Gate|Pack|Fetch|Decode\w*|Lead|Load|Eager|Wake\w*|Sleep|Ready|Unload|Boot\w*|Has|Pick|VerbSetup|\w+Id|IR)$/;
const EFC_C2_PICTURE = `impactFx bodyDustFx bloodFx muzzleWorldFx shockRing explosionFx propHitFx propBreakFx stepSplashFx waterSplashFx waterBlastFx
  flashLight hudMsg xpPopup hitFeedback addKillfeed slideDust efcGoreBurst efcBanterSound efcShieldBashed efcNmShow efcVehThump efcRpgBang efcAbThump efcCutFx
  efcRtoNoise efcObjDraw efcAmbObjectives efcEscPaint`.split(/\s+/);
const EFC_C2_BOTH = 'efcCvBlow makeBot soldierLook setSoldierGun smokeStart spawnNade explode propShotLocal efcVehMake efcVehRemove efcVehKill efcMineAdd efcMineDrop efcPrepWall efcPrepWallGrow'.split(' ');
const EFC_C2_LOUD = /^(hitFeedback|addKillfeed|xpPopup|hudMsg|makeBot|soldierLook|setSoldierGun|explode|efcVeh(Make|Remove|Kill)|efcMine(Add|Drop))$/; // the page cannot know these from the call they happen in
const EFC_C2_MINE = /^(impactFx|bloodFx|sfxFlesh|sfxImpact|sfxWhiz|sfxProp|propHitFx|propShotLocal|sfxRic\w*)$/; // your own bullet: the page has drawn it already
function efcC2Wrap() {
  for (const n of Object.getOwnPropertyNames(self)) if (/^sfx[A-Z]/.test(n) && typeof self[n] === 'function' && !EFC_C2_SFX_OWN.test(n)) efcC2Out(n, false);
  for (const n of EFC_C2_PICTURE) efcC2Out(n, false);
  for (const n of EFC_C2_BOTH) efcC2Out(n, true);
  for (const k in FX) for (const m of ['spawn', 'add']) { // smoke, sparks and holes that a piece of the raid draws itself
    const own = FX[k] && FX[k][m]; if (typeof own !== 'function' || FX[k].isObject3D) continue; const name = `FX.${k}.${m}`, mine = k === 'tracers';
    FX[k][m] = (...a) => { const W = EFC_C2W; if (!(mine ? W.mine : W.depth || W.mine)) efcC2Call(name, a); };
  }
  efcC2ThingsWatch(EFC_C2W); efcC2Listen((ev) => (EFC.hooks[ev] || []).some((f) => EFC_C2_PAGE.test(f.efcSrc)));
  /* eslint-disable no-func-assign */
  const hurt = applyDamage, burst = nadeBurst, all = efcNetToAll, one = efcNetTo, rays = rayEntities, smokes = updateSmokes;
  updateSmokes = function (dt) { EFC_C2W.depth++; try { smokes(dt); } finally { EFC_C2W.depth--; } }; // smoke and fire burn on both sides
  const say = efcBanterSay; efcBanterSay = function (...a) { const ok = say(...a); if (ok) efcC2Call('efcBanterSay', a); return ok; }; // who may speak again is kept here
  applyDamage = function (v, ...a) { if (v === PL.ent) { if (!EFC_C2W.depth) efcC2Call('applyDamage', [v, ...a]); return undefined; } return hurt(v, ...a); }; // your wounds are the page's; a blast wounds you there by itself
  nadeBurst = function (...a) { const W = EFC_C2W; W.depth++; W.nade = true; try { burst(...a); } finally { W.depth--; W.nade = false; } }; // every grenade flies on both sides, so it bursts on both
  const kill = killEnt; killEnt = function (v, ...a) { const r = kill(v, ...a); if (v && !v.isPlayer) { efcC2Call('dead', [v]); EFC_LGORE.q.length = 0; } return r; }; // the blood under him is the page's
  const give = efcInvAdd; efcInvAdd = function (inv, it, ...a) { const r = give(inv, it, ...a); if (r && inv === EFC.inv) efcC2Call('gift', [{ id: it.id, n: it.n }]); return r; }; // a sapper hands you a mine
  efcNetToAll = function (k, d) { all(k, d); efcC2Post({ k: 'net', t: MATCH.time, n: k, d }); };
  efcNetTo = function (id, k, d) { one(id, k, d); efcC2Post({ k: 'net', t: MATCH.time, n: k, d }); };
  rayEntities = function (...a) { return EFC_C2W.ray === undefined ? rays(...a) : EFC_C2W.ray; };
  /* eslint-enable no-func-assign */
}

/* ---------- The player, as the page has him ---------- */
function efcC2Puppet() {
  const P = EFC_C2W.player, e = PL.ent; if (!P) return;
  e.pos.fromArray(P.pos); e.vel.fromArray(P.vel); PL.yaw = e.yaw = P.yaw; PL.pitch = e.pitch = P.pitch;
  Object.assign(e, P.e); Object.assign(PL, P.pl);
  camera.position.fromArray(P.cam); camera.quaternion.fromArray(P.camQ); if (camera.fov !== P.fov) { camera.fov = P.fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld();
  for (const i of P.guns) { const b = entities[i]; if (b && b.efcAlly && b.efcAlly.loss) b.efcAlly.loss.gun = true; } // a dead friend's gun, taken
  EFC_CACHE.had = P.cache; P.open.forEach((id) => { const c = EFC_CARGO.crates.find((q) => q.id === id); if (c) c.open = true; }); Object.assign(EFC_DEV, P.dev); // the developer menu's switches
}

/* ---------- A step ---------- */
function efcC2Take(m) {
  const W = EFC_C2W;
  if (m.k === 't') { W.target = m.t; W.player = m.p; for (const c of m.calls || []) W.in.push(c); if (m.hold !== undefined) W.hold = m.hold; }
  if (W.ready && !W.busy) { W.busy = true; W.chan.postMessage(0); }
}
function efcC2Steps() {
  const W = EFC_C2W; W.busy = false; if (MATCH.state !== 'playing') return;
  for (const c of W.in.splice(0)) efcC2Run(c);
  if (MATCH.time + 1e-4 >= W.target) return;
  const t0 = performance.now(), late = W.target - MATCH.time;
  matchTick(Math.min(0.05, late > 0.2 ? 0.05 : EFC_CORE2.step), true);
  W.stepMs = performance.now() - t0; W.steps++;
  efcC2Send();
  if (MATCH.time + 1e-4 < W.target) { W.busy = true; W.chan.postMessage(0); }
}
/* What the page asks for */
function efcC2Run([name, a]) {
  const f = EFC_C2_ASK[name] || self[name]; if (typeof f !== 'function') { console.error('[efc] core2: the page asked for ' + name); return; }
  try { f(...a.map(efcC2Open)); } catch (e) { console.error('[efc] core2: ' + name, e); }
}
const EFC_C2_ASK = {
  event: (ev, a) => efcC2Heard(ev, a),
  net: (k, d) => efcNetRun(EFC.netHost, k, d, efcMyId()),
  /* Your bullet: whom it hit was settled on your screen, where you aimed at him; what it does to him, to a vehicle or a wall is settled here */
  ray: (o, dir, def, mul, hit) => {
    const W = EFC_C2W, eh = hit && hit.ent && hit.ent.alive ? hit : null; W.mine = true; W.ray = eh;
    try { fireRay(PL.ent, o, dir, def, null, false, mul); } finally { W.mine = false; W.ray = undefined; }
  },
  /* You have taken the launcher from a crate: what that sets off (the column) is theirs, the word about it you have had */
  crate: (i) => { const W = EFC_C2W, C = EFC_RPG.crates[i]; if (!C || C.used) return; C.open = C.used = true; W.still = true; try { if (C.onTake) C.onTake(C); } finally { W.still = false; } },
  /* You have caught one from behind: he stops, and the stab that follows is a silent one (10-efc-raid-takedown.js) */
  stab: (t) => { if (!t || !t.alive) return; efcTakedownFilterOn(); t.efcTakedownT = MATCH.time; t.vel.set(0, 0, 0); t.path = t.goal = null; t.decideT = Math.max(t.decideT || 0, 1.5); },
  sound: (s) => { soundEvents.push({ ...s, who: PL.ent, t: MATCH.time }); while (soundEvents.length > 60) soundEvents.shift(); },
};
/* Every soldier in the field, or lying there: one block of numbers, given away with the message */
function efcC2Send() {
  const W = EFC_C2W, L = entities.filter((e) => !e.isPlayer && !e.off && (e.alive || (e.model.rag && e.model.root.visible))), F = new Float32Array(L.length * EFC_C2_MAN), f = EFC_C2_F; let o = 0;
  for (const e of L) {
    const M = e.model, g = M.gun;
    F[o] = entities.indexOf(e); F[o + 1] = (e.alive ? f.alive : 0) | (M.root.visible ? f.seen : 0) | (g && g.visible ? f.gun : 0) | (e.sprinting ? f.sprint : 0) | (e.efcDowned ? f.downed : 0) | (e.adsActive ? f.ads : 0) | (M.rag ? f.rag : 0) | ((e.visible && e.target === PL.ent) || (e.aw && (e.aw.get(PL.ent) || 0) >= 1) ? f.aware : 0) | (efcLostAlerted(e, MATCH.time) ? f.alert : 0);
    F[o + 2] = e.pos.x; F[o + 3] = e.pos.y; F[o + 4] = e.pos.z; F[o + 5] = e.yaw; F[o + 6] = e.pitch || 0; F[o + 7] = e.health; F[o + 8] = e.crouchAmt || 0;
    F[o + 9] = e.vel.x; F[o + 10] = e.vel.y; F[o + 11] = e.vel.z; F[o + 12] = M.root.position.y; F[o + 13] = e.leanX || 0; F[o + 14] = e.lastShotT;
    let p = o + EFC_C2_HEAD;
    if (g) { g.position.toArray(F, p); g.quaternion.toArray(F, p + 3); } p += 7;
    for (let i = 0; i < EFC_CORE2.J; i++, p += 3) M.J[i].toArray(F, p);
    for (let i = 0; i < EFC_CORE2.B; i++, p += 7) { const b = M.bones[i]; if (b) { b.position.toArray(F, p); b.quaternion.toArray(F, p + 3); } }
    o += EFC_C2_MAN;
  }
  const C = efcC2Cars(), T = efcC2Things(W); efcC2Facts(W, 8); efcC2Spots(W); if (W.steps % 3 === 0) efcC2State(W);
  const calls = W.calls; W.calls = [];
  efcC2Post({ k: 's', t: MATCH.time, F, C, T, n: entities.length, calls, ms: W.stepMs }, [F.buffer, C.buffer, T.buffer]);
}

if (EFC_CORE2.worker) {
  const c = new MessageChannel(); c.port1.onmessage = efcC2Steps; EFC_C2W.chan = c.port2;
  self.EFC_CORE2_TAKE = efcC2Take;
  efcC2Filter(false);
  const log = console.error; console.error = (...a) => { if (EFC_C2W.errs++ < 40) efcC2Post({ k: 'err', t: a.map((x) => (x && x.stack) || x).join(' ').slice(0, 600) }); log(...a); };
  efcOn('ui:ready', () => setTimeout(() => efcC2WorkerRun(self.EFC_CORE2_JOB), 0));
}
