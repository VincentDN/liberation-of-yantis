/* LoYa: easing off when the processor is the limit. The engine's automatic quality lowers the resolution and steps the profile down only when the
   graphics card is too slow; when the processor was, on a cheap laptop, it did nothing at all and the raid stayed at 12 pictures a second
   (measured with a slowed-down processor, docs/loya/PERF-S50.md "A slower processor"). A smaller picture would not have helped; drawing and posing less does.
   Two steps, taken while pictures come slower than EFC_EASE.at and our own code is most of the wait:
   1. the sun's or moon's shadows are drawn half as often (the near map every other picture, each far one every fourth), a man nobody sees is
      posed every other step however slow the pictures come (89h stops at 25 a second);
   2. the far maps every sixth, small details of the map end at three quarters of their distance.
   Never when the player chose High: there everything stays as it is. Automatic quality on a strong card (High) goes to Medium first, at under 30 pictures a second. */
const EFC_EASE = { off: false, step: 0, slow: 0, good: 0, need: 8, upAt: -1e9, w: [], c: [], at: [0, 1000 / 45, 1000 / 30], turn: 0.2, move: 2, k: [1, 2, 2], far: [2, 4, 6], detail: [1, 1, 0.75] };
function efcEaseSet(n) {
  const E = EFC_EASE; if (E.step === n) return;
  E.step = n; efcLowApply(); efcEmit('ease', n);
  gpuLog(`processor is the limit: step ${n} of 2`);
}
function efcEaseClear() { const E = EFC_EASE; E.w.length = E.c.length = 0; E.slow = E.good = 0; }
/* A profile that may ease: not High, unless automatic quality chose it */
function efcEaseMay() { return !EFC_EASE.off && !EFC_BENCH_BOOT && MATCH.state === 'playing' && !MATCH.online && (RQ.tier !== 'high' || !QUALITY[gfxSet('quality')]); }
/* One picture: 30 of them make a decision, two slow ones in a row take a step, `need` good ones give it back (twice as many each time that was too soon) */
function efcEaseTick(now, interval, cpu) {
  const E = EFC_EASE;
  if (!efcEaseMay()) { if (E.step && (E.off || RQ.tier === 'high')) efcEaseSet(0); efcEaseClear(); return; }
  if (interval > 250 || document.hidden || now - GPUF.t0 < 5000) { E.w.length = E.c.length = 0; return; }
  E.w.push(interval); E.c.push(cpu); if (E.w.length < 30) return;
  const mid = (l) => l.sort((a, b) => a - b)[15], med = mid(E.w), js = mid(E.c), cap = capMs(); E.w.length = E.c.length = 0;
  const bound = js > med * 0.5 && med > cap * 1.12, next = E.at[E.step + 1];
  if (bound && next && med > next && (RQ.tier !== 'high' || med > E.at[2])) {
    E.good = 0; if (++E.slow < 2) return; E.slow = 0;
    if (RQ.tier === 'high') { RQ.rung = Math.min(RQ.rung + 1, AUTO_LADDER.length - 1); RQ.rungMin = RQ.rung; RQ.scale = 1; applyQuality(); return; } // (stays there for this raid's page: no way back up to flicker with)
    if (now - E.upAt < 8000) E.need = Math.min(E.need * 2, 64);
    efcEaseSet(E.step + 1); return;
  }
  E.slow = 0;
  if (E.step && med < Math.max(1000 / 57, cap * 1.04) && js < 11) { if (++E.good >= E.need) { E.good = 0; E.upAt = now; efcEaseSet(E.step - 1); } } else E.good = 0;
}
const efcEaseDyn0 = updateDynRes;
updateDynRes = function (now, interval, cpu) { efcEaseDyn0(now, interval, cpu); efcEaseTick(now, interval, cpu); }; // eslint-disable-line no-func-assign
/* 89m's numbers for this quality, then the step's own */
const efcEaseLow0 = efcLowApply;
efcLowApply = function () { // eslint-disable-line no-func-assign
  efcEaseLow0(); const E = EFC_EASE; if (!E.step) return;
  EFC_ANIML.minDt = 1 / 12;
};
/* The shadow maps: which of them are due. The near one too may wait a picture, unless the view turned or moved so far that its edge would show */
const efcEaseShadows0 = updateShadows;
updateShadows = function () { // eslint-disable-line no-func-assign
  const E = EFC_EASE, S = SHADOW_STAGGER; if (!E.step || !csm) return efcEaseShadows0();
  camera.updateMatrixWorld(); csm.update(); S.frame++; const cos = Math.cos(E.turn / 2);
  csm.lights.forEach((l, i) => {
    if (!S.q[i]) { S.q[i] = new THREE.Quaternion(); S.p[i] = new V3(1e9, 0, 0); }
    const n = i ? E.far[E.step] : E.k[E.step], moved = Math.abs(S.q[i].dot(camera.quaternion)) < cos || S.p[i].distanceToSquared(camera.position) > (i ? E.move * E.move : 0.36);
    if (S.frame % n === (i ? i * 2 - 1 : 0) % n || moved) { l.shadow.needsUpdate = true; S.q[i].copy(camera.quaternion); S.p[i].copy(camera.position); }
  });
  return undefined;
};
/* The small details of the map */
const efcEaseDetail0 = updateMapDetail;
updateMapDetail = function () { // eslint-disable-line no-func-assign
  const k = EFC_EASE.detail[EFC_EASE.step]; if (k === 1) return efcEaseDetail0();
  const q = RQ.q; RQ.q = { ...q, detail: q.detail * k, scatter: q.scatter * k };
  try { return efcEaseDetail0(); } finally { RQ.q = q; }
};
/* Each raid starts afresh; a new choice in the settings too */
efcOn('raid:begin', () => { efcEaseClear(); EFC_EASE.need = 8; });
const efcEaseReset0 = qualityReset;
qualityReset = function () { EFC_EASE.need = 8; efcEaseClear(); if (EFC_EASE.step) { EFC_EASE.step = 0; } return efcEaseReset0(); }; // eslint-disable-line no-func-assign
