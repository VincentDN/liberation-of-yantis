// The slowest single pictures of a raid (89w and the fixes beside it): the echo of every space is ready before the fight, everything in the raid is on the graphics card before
// it is seen, captions are measured only at the start of a picture and still show, the loot containers are joined from kept points, and a new gun's fingers are searched a few at a time.
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
const { browser, page, errors } = await openGame({ browser: await launchEfcBrowser(['--mute-audio']), noMap: true, w: 320, h: 180, settings: { map: 'claudov', quality: 'medium' } });
try {
  const r = await page.evaluate(async () => {
    const out = {}, gl = renderer.getContext(); window.requestAnimationFrame = () => 1; EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; Math.random = efcRng(5);
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) gl[n] = () => {};
    initAudio(); await sfxLoad('armes'); sfxVerbSetup();
    const op = { id: 's', op: 'depot', map: 'claudov', seed: 5, night: false, rebel: { id: 'player', name: 'Ana', level: 1, perks: {} }, allies: [{ id: 'mila', name: 'Mila', class: 'marksman', level: 2 }] };
    efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = 'claudov'; await mapEnsure('claudov');
    // spaces
    if (!EFC_SPACE.verbs || EFC_SPACE.verbs.size < 6) { await sfxLoad('realism_space'); out.warmed = await efcSpaceWarm(); } out.verbs = [...EFC_SPACE.verbs.keys()];
    EFC_FIRSTSEEN.off = false; /* switched off in the game */ let sent = 0; { const gl = renderer.getContext(), up = gl.bufferData, first = efcFirstSeen; efcFirstSeen = function () { gl.bufferData = function (...a) { sent += a[1]?.byteLength || 0; return up.apply(gl, a); }; try { first(); } finally { delete gl.bufferData; } }; } // eslint-disable-line no-global-assign
    startMatch({}); let T = performance.now(); const pic = (n) => { for (let i = 0; i < n; i++) frame(T += 16.7); };
    let made = 0; const cc = AU.ctx.createConvolver; AU.ctx.createConvolver = function () { made++; return cc.call(this); };
    for (const id of ['urban', 'room_s', 'hall', 'corridor', 'concrete', efcSpacePlace('open'), 'room_s', 'urban']) efcSpaceApply(id);
    out.made = made; out.slots = [EFC_SPACE.slots.in.id, EFC_SPACE.slots.out.id]; out.same = EFC_SPACE.slots.out.conv === EFC_SPACE.verbs.get('urban').conv;
    // first seen
    out.seen = EFC_FIRSTSEEN.last; out.sent = Math.round(sent / 1048576); pic(5); let n = 0; const up = gl.bufferData; gl.bufferData = function (...a) { n += a[1]?.byteLength || 0; return up.apply(gl, a); };
    const lods = updateSoldierLods; updateSoldierLods = () => {}; for (const e of entities) if (e.model) e.model.root.traverse((o) => { if (o.isMesh) { o.visible = true; o.frustumCulled = false; } }); // eslint-disable-line no-global-assign
    renderer.shadowMap.needsUpdate = true; renderFrame(1 / 60); out.late = Math.round(n / 1024); updateSoldierLods = lods; delete gl.bufferData; // eslint-disable-line no-global-assign
    // captions: no reading of the page in the middle of a picture
    const W = efcWardenBots().find((b) => b.alive), at = camera.position.clone(); let mid = 0; const R = Element.prototype.getBoundingClientRect, V = Element.prototype.checkVisibility;
    Element.prototype.getBoundingClientRect = function () { if (EFC_CAP.live) mid++; return R.call(this); }; Element.prototype.checkVisibility = function (o) { if (EFC_CAP.live) mid++; return V.call(this, o); };
    const clear = lineClear; lineClear = () => true; // eslint-disable-line no-global-assign
    pic(1); camera.updateMatrixWorld(); const f = camera.getWorldDirection(new V3()); efcBarkCaptionShow({ id: W.id, kind: 't', line: 'Contact!', pos: at.addScaledVector(f, 6).toArray(), at: MATCH.time }); W.pos.set(at.x, camera.position.y - 1.5, at.z);
    const el = EFC_BARK_CAPTIONS.rows[0].element, S = []; for (let i = 0; i < 8; i++) { W.pos.set(at.x, camera.position.y - 1.5, at.z); pic(1); S.push(el.dataset.mode + ' ' + el.style.visibility); } const i0 = S.findIndex((x) => x.startsWith('speaker')); out.first = S[i0]; out.then = S[i0 + 1]; out.states = S; hitFeedback(true, true); lineClear = clear; pic(20); out.mid = mid; // eslint-disable-line no-global-assign
    Element.prototype.getBoundingClientRect = R; Element.prototype.checkVisibility = V; out.shown = el.isConnected && el.style.visibility !== 'hidden';
    // containers: joined again from the kept points, the same as worked out afresh
    const l = EFC_SCENE.crates.of, kept = efcSceneMerge(l.map(efcSceneCrateAt), null, true), fresh = efcSceneMerge(l.map((m) => m.geometry), l.map((m) => m.matrixWorld), true); out.crates = l.length;
    out.off = Math.max(...['position', 'normal', 'color'].map((k) => fresh.attributes[k].array.reduce((a, v, i) => Math.max(a, Math.abs(v - kept.attributes[k].array[i])), 0))); out.index = fresh.index.array.every((v, i) => v === kept.index.array[i]);
    // fingers: at most two full searches a picture, and none cold a moment later
    let most = 0, now = 0; const cost = efcGripSolve; efcGripSolve = function (u, f, A0, s, M, S) { const cold = !S.a || S.cold; const a = cost(u, f, A0, s, M, S); if (cold && !S.cold) now++; return a; }; // eslint-disable-line no-global-assign
    EFC_GRIPS.known.clear(); for (const k of 'LR') VM.arms[k].hand.userData.G = null; for (let i = 0; i < 40; i++) { now = 0; pic(1); most = Math.max(most, now); } out.most = most;
    out.cold = [...EFC_GRIPS.known.values()].flatMap((S) => Object.values(S)).filter((s) => s && s.cold).length; out.known = EFC_GRIPS.known.size;
    // the names over your men: the first is read from the page, the others are worked out, and come to the same width
    { AM_SIZE.of.clear(); const m = amEl(0).nm, o = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth'), names = ['Mila', 'Dragan Ilic', 'Old Petar', 'WWW', 'Jovana Mihailovic', 'il']; let reads = 0; Object.defineProperty(m, 'offsetWidth', { configurable: true, get() { reads++; return o.get.call(this); } });
      out.names = Math.max(...names.map((n) => { hudText(m, n); const z = amSize(m); return Math.abs(z.w - o.get.call(m)); })); out.reads = reads; delete m.offsetWidth; }
    return out;
  });
  console.log(JSON.stringify(r));
  assert.ok(r.verbs.length >= 6, 'a convolver for each space before the raid'); assert.equal(r.made, 0, 'no new convolver at a doorway'); assert.deepEqual(r.slots, ['room_s', 'urban']); assert.ok(r.same);
  assert.ok(r.seen && r.seen.geometries > 50, 'the raid is sent at its start'); assert.ok(r.late < 400, 'little is left to send when every soldier is shown: ' + r.late + ' KB');
  assert.equal(r.first, 'speaker hidden', 'a new caption waits one picture'); assert.equal(r.then.trim(), 'speaker'); assert.equal(r.mid, 0, 'nothing measured in the middle of a picture');
  assert.ok(r.crates > 5 && r.index && r.off < 1e-5, 'containers joined as before');
  assert.ok(r.known > 0 && r.most > 0 && r.most <= 2, 'two fingers a picture'); assert.equal(r.cold, 0);
  assert.equal(r.reads, 1, 'one name read from the page'); assert.ok(r.names <= 2, 'the names as wide as on the page: ' + r.names + ' px off');
  assert.deepEqual(errors, []); console.log('ok');
} finally { await browser.close(); }
