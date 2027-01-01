/* LoYa: the page's side of a battle on the second core (99zx, 99zy). The page plays you: moving, aiming, your own rays, the picture, the sound, the
   HUD. Everybody else is drawn from what the worker sends, a step behind and blended between two steps. */
const EFC_C2P = { w: null, ready: null, done: null, op: null, snaps: [], calls: [], out: [], ms: 0, late: 0, stats: { steps: 0, stall: 0, bytes: 0 }, delay: 0.05, fail: '' };

/* ---------- Coming up: with the map, behind the loading screen ---------- */
/* These stay on one core: a walk through a town unarmed and the first raid with its intro are about you and a handful of men, watched every moment */
function efcC2Alone(op) { return !!(op.scout || efcCall('intro:active')); }
function efcC2For(op) { return op.battle ? EFC_CORE2.on : op.large ? EFC_CORE2.on || EFC_CORE2.all : EFC_CORE2.all && !efcC2Alone(op); }
function efcC2Job(op, rebel) { return { op: structuredClone(op), large: op.large ? { ...efcLargeSize(op) } : null, rebel: structuredClone(rebel || op.rebel || null), outfits: EFC_WARDEN_OUTFITS.slice(), apcs: EFC_VEH_APCS.slice(), odds: Settings.efcOdds }; }
/* A worker on its way with a job: { w, job, t0, info: what it said when it was ready, ready: that as a promise, done } */
function efcC2Make(job) {
  const q = (s) => [...document.querySelectorAll(s)]; let store = {}; try { store = { ...localStorage }; } catch (e) { /* storage blocked */ }
  for (const k in store) if (/(^|:)dc_settings$/.test(k)) { try { store[k] = JSON.stringify({ ...JSON.parse(store[k]), quality: 'low', dynres: false }); } catch (e) { delete store[k]; } }
  const metas = {}, texts = {}; for (const m of q('meta[name]')) metas[m.name] = m.content; for (const s of q('script[type="application/json"][id]')) texts[s.id] = s.textContent;
  const C = { w: new Worker(metas['efc-core2']), job, info: null, t0: performance.now() }; C.ready = new Promise((r) => { C.done = r; });
  C.w.postMessage({ scripts: q('script[src]').map((s) => s.src).filter((s) => /\/(tex\/(socle|socle-ui|three|partisan)|game\/game)\.\w+\.js/.test(s)), metas, texts, store, base: document.baseURI, core2: job });
  return C;
}
function efcC2Start(op, rebel) {
  const P = EFC_C2P, job = efcC2Job(op, rebel), C = efcC2AheadTake(job) || efcC2Make(job); efcC2Stop(); P.fail = ''; P.errs = null; P.askT = P.askAt = 0;
  EFC.cfg.lootSeed = op.seed; // what is in the crates
  Object.assign(P, { op, w: C.w, job: C.job, ready: C.ready, done: C.done, info: C.info });
  C.w.onerror = (e) => efcC2Fail(e.message || 'worker'); C.w.onmessage = (e) => efcC2Got(e.data, C.t0);
  for (const m of C.held || []) efcC2Got(m, C.t0);
}
/* The same battle again: its worker comes up while you read the summary. It takes as long as the first time (it is a page of its own, with the map to build),
   and the map on this side is still there: without it "Fight again" was a wait of ten seconds and more for the worker alone */
const EFC_C2_AHEAD = { off: false, wait: 1500, C: null, op: null, timer: 0, used: 0 };
function efcC2Ahead() {
  const A = EFC_C2_AHEAD, was = EFC_BATTLE.op; efcC2AheadDrop();
  if (A.off || !was || !EFC_CORE2.on || !EFC_C2P.w || EFC_C2P.fail) return;
  A.timer = setTimeout(() => {
    if (EFC_BATTLE.op !== was || !EFC_SUM.s) return;
    const op = efcBattleMake(was.battle, was.size), C = efcC2Make(efcC2Job(op)); A.op = op; A.C = C; C.held = [];
    C.w.onerror = () => { if (A.C === C) efcC2AheadDrop(); }; C.w.onmessage = (e) => { if (e.data.k === 'failed' || e.data.err) C.w.onerror(); else C.held.push(e.data); };
  }, A.wait);
}
function efcC2AheadDrop() { const A = EFC_C2_AHEAD; clearTimeout(A.timer); if (A.C) A.C.w.terminate(); A.C = A.op = null; }
/* It is the right one when it was given the very same job (but for the looks loaded since: startMatch goes by the job's own) */
function efcC2AheadTake(job) {
  const A = EFC_C2_AHEAD, C = A.C, key = (j) => JSON.stringify([j.op, j.large, j.rebel]); if (!C) return null;
  if (key(C.job) !== key(job)) { efcC2AheadDrop(); return null; }
  A.C = A.op = null; A.used++; return C;
}
function efcC2Stop() { const P = EFC_C2P; if (P.w) { P.w.onmessage = P.w.onerror = null; P.w.terminate(); } if (P.done) P.done(false); Object.assign(P, { w: null, done: null, op: null, info: null, snaps: [], calls: [], out: [] }); EFC_CORE2.live = false; efcC2Handles.clear(); for (const n of [...EFC_C2_HERE.keys()]) efcC2ThingGone(n); delete EFC.cfg.lootSeed; }
function efcC2Fail(why) { const P = EFC_C2P, live = EFC_CORE2.live; if (!live) EFC_LARGE.op = null; P.fail = String(why); console.warn('[efc] second core: ' + P.fail); efcC2Stop(); if (live) efcBattleTaken(); }
function efcC2Got(m, t0) {
  const P = EFC_C2P;
  if (m.k === 's') { P.snaps.push(m); P.ms = m.ms; P.askT = 0; P.stats.steps++; for (const c of m.calls) P.calls.push([m.t, c]); if (P.snaps.length > 12) P.snaps.shift(); }
  else if (m.k === 'net') P.calls.push([m.t, ['net', [m.n, m.d]]]);
  else if (m.k === 'ready') { P.info = { ...m, ms: Math.round(performance.now() - t0) }; if (P.done) P.done(true); }
  else if (m.k === 'failed') efcC2Fail(m.why);
  else if (m.k === 'err') { (P.errs || (P.errs = [])).push(m.t); if (P.errs.length < 20) console.warn('[efc] second core: ' + m.t); }
  else if (m.err) efcC2Fail(m.err);
}
if (!EFC_CORE2.worker) {
  const make = efcBattleMake; // eslint-disable-next-line no-func-assign
  efcBattleMake = function (id, size) { const o = EFC_C2_AHEAD.op; return o && o.battle === id && o.size === size && EFC_CORE2.on ? o : make(id, size); };
  efcOn('raid:over', efcC2Ahead);
  efcOn('ui:screen', () => { if (MATCH.state === 'menu' && !EFC_BATTLE.on && !EFC_BATTLE.again && !EFC_BATTLE.opening) efcC2AheadDrop(); }); // another way out than "Fight again"
  efcOn('loya:raidStart', (e) => { if (EFC_C2P.w) efcC2Stop(); if (e && e.op && efcC2For(e.op)) efcC2Start(e.op, e.rebel); }); // (one left over from an operation that never began has another raid in it)
  efcOn('ui:screen', (name) => { const P = EFC_C2P; if (name === 'deploy') P.deploy = P.w; else if (MATCH.state === 'menu' && P.w && P.deploy === P.w) efcC2Stop(); }); // back at the menus
}

/* ---------- In step ---------- */
/* The map is up on the page: it waits for the worker, then both start the same raid (efcC2StartSame) and the page hands the others over */
/* eslint-disable no-func-assign */
if (!EFC_CORE2.worker) {
  const ensure = mapEnsure, start = startMatch;
  mapEnsure = async function (...a) { // (not mapCompile: a second battle on the same map builds nothing)
    const r = await ensure(...a), P = EFC_C2P;
    if (P.w && !P.info) { // (the clock stops with the wait: left running, it would end the second core in the middle of the battle)
      let late; await Promise.race([P.ready, new Promise((go) => { late = setTimeout(() => { efcC2Fail('it took too long'); go(); }, EFC_CORE2.wait); })]); clearTimeout(late);
    }
    return r;
  };
  startMatch = function (...a) {
    const P = EFC_C2P; if (!P.w || !P.info || !P.op) return start(...a);
    const own = [EFC_WARDEN_OUTFITS, EFC_VEH_APCS].map((L) => [L, L.slice()]); EFC_WARDEN_OUTFITS.splice(0, 99, ...P.job.outfits); EFC_VEH_APCS.splice(0, 99, ...P.job.apcs); // a model that came in since is for the next battle
    try { efcC2StartSame(P.op.seed, () => start(...a)); } finally { for (const [L, was] of own) L.splice(0, 99, ...was); }
    P.diff = efcC2Compare(P.info.print, efcC2Print());
    if (P.diff.length) console.warn('[efc] second core: the two sides differ: ' + P.diff.slice(0, 6).join('; '));
    efcC2Live(); return undefined;
  };
  /* A recovery raid (40d) goes on in the same raid with squads of its own, which the worker knows nothing of: from there on the page has everybody */
  const recover = EFC.services['raid:recover'];
  efcProvide('raid:recover', (...a) => { if (EFC_CORE2.live && efcCall('raid:recoverable')) efcC2Stop(); return recover(...a); });
  efcC2Filter(true);
}
function efcC2Compare(a, b) {
  const D = []; if (!a) return ['nothing to compare'];
  for (const k in a) {
    if (!Array.isArray(a[k])) { if (a[k] !== b[k]) D.push(`${k} ${a[k]} here ${b[k]}`); continue; }
    if (k === 'box') { const A = new Set(a[k]), B = new Set(b[k]); D.push(...a[k].filter((x) => !B.has(x)).map((x) => 'box there ' + x), ...b[k].filter((x) => !A.has(x)).map((x) => 'box here ' + x)); continue; }
    if (a[k].length !== b[k].length) D.push(`${k} ${a[k].length} here ${b[k].length}`);
    a[k].forEach((x, i) => { if (x !== b[k][i]) D.push(`${k}[${i}] ${x} here ${b[k][i]}`); });
  }
  return D;
}
const EFC_C2_TAKE = {
  soldierLook: (M, skin, ...a) => { if (typeof skin === 'string' && skin.startsWith('loya~')) efcLoyaRegister(skin); soldierLook(M, skin, ...a); }, // a volunteer nobody here has seen yet
  dead: (v) => { if (v && efcGoreOn()) for (const [t, s] of [[1, 1.6], [2.5, 2.4], [5, 3.2]]) EFC_LGORE.q.push({ t: MATCH.time + t, e: v, s }); }, // the pool under him (56c)
  gift: (it) => { if (EFC.inv && efcInvAdd(EFC.inv, it)) efcEmit('inv:changed'); },
  event: efcC2Heard, state: efcC2StateTake, facts: efcC2FactsTake, spot: (b, t) => { if (b) b.efcSpotTold = t; }, thing: efcC2ThingMake, thingGone: efcC2ThingGone };
const EFC_C2_WISH = 'efcAllyOrder efcAcRise efcMineAdd efcMineDrop efcCutDown'.split(' '), EFC_C2_THEIRS = 'efcCutHurt efcVehHit efcVehKill'.split(' ');
/* What is drawn or asked of you every step, and stands in files whose own step is the worker's */
function efcC2Tick(dt) {
  if (EFC_OBJ.on) efcObjMark(); if (EFC_AMB.on) efcAmbMark(); if (EFC_DEF.on && EFC_DEF.sq) efcDefDraw(dt);
  efcC2SpotsDraw(); if (EFC_BANTER.root) efcBanterDraw(MATCH.time); if (EFC_RPG.crates.length) efcRpgCratesTick(dt); efcMineLayTick(dt); if (EFC_RTO.had) efcRtoMark();
  for (const F of EFC_MF.fields) for (const m of F.mines) m.lamp.visible = Math.sin(MATCH.time * 5) > 0.2;
}
/* From here on the page is the one who joined: what it did to the others it now asks for, or leaves alone */
let efcC2Taken = false;
function efcC2Live() {
  EFC_CORE2.live = true; const P = EFC_C2P; P.snaps = P.snaps.slice(-1); P.t0 = MATCH.time; if (efcC2Taken) return; efcC2Taken = true; efcC2Services(efcC2Over);
}
function efcC2Over() {
  const on = () => EFC_CORE2.live, ask = (n, ...a) => { EFC_C2P.out.push([n, a.map((x) => efcC2Pack(x))]); };
  const bots = botsTick, hurt = applyDamage, ray = fireRay, rays = rayEntities, spawn = spawnEntity, nade = spawnNade, boom = explode, host = efcIsHost, toHost = efcNetToHost, toAll = efcNetToAll, player = updatePlayer, breakIt = propShotLocal, smokes = updateSmokes, launch = efcRpgLaunch, crate = efcRpgCrateUse;
  let quiet = 0, doing = '', hit; // doing: the call of the worker's that runs now
  botsTick = function (dt, t) { if (on()) efcC2Frame(dt); else bots(dt, t); };
  updatePlayer = function (dt, t) {
    player(dt, t); if (!on()) return;
    for (const s of soundEvents) if (s.who === PL.ent && !s.efcC2) { s.efcC2 = true; ask('sound', { pos: s.pos, team: s.team, squad: s.squad, loud: s.loud, quiet: s.quiet }); }
  };
  efcIsHost = function () { return !on() && host(); };
  efcNetToHost = function (k, d) { if (!on()) toHost(k, d); else if (!quiet) ask('net', k, d); };
  efcNetToAll = function (k, d) { if (on()) efcNetRun(EFC.netClient, k, d); else toAll(k, d); };
  spawnEntity = function (e) { return on() && e !== PL.ent ? undefined : spawn(e); };
  applyDamage = function (v, ...a) { if (!on() || v === PL.ent) return hurt(v, ...a); if (!quiet && a[1] === PL.ent) { ask('applyDamage', v, ...a); if (efcTakedownMarked(v, PL.ent)) efcTakedownLand(v); } return undefined; };
  rayEntities = function (...a) { const r = rays(...a); if (quiet) hit = r; return r; };
  fireRay = function (shooter, o, dir, def, muzzle, tracer, mul = 1) {
    if (!on()) return ray(shooter, o, dir, def, muzzle, tracer, mul);
    quiet++; hit = null; let r; try { r = ray(shooter, o, dir, def, muzzle, tracer, mul); } finally { quiet--; }
    ask('ray', o, dir, def, mul, hit); return r;
  };
  spawnNade = function (owner, ...a) { if (on() && !quiet && owner === PL.ent) { ask('spawnNade', owner, ...a); return undefined; } return nade(owner, ...a); };
  explode = function (...a) { if (!on()) return boom(...a); if (quiet) return undefined; quiet++; try { return boom(...a); } finally { quiet--; } };
  propShotLocal = function (...a) { return breakIt(...a); };
  updateSmokes = function (dt) { quiet++; try { smokes(dt); } finally { quiet--; } }; // your fire burns them there, not here as well
  efcRpgLaunch = function (...a) { return on() ? undefined : launch(...a); }; // the worker flies it ('ray')
  efcRpgCrateUse = function (C) { const was = C.used; crate(C); if (on() && C.used && !was) ask('crate', EFC_RPG.crates.indexOf(C)); };
  const stab = efcTakedownStart; efcTakedownStart = function (t) { const ok = stab(t); if (ok && on()) ask('stab', t); return ok; };
  const alerted = efcLostAlerted; efcLostAlerted = function (b, now) { return on() ? !!b.alive && !b.off && !!b.efcC2Alert : alerted(b, now); };
  /* What you ask for: done there, and what comes of it is sent back */
  for (const n of EFC_C2_WISH) { const f = self[n]; self[n] = function (...a) { if (!on() || doing === n) return f.apply(this, a); ask(n, ...a); return Array.isArray(a[1]) ? a[1].length : 1; }; }
  /* Settled there alone */
  for (const n of EFC_C2_THEIRS) { const f = self[n]; self[n] = function (...a) { return on() && doing !== n ? { dmg: 0, killed: false } : f.apply(this, a); }; }
  efcC2Listen((ev, a) => EFC_C2_TELL.has(ev) && (ev !== 'died' || a[0] === PL.ent));
  EFC_C2P.run = (name, a, h) => {
    if (name === 'net') { efcNetRun(EFC.netClient, a[0], a[1]); return; }
    const p = name.startsWith('FX.') ? name.split('.') : null, f = p ? (...x) => FX[p[1]][p[2]](...x) : name === 'spawnNade' ? nade : EFC_C2_TAKE[name] || self[name]; if (typeof f !== 'function') { console.error('[efc] core2: no function ' + name); return; }
    const prot = PL.ent.protT; if (name === 'explode' && a[2] === 'Charges') PL.ent.protT = Math.max(prot || 0, 1); // your own charges under the road (97c)
    const was = doing; doing = name; if (name === 'efcVehKill') quiet++;
    try { const r = f(...a.map(efcC2Open)); if (h) efcC2Handles.set(h, r); } catch (e) { console.error('[efc] core2: ' + name, e); } finally { doing = was; if (name === 'efcVehKill') quiet--; PL.ent.protT = prot; }
  };
}
/* eslint-enable no-func-assign */

/* ---------- A picture's worth: say where you are, do what came, draw the men ---------- */
function efcC2Me() {
  const e = PL.ent, q = camera.quaternion, c = camera.position;
  return { pos: e.pos.toArray(), vel: e.vel.toArray(), yaw: PL.yaw, pitch: PL.pitch, cam: c.toArray(), camQ: q.toArray(), fov: camera.fov,
    e: { alive: e.alive, health: e.health, crouch: e.crouch, crouchAmt: e.crouchAmt, leanX: e.leanX, sprinting: PL.sprinting, lastShotT: e.lastShotT, efcDowned: e.efcDowned, efcProne: e.efcProne, onGround: e.onGround, protT: e.protT, out: e.out, slideT: e.slideT },
    pl: { eyeH: PL.eyeH, ads: PL.ads, sprinting: PL.sprinting, onGround: PL.onGround, reload: PL.reload ? 1 : null, knifeOut: PL.knifeOut, actT: PL.actT }, guns: EFC_ALLY.on.filter((b) => b.efcAlly.loss && b.efcAlly.loss.gun).map((b) => entities.indexOf(b)), cache: !!EFC_CACHE.had, open: EFC_CARGO.crates.filter((c) => c.open).map((c) => c.id), dev: { health: !!EFC_DEV.health, aggro: !!EFC_DEV.aggro, timer: !!EFC_DEV.timer } };
}
function efcC2Frame(dt) {
  const P = EFC_C2P, t = MATCH.time;
  const now = performance.now(); P.askT += Math.min(250, now - (P.askAt || now)); P.askAt = now; // (when the page itself froze, the answer is still in the post: a long frame counts for a quarter of a second)
  if (P.askT > EFC_CORE2.lost) { efcC2Fail('no answer'); return; }
  if (P.w) P.w.postMessage({ k: 't', t: t + EFC_CORE2.step, p: efcC2Me(), calls: P.out }); P.out = [];
  while (P.calls.length && P.calls[0][0] <= t + 1e-3) { const c = P.calls.shift()[1]; P.run(c[0], c[1], c[2]); }
  const S = P.snaps; while (S.length > 2 && S[1].t <= t) S.shift();
  if (!S.length) return;
  const a = S[0], b = S[1] || a, k = b === a ? 0 : clamp((t - a.t) / (b.t - a.t || 1), 0, 1);
  if (S[S.length - 1].t < t - 1e-3) P.stats.stall++;
  efcC2Men(a, b, k, dt); if (b.C) { efcC2CarsDraw((a.C || b.C), b.C, k, dt); efcC2ThingsDraw(a.T || b.T, b.T, k, dt); }
  efcC2Tick(dt);
}
const _c2qa = new THREE.Quaternion(), _c2qb = new THREE.Quaternion();
function efcC2Men(a, b, k, dt) {
  while (entities.length < b.n) makeBot(1, entities.length % 6);
  const A = a.F, B = b.F, was = a.at || (a.at = efcC2Index(A)), seen = new Set(), f = EFC_C2_F, J = EFC_CORE2.J, N = EFC_CORE2.B;
  for (let o = 0; o < B.length; o += EFC_C2_MAN) {
    const e = entities[B[o]], M = e.model, fl = B[o + 1]; let p = was.get(B[o]); seen.add(e);
    const far = p === undefined || !(A[p + 1] & f.seen) || Math.abs(A[p + 2] - B[o + 2]) + Math.abs(A[p + 3] - B[o + 3]) + Math.abs(A[p + 4] - B[o + 4]) > 4, X = far ? B : A; if (far) p = o; // (he has just come, nobody has drawn him until now, or he was set down elsewhere, a roof above included: nothing in between)
    const mix = (i) => X[p + i] + (B[o + i] - X[p + i]) * k;
    e.off = false; e.alive = !!(fl & f.alive); e.sprinting = !!(fl & f.sprint); e.efcDowned = !!(fl & f.downed); e.adsActive = !!(fl & f.ads);
    e.target = fl & f.aware ? PL.ent : null; e.visible = !!e.target; // has he seen you (a takedown asks)
    e.efcC2Alert = !!(fl & f.alert);
    e.pos.set(mix(2), mix(3), mix(4)); e.yaw = X[p + 5] + angDiff(X[p + 5], B[o + 5]) * k; e.pitch = B[o + 6]; e.health = B[o + 7]; e.crouchAmt = mix(8); e.crouch = e.crouchAmt > 0.5;
    e.vel.set(B[o + 9], B[o + 10], B[o + 11]); e.leanX = B[o + 13]; e.lastShotT = B[o + 14]; M.root.visible = !!(fl & f.seen);
    const tall = efcTallK(e); if (tall !== 1 || M.root.scale.x !== 1) { M.root.scale.setScalar(tall); M.root.position.copy(e.pos).multiplyScalar(1 - tall); } // the shield Warden is drawn larger, about his feet (83c does it where he is animated)
    if (!(fl & f.seen)) continue;
    let i = EFC_C2_HEAD; const g = M.gun;
    if (g) { g.visible = !!(fl & f.gun); g.position.set(mix(i), mix(i + 1), mix(i + 2)); g.quaternion.copy(_c2qa.fromArray(X, p + i + 3)).slerp(_c2qb.fromArray(B, o + i + 3), k); } i += 7;
    for (let j = 0; j < J; j++, i += 3) M.J[j].set(mix(i), mix(i + 1), mix(i + 2));
    for (let j = 0; j < N; j++, i += 7) {
      const s = M.bones[j]; if (!s) continue; s.position.set(mix(i), mix(i + 1), mix(i + 2));
      let x = X[p + i + 3], y = X[p + i + 4], z = X[p + i + 5], w = X[p + i + 6]; const x1 = B[o + i + 3], y1 = B[o + i + 4], z1 = B[o + i + 5], w1 = B[o + i + 6], u = x * x1 + y * y1 + z * z1 + w * w1 < 0 ? -k : k;
      x = x * (1 - k) + x1 * u; y = y * (1 - k) + y1 * u; z = z * (1 - k) + z1 * u; w = w * (1 - k) + w1 * u; const l = 1 / Math.sqrt(x * x + y * y + z * z + w * w || 1);
      s.quaternion.set(x * l, y * l, z * l, w * l);
    }
  }
  for (const e of entities) if (!e.isPlayer && !seen.has(e)) { e.alive = false; if (e.model) e.model.root.visible = false; }
}
function efcC2Index(F) { const m = new Map(); for (let o = 0; o < F.length; o += EFC_C2_MAN) m.set(F[o], o); return m; }
