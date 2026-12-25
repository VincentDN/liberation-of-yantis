/* SWITCHED OFF since 25 Dec 2026 (EFC_EASE.max = 0: no step is taken; EFC_EASE.card = false). On Rocinante the steps gave no gain, and where pictures were close to late
   more of them came late with the steps than without (docs/loya/PERF-S50.md, "Holding 60, measured"). Only the last line of the steps below still works: automatic quality
   leaves High at under 30 pictures a second. To try the rest: EFC_EASE.max = 3, EFC_EASE.card = true.
   LoYa: holding 60 pictures a second when the load rises. The raid watches how long its own work and the graphics card take, not how many pictures came: a load
   that climbs is seen while there is still room, and the raid eases off before a picture comes late.
   - The processor: every EFC_EASE.every pictures the longer ones of the last 16 are looked at, and where they are heading. Past `high` of the time a picture has, one step
     up (each step has its own mark: what may be seen waits longer); past `over`, two. What each step saves is measured when it is taken (EFC_EASE.save), and a step is given back only when the raid would stay under its mark without it
     too, so it does not swing. A step that had to be taken again soon after waits twice as long the next time.
   - The graphics card: the engine lowers the 3D resolution, after half a second of late pictures and never in a raid's first five seconds. The same rule is asked here every
     eighth picture, heading included; only the resolution, within the quality's own range.
   Steps (EFC_EASE.steps):
   1. what nobody sees: men outside the picture think and move every third step, the grass bends every other picture, the shadows further than about 15 metres are drawn
      every fourth picture each. This one also when the player chose High.
   2. the near shadows every other picture; men in the picture more than `seen` metres away take their pose every other picture and glide on in between; men nobody sees rest however slow the pictures come (89h stops at 25 a second);
   3. the far shadows every sixth, small details of the map end at three quarters of their distance.
   Automatic quality on a strong card (High) goes to Medium when all steps are taken and pictures still come at under 30 a second.
   EFC_EASE.off = true: none of it. Report: docs/loya/PERF-S50.md, "Holding 60". */
const EFC_EASE = {
  off: false, step: 0, max: 0, card: false, every: 8, high: [0.72, 0.8, 0.86], over: 0.95, screen: 0, need: 2000, needMin: 2000, needMax: 60000, upAt: -1e9, downAt: -1e9, goodAt: 0, slow: 0,
  n: 0, i: 0, c: new Float32Array(16), w: new Float32Array(16), last: 0, load: 0, heading: 0, gpu0: 0, gpuAt: -1e9, full: false, save: [0, 0, 0, 0], from: 0, log: [],
  now: null, tick: 0,
  steps: [
    { unseen: 1, bend: 1 },
    { unseen: 3, bend: 2, near: 1, far: 4, turn: 0.08, move: 0.6, detail: 1 },
    { unseen: 3, bend: 2, seen: 12, near: 2, far: 4, turn: 0.2, move: 2, detail: 1, rest: true },
    { unseen: 3, bend: 2, seen: 6, near: 2, far: 6, turn: 0.2, move: 2, detail: 0.75, rest: true },
  ],
};
EFC_EASE.now = EFC_EASE.steps[0];
function efcEaseSet(n) {
  const E = EFC_EASE; if (E.step === n) return;
  E.step = n; E.now = E.steps[n]; efcLowApply(); efcEmit('ease', n);
  E.log.push([Math.round(MATCH.time), n, +E.load.toFixed(1)]); if (E.log.length > 60) E.log.shift();
  gpuLog(`easing: step ${n} of ${E.max} (our code ${E.load.toFixed(1)} ms a picture)`);
}
function efcEaseClear() { const E = EFC_EASE; E.n = E.last = E.slow = 0; E.goodAt = 0; E.from = 0; E.gpu0 = 0; E.full = false; }
/* How far it may go: a quality the player chose himself keeps its look at High */
function efcEaseTop() { return RQ.tier === 'high' && QUALITY[gfxSet('quality')] ? Math.min(1, EFC_EASE.max) : EFC_EASE.max; }
function efcEaseMay() { return !EFC_EASE.off && !EFC_BENCH_BOOT && MATCH.state === 'playing' && !MATCH.online; }
/* Not a picture of the raid as it is played: nothing is learned from it */
function efcEaseIdle(interval) { return interval > 250 || document.hidden || efcPauseHold() || !!EFC_UIR.panel; }
const _easeT = new Float32Array(16);
/* The time a picture has: a 60th of a second, more with a frame limit or on a screen of 50 pictures a second */
function efcEaseBudget() { const E = EFC_EASE; if (VSYNC.ms > 1 && (!E.screen || VSYNC.ms < E.screen)) E.screen = VSYNC.ms; return Math.max(frameBudget(), E.screen < 21 ? E.screen : 0); }
function efcEaseAt(a, k) { _easeT.set(a); _easeT.sort(); return _easeT[k]; }
/* One picture: how long after the one before, our code's time */
function efcEaseTick(now, interval, cpu) {
  const E = EFC_EASE;
  if (!efcEaseMay()) { if (E.step && (E.off || MATCH.state === 'menu')) efcEaseSet(0); efcEaseClear(); return; }
  if (efcEaseIdle(interval)) { efcEaseClear(); return; }
  if (now - GPUF.t0 < 1500) { E.n = 0; return; }
  E.c[E.i] = cpu; E.w[E.i] = interval; E.i = (E.i + 1) & 15;
  if (++E.n < 16 || E.n % E.every) return;
  const top = efcEaseTop(); if (E.step > top) { efcEaseSet(top); efcEaseClear(); return; }
  const budget = efcEaseBudget(), load = efcEaseAt(E.c, 11), med = efcEaseAt(E.w, 7), was = E.last || load; // (the 12th of 16: one slow picture is no load)
  E.load = load; E.last = load; E.heading = load + Math.max(0, Math.min(load - was, budget * 0.2));
  if (E.card) efcEaseCard(now, med, budget);
  if (E.from && now - E.upAt > 400) { const s = Math.max(0, E.from - load); E.save[E.step] = E.save[E.step] ? E.save[E.step] * 0.7 + s * 0.3 : s; E.from = 0; } // what the step took off
  const late = med > budget * 1.12 && load > med * 0.5, mark = (n) => budget * E.high[n], hot = E.heading > mark(Math.max(0, Math.min(E.step, top - 1))) || late || E.full; // (full: the card is the limit and its resolution as low as it goes)
  if (hot) {
    E.goodAt = 0; if (now - E.upAt < 400) return; // the last step is still settling
    if (E.step < top) {
      if (now - E.downAt < 8000) E.need = Math.min(E.need * 2, E.needMax);
      const n = Math.min(top, E.step + (E.heading > budget * E.over || late ? 2 : 1)); E.upAt = now; E.from = n - E.step === 1 ? load : 0; efcEaseSet(n);
    } else if (RQ.tier === 'high' && !QUALITY[gfxSet('quality')] && med > 1000 / 29 && load > med * 0.5) { // automatic quality, and nothing left to take
      if (++E.slow < 6) return; E.slow = 0;
      RQ.rung = Math.min(RQ.rung + 1, AUTO_LADDER.length - 1); RQ.rungMin = RQ.rung; RQ.scale = 1; applyQuality(); // (stays there for this raid's page: no way back up to flicker with)
    }
    return;
  }
  E.slow = 0;
  if (E.step && E.heading + Math.max(E.save[E.step], budget * 0.05) < mark(E.step - 1) * 0.94 && DYN.gpu < budget * 0.75 && med < budget * 1.06) {
    if (!E.goodAt) E.goodAt = now; else if (now - E.goodAt >= E.need) { E.goodAt = 0; E.downAt = now; efcEaseSet(E.step - 1); }
  } else E.goodAt = 0;
  if (E.need > E.needMin && now - Math.max(E.downAt, E.upAt) > 45000) { E.need = Math.max(E.needMin, E.need / 2); E.downAt = now - 8000; } // a calm raid: trusted again
}
/* The graphics card: the engine's own step down (stepQuality, dynDown), sooner. Never a change of profile, which makes new targets */
function efcEaseCard(now, med, budget) {
  const E = EFC_EASE; E.full = false; const g = DYN.gpu, was = E.gpu0 || g; E.gpu0 = g;
  if (!g) return;
  const heading = g + Math.max(0, Math.min(g - was, budget * 0.25));
  if (heading < budget * 0.88 || med < budget * 0.9) return; // (a screen faster than 60: as long as the pictures come faster, nothing is wrong)
  const lo = QUALITY[gfxSet('quality')] ? RQ.q.scaleMin : AUTO_LADDER[Math.max(0, RQ.rung)][1]; if (GFX_SAFE || gfxSet('dynres') === false || RQ.scale <= lo) { E.full = true; return; }
  if (now - E.gpuAt < 350) return;
  E.gpuAt = now; DYN.good = 0; DYN.win.length = 0; // (the engine's own count starts again: it does not step down for the same pictures)
  if (now - DYN.lastUp < 3000) DYN.need = Math.min(DYN.need * 2, 96);
  const own = DYN.gpu; DYN.gpu = heading; try { stepQuality(-1, dynDown(med)); } finally { DYN.gpu = own; }
}
const efcEaseDyn0 = updateDynRes;
updateDynRes = function (now, interval, cpu) { efcEaseDyn0(now, interval, cpu); efcEaseTick(now, interval, cpu); }; // eslint-disable-line no-func-assign
/* 89m's numbers for this quality, then the step's own */
const efcEaseLow0 = efcLowApply;
efcLowApply = function () { // eslint-disable-line no-func-assign
  efcEaseLow0(); if (EFC_EASE.now.rest) EFC_ANIML.minDt = 1 / 12;
};
/* Men nobody sees (89h: every other step): every third, one after the other, while their step stays within the longest the engine takes */
const efcEaseBots0 = botsTick;
botsTick = function (dt, t) { EFC_EASE.tick++; return efcEaseBots0(dt, t); }; // eslint-disable-line no-func-assign
const efcEaseBot0 = updateBot, _easeD = new V3();
updateBot = function (b, dt, now) { // eslint-disable-line no-func-assign
  const E = EFC_EASE, L = E.now, owed = b.efcBotOwed || 0, M = b.model;
  if (L.unseen > 1 && EFC_ANIML.on && b.alive && !b.off && !b.isRemote && M && !b.efcFarOwed && owed + dt * 2 <= EFC_ANIML.think * 1.04) {
    if (efcAnimUnseen(b)) { if ((E.tick + b.id) % L.unseen) { b.efcBotOwed = owed + dt; b.efcSlid = false; return undefined; } }
    else if (L.seen && !owed && (E.tick + b.id) % 2 && M.efcAt && M.lod && !M.lod.far && !M.rag && b.pos.distanceToSquared(camera.position) > L.seen * L.seen) { // (a far man: 89o)
      b.efcBotOwed = dt; b.efcSlid = true; if (b.vel.x || b.vel.z) efcOneSlide(M, _easeD.set(b.vel.x * dt, 0, b.vel.z * dt)); return undefined;
    }
  }
  return efcEaseBot0(b, dt, now);
};
/* The grass that bends under feet: every other picture, with the time of both */
const efcEaseBend0 = bendUpdate; let efcEaseBendDt = 0, efcEaseBendN = 0; // (a count of its own: E.tick stands still while the second core has the soldiers)
bendUpdate = function (dt) { // eslint-disable-line no-func-assign
  const E = EFC_EASE; efcEaseBendDt += dt; if (E.now.bend > 1 && (efcEaseBendN ^= 1) && efcEaseBendDt < 1 / 30) return;
  const d = efcEaseBendDt; efcEaseBendDt = 0; efcEaseBend0(d);
};
/* The shadow maps: which of them are due. The near one too may wait a picture, unless the view turned or moved so far that its edge would show */
const efcEaseShadows0 = updateShadows;
updateShadows = function () { // eslint-disable-line no-func-assign
  const L = EFC_EASE.now, S = SHADOW_STAGGER; if (!L.far || !csm || HF.k > 1) return efcEaseShadows0();
  camera.updateMatrixWorld(); csm.update(); S.frame++; const cos = Math.cos(L.turn / 2);
  csm.lights.forEach((l, i) => {
    if (!S.q[i]) { S.q[i] = new THREE.Quaternion(); S.p[i] = new V3(1e9, 0, 0); }
    const n = i ? L.far : L.near, moved = Math.abs(S.q[i].dot(camera.quaternion)) < cos || S.p[i].distanceToSquared(camera.position) > (i ? L.move * L.move : 0.36);
    if (S.frame % n === (i ? i * 2 - 1 : 0) % n || moved) { l.shadow.needsUpdate = true; S.q[i].copy(camera.quaternion); S.p[i].copy(camera.position); }
  });
  return undefined;
};
/* The small details of the map */
const efcEaseDetail0 = updateMapDetail;
updateMapDetail = function () { // eslint-disable-line no-func-assign
  const k = EFC_EASE.now.detail || 1; if (k === 1) return efcEaseDetail0();
  const q = RQ.q; RQ.q = { ...q, detail: q.detail * k, scatter: q.scatter * k };
  try { return efcEaseDetail0(); } finally { RQ.q = q; }
};
/* Each raid starts afresh; a new choice in the settings too */
function efcEaseFresh() { const E = EFC_EASE; efcEaseClear(); E.need = E.needMin; E.upAt = E.downAt = E.gpuAt = -1e9; E.save.fill(0); E.log.length = 0; if (E.step) { E.step = 0; E.now = E.steps[0]; } }
efcOn('raid:begin', () => { efcEaseFresh(); efcLowApply(); });
const efcEaseReset0 = qualityReset;
qualityReset = function () { efcEaseFresh(); return efcEaseReset0(); }; // eslint-disable-line no-func-assign
