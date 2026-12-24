/* LoYa W102 (22 Dec 2026): the Occupier's own music at one of his posts. YANTIS.md: home is acoustic, the Occupier is synthetic, and the two are
   never mixed. In every raid one post has a small speaker on a crate against a wall: thin, computed music (tools/sfx/occupier_music.py, three
   pieces that open with the same three tones). You hear where he sits before you see him, and when it stops, something has happened:
   - any soldier has noticed something: somebody hits the switch at once, so it never plays during a fight. When all has been quiet for
     EFC_PMU.calm seconds and the post still has a man, he puts the next piece on;
   - the post's men are dead and nobody knows: the piece plays to its end and nobody starts another;
   - a bullet or a blast breaks the speaker for good.
   It changes no rule: no soldier reacts to it or misses it, and it hides no noise. The player and his stream as in the camp (98k), the crate
   and its hits as the radio set (96d). Not in the convoy, the intro, a defence or a prepared ambush: nobody sits at a post there. Solo host
   only, like 96d. Settings.efcPostMusic switches it off, in the middle of a raid too. Tests: EFC_PMU.log. */
Settings.efcPostMusic ??= true;
const EFC_PMU = {
  tunes: ['occupier-march', 'occupier-shift', 'occupier-evening'],
  gain: 0.39, ref: 10, roll: 0.8, verb: 0.15, wall: { gain: 0.6, hz: 0.45 }, // through a wall: quieter, and duller by this factor
  // measured: about 8 dB under the open-air ambience at 35 m, 13 dB at 70 m (above 300 Hz)
  // W114: full level from 10 m in (was 5), so beside the speaker it leaves you the steps; from 15 m on it is as loud as it was
  calm: 40, gap: [3, 6], away: 30, // s of quiet before it comes back; s between two pieces; m: not at a post this close to where you come in
  w: 0.3, d: 0.2, h: 0.75, // half width and depth of the crate, height with the speaker
  set: null, geo: null, mat: null, litMat: null, watch: 0, log: [],
};
function efcPmuLog(k, o) { const L = EFC_PMU.log; L.push(Object.assign({ k, t: +MATCH.time.toFixed(1) }, o)); if (L.length > 40) L.shift(); }

/* ---------- The model: an ammunition crate, on it a grey plastic speaker with its player lying beside it; front along +z ---------- */
function efcPmuGeo() {
  if (EFC_PMU.geo) return EFC_PMU.geo;
  const Z = Math.PI / 2, P = [], olive = 0x4d5538, dark = 0x1b1d1c, grey = 0x5a5f60, pale = 0x9a9c94;
  const B = (w, h, d, c, x, y, z, rx, ry, rz) => P.push([efcWmBox(w, h, d), c, efcWmM(x, y, z, rx, ry, rz)]), Y = (r, l, c, x, y, z, rx, ry, rz, n) => P.push([efcWmCyl(r, l, n || 10), c, efcWmM(x, y, z, rx, ry, rz)]);
  B(0.6, 0.34, 0.38, olive, 0, 0.17, 0); B(0.63, 0.05, 0.4, 0x424a30, 0, 0.365, 0); // the crate and its lid
  for (const x of [-0.2, 0.2]) { B(0.05, 0.36, 0.012, 0x424a30, x, 0.18, 0.194); B(0.04, 0.06, 0.02, pale, x, 0.34, 0.204); } // battens, latches
  B(0.28, 0.32, 0.2, grey, -0.1, 0.55, 0, 0, 0.12, 0); B(0.25, 0.29, 0.012, dark, -0.088, 0.55, 0.1, 0, 0.12, 0); // the box, its front
  Y(0.085, 0.012, grey, -0.087, 0.5, 0.108, Z, 0.12, 0, 12); Y(0.06, 0.016, dark, -0.086, 0.5, 0.111, Z, 0.12, 0, 12); Y(0.024, 0.02, pale, -0.086, 0.5, 0.113, Z, 0.12, 0, 8); Y(0.03, 0.014, grey, -0.087, 0.635, 0.108, Z, 0.12, 0, 8); // cone, tweeter
  B(0.14, 0.018, 0.03, dark, -0.1, 0.735, 0); for (const x of [-0.165, -0.035]) B(0.016, 0.035, 0.03, dark, x, 0.72, 0); // handle
  B(0.09, 0.02, 0.14, dark, 0.17, 0.4, 0.05, 0, -0.4, 0); Y(0.006, 0.16, dark, 0.08, 0.396, 0.01, 0, 0.5, Z, 5); // the player and its lead
  const lit = efcWmMerge([[efcWmBox(0.055, 0.004, 0.07), 0xc8dcff, efcWmM(0.17, 0.412, 0.05, 0, -0.4, 0)], [efcWmCyl(0.007, 0.01, 6), 0xff2a18, efcWmM(0.01, 0.665, 0.098, Z)]]), body = efcWmMerge(P); // a white screen, a red lamp
  body.userData.efcKeep = lit.userData.efcKeep = true; return (EFC_PMU.geo = { body, lit });
}
function efcPmuMats() { // kept from raid to raid, as 96d
  EFC_PMU.mat ??= csmMaterial(volumeLit(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.8, metalness: 0.1 })));
  EFC_PMU.litMat ??= new THREE.MeshBasicMaterial({ vertexColors: true });
  return EFC_PMU;
}
efcRaidWarm((W) => { if (efcConvoyMap()) return; const G = efcPmuGeo(), M = efcPmuMats(); W.mesh(G.body, M.mat); W.mesh(G.lit, M.litMat); });

/* ---------- Where: against a wall of the post, out of the way ---------- */
const _pmuA = new V3(), _pmuB = new V3();
function efcPmuRay(x, y, z, dx, dz, far) { const h = rayWorld(x, y, z, dx, 0, dz, far); return h ? h.t : far; }
function efcPmuSpot(p, low) { // low: a low or uneven wall will do
  const C = EFC_PMU, N = efcPostNodes(p), all = N.map((i) => [NAV.nx[i], NAV.ny[i], NAV.nz[i]]); let best = null, score = Infinity;
  for (const [x, y, z] of all) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const w = efcPmuRay(x, y + 0.2, z, dx, dz, 1.6); if (w >= 1.6 || w < 0.75) continue;
    // the same wall at both ends of the crate and at the height of the speaker, and room to walk past
    if ((low ? [[-0.25, 0.2], [0.25, 0.2]] : [[-0.35, 0.2], [0.35, 0.2], [0, 0.7], [0, 1.2]]).some(([s, h]) => Math.abs(efcPmuRay(x - dz * s, y + h, z + dx * s, dx, dz, 1.7) - w) > (low ? 0.1 : 0.04))) continue;
    if (efcPmuRay(x, y + 0.5, z, -dx, -dz, 1.2) < 1.2) continue;
    const k = w - C.d - 0.03, cx = x + dx * k, cz = z + dz * k, hx = dx ? C.d : C.w, hz = dx ? C.w : C.d, box = { x0: cx - hx, x1: cx + hx, y0: y, y1: y + C.h, z0: cz - hz, z1: cz + hz, m: 'wood' };
    if ([[-1, -1], [-1, 1], [1, -1], [1, 1]].some(([a, b]) => Math.abs(groundHeight(cx + a * hx * 0.9, cz + b * hz * 0.9, y + 0.3, 0.02) - y) > 0.04)) continue; // flat ground under it
    if ([...queryBoxes(box.x0, box.z0, box.x1, box.z1)].some((b) => b.x1 > box.x0 && b.x0 < box.x1 && b.z1 > box.z0 && b.z0 < box.z1 && b.y1 > y + 0.05 && b.y0 < box.y1)) continue;
    if (all.some(([a, h, b]) => Math.abs(h - y) < 1 && a > box.x0 - 0.2 && a < box.x1 + 0.2 && b > box.z0 - 0.2 && b < box.z1 + 0.2)) continue; // on nobody's way
    const s = hyp(cx - p.x, cz - p.z) - (ceilingAbove(cx, cz, y + 1, 0.1) < 98 ? 3 : 0); // near the middle of the post, under a roof if there is one
    if (s < score && !efcCall('armour:road', box) && !efcBoxShuts(box)) { score = s; best = { x: cx, y, z: cz, yaw: Math.atan2(-dx, -dz), box }; }
  }
  return best;
}
function efcPmuPick() {
  const op = EFC_LOYA_RAID.op, rnd = efcRng((op && op.seed) || Math.floor(Math.random() * 1e9)), used = EFC.wd.used || [];
  const L = (efcCall('warden:posts') || []).filter((p) => p.members.some((b) => b.alive && !b.off)).map((p) => ({ p, k: rnd() + (used.some((u) => hyp(u.x - p.x, u.z - p.z) < EFC_PMU.away) ? 1 : 0) })).sort((a, b) => a.k - b.k);
  for (const low of [false, true]) for (const { p } of L) { const s = efcPmuSpot(p, low); if (s) return Object.assign(s, { p, first: Math.floor(rnd() * EFC_PMU.tunes.length) }); }
  return null;
}
function efcPmuHere() {
  const op = EFC_LOYA_RAID.op;
  return efcRaidMode() && efcIsHost() && !MATCH.online && !efcConvoyMap() && !efcCall('intro:active') && !(op && (op.defend || op.prepared)) && EFC_PMU.tunes.every((id) => efcMusicUrl(id));
}
function efcPmuClear() {
  const S = EFC_PMU.set; EFC_PMU.set = null; clearInterval(EFC_PMU.watch); if (!S) return;
  scene.remove(S.root); efcRuntimeBoxRemove('post-music');
  if (S.el) { S.el.pause(); S.el.removeAttribute('src'); } if (S.nodes) for (const n of Object.values(S.nodes)) n.disconnect();
}
function efcPmuBegin() {
  efcPmuClear(); EFC_PMU.log.length = 0; if (!efcPmuHere()) return;
  const at = efcPmuPick(); if (!at) return;
  const G = efcPmuGeo(), M = efcPmuMats(), root = new THREE.Group(), body = new THREE.Mesh(G.body, M.mat), lit = new THREE.Mesh(G.lit, M.litMat);
  body.castShadow = body.receiveShadow = true; root.add(body, lit); root.name = 'post music'; root.position.set(at.x, at.y, at.z); root.rotation.y = at.yaw; scene.add(root);
  efcRuntimeBoxAdd('post-music', at.box);
  EFC_PMU.set = Object.assign(at, { root, lit, at: new V3(at.x, at.y + 0.55, at.z), tune: at.first - 1, on: false, over: false, broken: false, start: 0, quiet: -Infinity, next: 0, el: null, nodes: null, play: false, held: false });
  EFC_PMU.watch = setInterval(efcPmuPause, 250);
}

/* ---------- The switch ---------- */
function efcPmuManned() { return EFC_PMU.set.p.members.some((b) => b.alive && !b.off); }
function efcPmuOn() {
  const S = EFC_PMU.set; S.tune = (S.tune + 1) % EFC_PMU.tunes.length; S.on = true; S.lit.visible = true; efcPmuLog('on', { tune: EFC_PMU.tunes[S.tune], post: S.p.i });
  if (!S.el) { S.el = new Audio(); S.el.preload = 'auto'; S.el.addEventListener('ended', () => { if (EFC_PMU.set === S) efcPmuEnded(); }); }
  S.el.src = efcMusicUrl(EFC_PMU.tunes[S.tune]); S.play = true;
}
function efcPmuEnded() { const S = EFC_PMU.set; if (!S.on) return; S.on = S.play = false; S.start = MATCH.time + rand(...EFC_PMU.gap); efcPmuLog('ended'); }
function efcPmuOff(why) {
  const S = EFC_PMU.set; if (!S.on) return; S.on = S.play = false; S.lit.visible = false; if (S.el) S.el.pause(); efcPmuLog('off', { why });
  if (why === 'alert' && AU.ready && sfxHas('hf_click') && S.at.distanceTo(camera.position) < 25) sfxPlay('hf_click', auOut(S.at, 0.1, 1, 1.1, 3), AU.ctx.currentTime, { gain: 0.5, rate: 0.8 });
}
/* The pause menu stops the clock, and this with it (no tick runs then), as 98k */
function efcPmuPause() {
  const S = EFC_PMU.set; if (!S || !S.el || !S.on) return;
  if (MATCH.state === 'paused') { if (!S.el.paused) { S.el.pause(); S.held = true; } } else if (S.held) { S.held = false; S.play = true; }
}
function efcPmuSound() {
  const S = EFC_PMU.set, C = EFC_PMU; if (!S.on || !AU.ctx || !AU.bus) return;
  if (!S.nodes) {
    const c = AU.ctx, N = S.nodes = { src: c.createMediaElementSource(S.el), lp: c.createBiquadFilter(), out: c.createGain(), pan: c.createPanner(), verb: c.createGain() };
    N.lp.type = 'lowpass'; N.out.gain.value = 0; N.verb.gain.value = C.verb; N.pan.panningModel = 'equalpower'; N.pan.distanceModel = 'inverse'; N.pan.refDistance = C.ref; N.pan.rolloffFactor = C.roll; N.pan.maxDistance = 400; N.pan.setPosition(S.at.x, S.at.y, S.at.z);
    N.src.connect(N.lp); N.lp.connect(N.out); N.out.connect(N.pan); N.pan.connect(AU.bus); if (AU.verb) { N.pan.connect(N.verb); N.verb.connect(AU.verb); }
  }
  // far away and behind walls it loses its top (auOut's own curve, 05-audio.js); seen from just in front of the cone
  const front = _pmuA.set(S.x + Math.sin(S.yaw) * 0.3, S.at.y, S.z + Math.cos(S.yaw) * 0.3), d = S.at.distanceTo(camera.position), open = lineClear(_pmuB.copy(camera.position), front), t = AU.ctx.currentTime;
  S.nodes.lp.frequency.setTargetAtTime(18000 * Math.pow(1400 / 18000, clamp(d / 90, 0, 1)) * (open ? 1 : C.wall.hz), t, 0.15);
  S.nodes.out.gain.setTargetAtTime(C.gain * (open ? 1 : C.wall.gain) * (EFC_LISTEN.on ? EFC_LISTEN.steps : 1), t, 0.15);
  if (S.play) { S.play = false; const p = S.el.play(); if (p && p.catch) p.catch((e) => { if (e && e.name === 'NotAllowedError' && EFC_PMU.set === S && S.on) S.play = true; }); } // refused until the first click
}
efcOn('tick', () => {
  const S = EFC_PMU.set; if (!S || S.broken || !efcRaidLive()) return;
  const now = MATCH.time; if (now < S.next) return; S.next = now + 0.2;
  if (entities.some((b) => efcLostAlerted(b, now))) { S.quiet = now; efcPmuOff('alert'); return; }
  if (!Settings.efcPostMusic) { efcPmuOff('settings'); return; }
  if (!S.on && now >= S.start && now - S.quiet > EFC_PMU.calm && !S.over) { if (efcPmuManned()) efcPmuOn(); else { S.over = true; S.lit.visible = false; efcPmuLog('nobody'); } }
  efcPmuSound();
});
efcOn('raid:begin', efcPmuBegin);
efcOn('raid:over', () => { if (EFC_PMU.set) efcPmuOff('over'); });
efcOn('match:left', efcPmuClear);

/* ---------- Broken by a bullet or a blast (as the radio set, 96d) ---------- */
function efcPmuBreak() {
  const S = EFC_PMU.set; efcPmuOff('broken'); S.broken = true; S.lit.visible = false; efcPmuLog('broken');
  const f = new V3(Math.sin(S.yaw), 0, Math.cos(S.yaw)); impactFx(S.at.clone().addScaledVector(f, 0.12), f, 'metal', false, true);
  if (AU.ready) { const o = auOut(S.at, 0.2, 0.6, 1.1, 3), t = AU.ctx.currentTime; nz(o, t, 0.12, 'bandpass', 2400, 700, 1, 0.7); tn(o, t, 0.25, 900, 90, 'square', 0.08); }
}
const efcPmuRayBase = fireRay, efcPmuBlastBase = explode;
/* eslint-disable no-global-assign */
fireRay = function (shooter, origin, dir, ...rest) {
  const S = EFC_PMU.set, hit = efcPmuRayBase(shooter, origin, dir, ...rest); if (!S || S.broken || hit) return hit;
  const w = rayWorld(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, 300, 1); if (!w || w.prop) return hit;
  const x = origin.x + dir.x * w.t, y = origin.y + dir.y * w.t, z = origin.z + dir.z * w.t, b = S.box, m = 0.02;
  if (x > b.x0 - m && x < b.x1 + m && y > b.y0 + 0.36 && y < b.y1 + m && z > b.z0 - m && z < b.z1 + m) efcPmuBreak(); // the crate under it takes any number
  return hit;
};
explode = function (p, owner, weaponName, radius, ...rest) {
  efcPmuBlastBase(p, owner, weaponName, radius, ...rest);
  const S = EFC_PMU.set; if (!S || S.broken || S.at.distanceTo(p) > (radius || 0) * 0.6) return;
  if (lineClear(_pmuB.set(p.x, p.y + 0.35, p.z), _pmuA.set(S.x + Math.sin(S.yaw) * 0.3, S.at.y + 0.1, S.z + Math.cos(S.yaw) * 0.3))) efcPmuBreak();
};
/* eslint-enable no-global-assign */
