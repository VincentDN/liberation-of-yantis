/* LoYa: the camp's fire, its guitar and what people hold (98i, 98j; GREATEST.md W16). The flames are the Molotov's (45h), the crackle too; the
   light on the faces is one of the engine's own flash lights kept burning, so no shader is compiled for it. The guitar plays the radio's
   plain guitar songs (46), coming from the player's hands; while the song has lost its voice (46b) it plays the lament without it.
   With nobody there to play, a radio stands in its place. */
const EFC_FIRE = { g: null, t: 0, lightT: 0, smokeT: 0, snd: null, stump: null, song: null, r: 0.62 };
function efcHomeFireBuild() {
  const F = EFC_FIRE, x = EFC_FOLK.fire.x, z = EFC_FOLK.fire.z; efcHomeFireClear();
  F.p = new V3(x, gy0(x, z) + 0.06, z); F.t = 0; F.g = efcMolotovFlames(F); F.g.name = 'camp fire'; F.g.children.slice().forEach((m, i) => { if (Math.floor(i / 2) % 5 > 1) F.g.remove(m); }); efcHomeFlames(); // two flames in five: a pool of fuel burns denser
  const s = EFC_FOLK.seats.find((q) => q.stump), wood = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x5b4631).convertSRGBToLinear(), roughness: 1, flatShading: true }), top = wood.clone(); top.color.setHex(0xa98a5e).convertSRGBToLinear();
  F.stump = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.25, 0.46, 9), [wood, top, wood]); F.stump.position.set(s.x, gy0(s.x, s.z) + 0.23, s.z); F.stump.castShadow = F.stump.receiveShadow = true; scene.add(F.stump);
}
function efcHomeFireClear() {
  const F = EFC_FIRE; efcMolotovFlamesDrop(F);
  if (F.stump) { scene.remove(F.stump); F.stump.geometry.dispose(); F.stump.material.forEach((m) => m.dispose()); F.stump = null; }
}
/* A fire of logs, not of fuel: narrow, higher in the middle */
function efcHomeFlames() {
  const F = EFC_FIRE; efcMolotovFlamesStep(F, F.r);
  for (const m of F.g.children) { const u = m.userData, k = 1.35 - Math.hypot(u.x, u.z); m.scale.y *= 0.55 + 0.75 * k; m.scale.x *= 0.8; m.scale.z *= 0.8; }
}
function efcHomeFireStep(dt) {
  const F = EFC_FIRE; if (!F.g) return; const still = efcFoxStill(); if (!still || !F.t) { F.t += dt; efcHomeFlames(); }
  if ((F.lightT -= dt) <= 0) { F.lightT = 0.1; flashLight(_efcFolk.v.set(F.p.x, F.p.y + 0.75, F.p.z), still ? 2.3 : rand(2.0, 2.7), 9, 0.3, 0xff8a3c); }
  if (!still && (F.smokeT -= dt) <= 0 && typeof FX !== 'undefined' && FX) { F.smokeT = 0.5; const a = rand(0, TAU); FX.add.spawn(F.p.x + Math.cos(a) * 0.15, F.p.y + 0.5, F.p.z + Math.sin(a) * 0.15, rand(-0.2, 0.2), rand(0.7, 1.5), rand(-0.2, 0.2), rand(0.8, 1.6), 0.02, 0.006, 3, 1.4, 0.35, 0.9, -0.2, 6, 0.4); } // a spark
}

/* ---------- What they hold ---------- */
const efcHomeMat = (hex, o = {}) => new THREE.MeshStandardMaterial({ color: new THREE.Color(hex).convertSRGBToLinear(), roughness: 0.85, flatShading: true, ...o });
/* A guitar, low-poly: the neck along -x, the strings towards -z, the middle of the body at the origin */
function efcHomeGuitar() {
  const g = new THREE.Group(), s = new THREE.Shape(), add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const pts = [[0.23, 0], [0.2, 0.13], [0.1, 0.18], [-0.01, 0.14], [-0.06, 0.12], [-0.12, 0.135], [-0.2, 0.11], [-0.235, 0]];
  s.moveTo(...pts[0]); for (const p of pts.slice(1)) s.lineTo(...p); for (const [x, y] of pts.slice(1, -1).reverse()) s.lineTo(x, -y); s.closePath();
  const side = efcHomeMat(0x5a3018), face = efcHomeMat(0xb9853f), dark = efcHomeMat(0x23160d), str = efcHomeMat(0xc9c2ae, { roughness: 0.4 });
  add(new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false }), [face, side], 0, 0, -0.045);
  const hole = add(new THREE.CircleGeometry(0.045, 10), dark, -0.05, 0, -0.047); hole.rotation.y = Math.PI;
  add(new THREE.BoxGeometry(0.42, 0.05, 0.022), dark, -0.4, 0, -0.045); add(new THREE.BoxGeometry(0.13, 0.066, 0.018), side, -0.66, 0, -0.034); add(new THREE.BoxGeometry(0.022, 0.1, 0.012), dark, 0.11, 0, -0.05);
  for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(0.72, 0.0016, 0.0016), str, -0.25, (i - 2.5) * 0.0075, -0.0595).castShadow = false;
  return g;
}
const EFC_STRUM = { at: [0.12, 0.76, -0.3], bpm: 92 };
/* The strumming hand, down and up on the beat */
function efcHomeStrum(t) { const A = EFC_STRUM.at, p = t * EFC_STRUM.bpm / 60 * Math.PI * 2, k = 0.6 * Math.sin(p) + 0.4 * Math.sin(p * 0.5 + 0.7); return [A[0] + 0.012 * Math.cos(p), A[1] + 0.045 * k, A[2]]; }
function efcHomeProp(e, kind) {
  const F = EFC_FOLK, q = new THREE.Quaternion(), local = (o, x, y, z, rx, ry, rz) => { // fixed in the figure's own frame
    const off = new V3(x, y, z).applyAxisAngle(UP, e.yaw).add(e.pos); o.position.copy(off); o.quaternion.setFromAxisAngle(UP, e.yaw).multiply(q.setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'))); F.group.add(o); };
  if (kind === 'guitar') local(efcHomeGuitar(), 0.1, 0.76, -0.225, 0.1, 0.12, -0.3);
  else if (kind === 'mug') {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.085, 8), efcHomeMat(0x8d9188, { metalness: 0.4, roughness: 0.5 })); m.castShadow = true; F.group.add(m);
    e.props.push({ step: () => { const J = e.model.J, a = J[J_HAR]; m.position.copy(a).addScaledVector(_efcFolk.v.subVectors(a, J[J_ELR]).normalize(), 0.09); m.position.y += 0.03; } });
  } else { // their rifle, as it lies on the range's table (buildWorldGun): its geometry and materials belong to every gun of its kind
    const G = buildWorldGun('ak47').group; setGunLod(G, true); G.traverse((m) => { m.userData.efcShared = true; });
    if (kind === 'rifle') local(G, 0.02, 0.62, -0.3, 0, Math.PI / 2, 0.5); else local(G, 0.02, 1.08, -0.24, -0.45, 1.0, 0);
  }
}

/* ---------- Sound ---------- */
/* Nobody fit to play the guitar: the range's old valve radio (66-efc-range-radio.js) stands on the player's stump and plays the same songs,
   softly, so the camp is never silent (Vincent, 22 Dec 2026: "always something playing"). In EFC_FOLK.group, which clears it */
function efcHomeRadioBuild() {
  const F = EFC_FOLK, s = F.seats[0]; if (F.list.some((e) => e.pose === 'guitar')) return;
  const obj = EFCR.obj, glow = EFCR.glow, R = efcRadioBuild().obj; EFCR.obj = obj; EFCR.glow = glow; // the range keeps its own set
  R.name = 'camp radio'; R.position.set(s.x, gy0(s.x, s.z) + 0.461, s.z); R.rotation.y = Math.atan2(F.fire.x - s.x, F.fire.z - s.z); F.group.add(R);
}
function efcHomeSoundStart() {
  const F = EFC_FIRE;
  const el = new Audio(); el.preload = 'auto'; F.song = { el, nodes: null, id: '', gap: 0, radio: !EFC_FOLK.list.some((e) => e.pose === 'guitar') }; el.addEventListener('ended', () => { if (F.song) F.song.gap = 5; }); efcHomeSongNext(); F.watch = setInterval(efcHomeSoundPause, 250);
}
function efcHomeSongNext() {
  const S = EFC_FIRE.song; if (!S) return; const L = efcMissingLeft() > 0 ? ['radio-lailo-a'] : EFC_SONGS.plain.slice(0, 6), P = L.filter((id) => efcMusicUrl(id) && (L.length < 2 || id !== S.id)); if (!P.length) return;
  S.id = pick(P); S.el.src = efcSongUrl(S.id); S.gap = 0; S.play = true;
}
function efcHomeSoundStep(dt) {
  const F = EFC_FIRE, S = F.song; if (typeof AU === 'undefined' || !AU.ctx || !AU.bus) return;
  if (!F.snd && F.p) F.snd = efcMolotovLoopStart(F.p, false);
  if (!S) return;
  if (S.gap > 0 && (S.gap -= dt) <= 0) efcHomeSongNext();
  if (!S.nodes) {
    const c = AU.ctx, N = S.nodes = { src: c.createMediaElementSource(S.el), out: c.createGain(), pan: c.createPanner() }, a = EFC_FOLK.seats[0];
    N.pan.panningModel = 'equalpower'; N.pan.distanceModel = 'inverse'; N.pan.refDistance = 3; N.pan.rolloffFactor = 1.1; N.pan.maxDistance = 200; N.pan.setPosition(a.x, gy0(a.x, a.z) + 0.8, a.z);
    if (S.radio) { // a small speaker's band
      N.hp = c.createBiquadFilter(); N.hp.type = 'highpass'; N.hp.frequency.value = 300; N.lp = c.createBiquadFilter(); N.lp.type = 'lowpass'; N.lp.frequency.value = 3400;
      N.src.connect(N.hp); N.hp.connect(N.lp); N.lp.connect(N.out);
    } else N.src.connect(N.out);
    N.out.connect(N.pan); N.pan.connect(AU.bus);
  }
  S.nodes.out.gain.value = Math.min(1, efcMusicLevel() * (S.radio ? 1.1 : 1.6));
  if (S.play) { S.play = false; const p = S.el.play(); if (p && p.catch) p.catch(() => { S.play = !!EFC_FIRE.song; }); } // refused until the first click: asked again
}
/* The pause menu stops the clock and the song with it (no logic step runs then) */
function efcHomeSoundPause() { const S = EFC_FIRE.song; if (!S) return; if (MATCH.state === 'paused') { if (!S.el.paused) { S.el.pause(); S.held = true; } } else if (S.held) { S.held = false; S.play = true; } }
function efcHomeSoundStop() {
  const F = EFC_FIRE; clearInterval(F.watch); efcMolotovLoopStop(F.snd); F.snd = null; const S = F.song; F.song = null; if (!S) return;
  S.el.pause(); S.el.removeAttribute('src'); if (S.nodes) for (const n of Object.values(S.nodes)) n.disconnect();
}
