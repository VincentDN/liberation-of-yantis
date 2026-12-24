/* Kaiser Cat on the Tutorial & Firing Range (ROADMAP S31, Vincent's Sheepdog cards of 9 and 11 Dec): the game's developer, in his cat
   mask, leans on the yellow rail of the shooting platform with a speech bubble over his head; looking at him shows "Kaiser Cat, Game
   developer" and F talks to him (66-efc-range-fox-talk.js). Behind him "Grey, tester" leans on the wall, one boot against it, smoking.
   Both are militia bodies (makeSoldier on a 'loya~' look) posed by hand: the poses are data below (metres, in the figure's own frame:
   feet on the floor at the origin, facing -z), placed on the platform and turned to face the range. Arms keep their bone lengths; knees
   and Grey's smoking arm use the engine's two-bone solver. Under reduced motion they hold still (no breathing, no smoke, no bob). */
const EFC_FOX = {
  floor: 0.7, // the platform's deck (efcRangePlatform)
  yaw: -Math.PI / 2, // both face +x, the range's middle
  fox: {
    at: [-3.83, 16.2], // the rail's centre line is at x -3.33: his forearms lie on it
    pel: [0, 0.9, 0.02], che: [0, 1.25, -0.27], head: [0, 0.172, -0.075],
    elbow: { L: [-0.2, 1.045, -0.48], R: [0.2, 1.045, -0.48] }, hand: { L: [0.05, 1.05, -0.56], R: [-0.05, 1.085, -0.57] },
    foot: { L: [-0.13, 0.077, 0.1], R: [0.1, 0.077, -0.13] }, fy: [0.25, -0.35],
    look: { pitch: -0.18, near: 7, max: 1.0 }, // looks down the range; turns his head to a player within near metres (max radians off his front)
  },
  grey: {
    at: [-6.33, 14.7], // back on the left-hand wall (x -6.5)
    pel: [0, 0.95, 0.0], che: [0, 1.39, 0.06], head: [0, 0.185, -0.015],
    elbow: { L: [-0.16, 1.1, -0.06] }, hand: { L: [0.09, 1.07, -0.13], rest: [0.15, 1.27, -0.2], draw: [0.03, 1.44, -0.17] },
    foot: { L: [-0.1, 0.077, -0.2], R: [0.11, 0.37, 0.07] }, fy: [0.3, 0.6],
    look: [0.35, -0.08], // head turned a little towards Kaiser Cat and the range (yaw, pitch)
    smoke: { period: 11, draw: [1.2, 3.4], exhale: 4.2 }, // seconds in the loop: hand up, hand down; the breath out
  },
  collide: [[-4.25, -3.4, 15.85, 16.6], [-6.5, -6.0, 14.4, 15.05]], // x0, x1, z0, z1 on the deck: soldiers stop, rounds and sight pass
  figs: [], hits: [], t: 0, talked: false,
};

/* ---------- Level: the two collision blocks (built with the map) ---------- */
function efcFoxLevel() {
  for (const [x0, x1, z0, z1] of EFC_FOX.collide) COL.push({ x0, x1, y0: EFC_FOX.floor, y1: EFC_FOX.floor + 1.8, z0, z1, m: 'dirt', ray: false, noRay: true });
}

/* ---------- Posing ---------- */
const _efcFox = { v: new V3(), w: new V3(), q: new THREE.Quaternion(), e: new THREE.Euler(0, 0, 0, 'YXZ') };
const efcFoxP = (a, out = new V3()) => out.set(a[0], a[1], a[2]);
/* Joints of a figure in its own frame from its pose data, with breath (0..1 phase) and the smoking hand at h (or null) */
function efcFoxJoints(D, breath, h) {
  const J = []; for (let i = 0; i < 15; i++) J.push(new V3());
  const b = Math.sin(breath * TAU) * 0.004;
  efcFoxP(D.pel, J[J_PEL]); efcFoxP(D.che, J[J_CHE]); J[J_CHE].y += b;
  J[J_CHE].sub(J[J_PEL]).setLength(SD.trunk).add(J[J_PEL]);
  J[J_HEAD].copy(J[J_CHE]).add(efcFoxP(D.head, _efcFox.v));
  for (const sx of [-1, 1]) {
    const S = SIDE_B(sx), k = sx < 0 ? 'L' : 'R';
    J[S.jSh].copy(J[J_CHE]).add(_efcFox.v.set(sx * SD.shX, SD.shY, SD.shZ));
    const hand = sx > 0 && h ? h : D.hand[k];
    if (D.elbow[k]) {
      J[S.jEl].copy(efcFoxP(D.elbow[k], _efcFox.v).sub(J[S.jSh]).setLength(SD.ua).add(J[S.jSh]));
      J[S.jHa].copy(efcFoxP(hand, _efcFox.v).sub(J[S.jEl]).setLength(SD.fa).add(J[S.jEl]));
    } else {
      const pole = J[S.jSh].clone().add(_efcFox.v.set(sx * 0.35, -0.45, 0.15));
      ik2(J[S.jSh], efcFoxP(hand, new V3()), SD.ua, SD.fa, pole, J[S.jEl], J[S.jHa]);
    }
    J[S.jHi].copy(J[J_PEL]).add(_efcFox.v.set(sx * SD.hipX, SD.hipY, 0));
    const pole = J[S.jHi].clone().add(_efcFox.v.set(sx * 0.05, -0.1, -1));
    ik2(J[S.jHi], efcFoxP(D.foot[k], new V3()), SD.thigh, SD.shin, pole, J[S.jKn], J[S.jFt]);
  }
  return J;
}
/* Into the world: turned by EFC_FOX.yaw about the figure's origin, then set on the deck at its spot */
function efcFoxPlace(F, J) {
  const [x, z] = F.D.at;
  for (let i = 0; i < 15; i++) F.M.J[i].copy(J[i]).applyAxisAngle(UP, EFC_FOX.yaw).add(_efcFox.v.set(x, EFC_FOX.floor, z));
  layoutSoldier(F.M, true);
}
/* Head turned by yaw and pitch (radians) from the figure's front, on top of the neck's own lean */
function efcFoxHead(F, yaw, pitch) {
  const H = F.M.bones[SB.HEA];
  _efcFox.q.setFromEuler(_efcFox.e.set(pitch, EFC_FOX.yaw + yaw, 0));
  H.quaternion.copy(_efcFox.q).multiply(soldierRest().q[SB.HEA]);
  H.updateMatrixWorld(true);
}

/* ---------- Build and clear (with the range's things to look at, efcRangeGunsBuild / efcRangeGunsClear) ---------- */
function efcFoxFigure(key) {
  const D = EFC_FOX[key], look = efcLoyaLookClean(EFC_FOX_LOOK[key], 'r1'), skin = efcLoyaSkinId(look), M = makeSoldier(skin, 0, 'ak47');
  // neither friend nor foe: a body material of their own (cached as relation 'npc'), the friendly tone and the recognition bands in
  // plain dark cloth instead of green or red; the head keeps the friendly one
  const mat = soldierMaterial(skin, 'npc');
  skinTone(skin, 0, mat.color); mat.userData.skU?.tag?.value.setHex(0x3a3a31).convertSRGBToLinear();
  M.lod.mat = mat; for (const k of ['hi', 'lo']) if (M.lod[k]) M.lod[k].material = mat;
  M.gun.visible = false; M.fp = [0, 0]; M.fy = D.fy.slice();
  setSoldierLod(M, true);
  M.root.name = key === 'fox' ? 'Kaiser Cat' : 'Grey';
  return { key, D, M, yaw: 0, pitch: key === 'fox' ? D.look.pitch : D.look[1] };
}
function efcFoxBuild(grp) {
  efcFoxClear();
  try {
    const fox = efcFoxFigure('fox'), grey = efcFoxFigure('grey');
    EFC_FOX.figs = [fox, grey];
    fox.mask = efcFoxMask(); fox.M.bones[SB.HEA].add(fox.mask);
    fox.bubble = efcFoxBubble(); efcFoxBubbleText(fox.bubble, EFC_FOX.talked ? '...' : '!'); scene.add(fox.bubble);
    grey.cig = efcFoxCigarette(); scene.add(grey.cig);
    grey.smoke = efcFoxSmoke(); scene.add(grey.smoke);
    efcFoxStep(0);
    // things to look at: Kaiser Cat (F talks) and Grey (name only)
    for (const [F, kind, name, role, box] of [[fox, 'npc', 'Kaiser Cat', 'Game developer', [0.7, 1.1, 0.8]], [grey, 'tag', 'Grey', 'Tester', [0.6, 1.8, 0.7]]]) {
      const hit = new THREE.Mesh(new THREE.BoxGeometry(...box), new THREE.MeshBasicMaterial());
      hit.position.set(F.D.at[0], EFC_FOX.floor + (kind === 'npc' ? 1.25 : 0.9), F.D.at[1]); hit.visible = false; grp.add(hit);
      const it = { kind, wkey: F.key, name, role, pistol: false, obj: hit, hit, meshes: [] };
      hit.userData.gun = it; EFC_RANGE.guns.push(it); EFC_FOX.hits.push(it);
    }
  } catch (e) { console.error('[efc] range: no Kaiser Cat', e); efcFoxClear(); }
}
function efcFoxClear() {
  if (typeof efcFoxTalkClose === 'function') efcFoxTalkClose(true);
  for (const F of EFC_FOX.figs) {
    efcSoldierDrop(F.M);
    if (F.mask) { F.mask.geometry.dispose(); F.mask.material.dispose(); }
    for (const o of [F.bubble, F.cig, F.smoke]) if (o) { scene.remove(o); o.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) { m.material.map?.dispose?.(); m.material.dispose(); } }); }
  }
  EFC_FOX_SMOKE_TEX = null; EFC_FOX.figs = []; EFC_FOX.hits = [];
}

/* ---------- Every frame ---------- */
const EFC_FOX_STILL = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null; // (asked once: the camp's people read it a dozen times a picture)
function efcFoxStill() { return !!EFC_FOX_STILL && EFC_FOX_STILL.matches; }
function efcFoxStep(dt) {
  const [fox, grey] = EFC_FOX.figs; if (!fox) return;
  const still = efcFoxStill(); if (!still) EFC_FOX.t += dt;
  const t = EFC_FOX.t;
  // Kaiser Cat: breathes, looks down the range, turns his head to a player nearby (always while talking)
  efcFoxPlace(fox, efcFoxJoints(fox.D, t / 4.2, null));
  let ty = 0, tp = fox.D.look.pitch;
  const me = typeof PL !== 'undefined' && PL.ent && PL.ent.pos, hj = fox.M.J[J_HEAD];
  if (me) {
    const dx = me.x - hj.x, dz = me.z - hj.z, d = Math.hypot(dx, dz);
    if (d < fox.D.look.near || EFC_FOX.talking) {
      ty = clamp(Math.atan2(-dx, -dz) - EFC_FOX.yaw, -fox.D.look.max, fox.D.look.max);
      ty = Math.atan2(Math.sin(ty), Math.cos(ty));
      tp = clamp(Math.atan2(me.y + 1.6 - hj.y, d), -0.6, 0.3);
    }
  }
  const k = still ? 1 : 1 - Math.exp(-4 * dt);
  fox.yaw += (ty - fox.yaw) * k; fox.pitch += (tp - fox.pitch) * k;
  efcFoxHead(fox, fox.yaw, fox.pitch);
  fox.bubble.position.copy(hj); fox.bubble.position.y += 0.42 + (still ? 0 : Math.sin(t * 2.2) * 0.02);
  fox.bubble.visible = !EFC_FOX.talking;
  // Grey: the cigarette goes to his lips once a loop, then down by his chest; the ember glows on the draw, smoke comes out after
  const S = grey.D.smoke, p = still ? 0 : t % S.period, up = smoothstep(S.draw[0] - 0.6, S.draw[0], p) * (1 - smoothstep(S.draw[1], S.draw[1] + 0.8, p));
  const h = efcFoxP(grey.D.hand.rest, new V3()).lerp(efcFoxP(grey.D.hand.draw, _efcFox.w), up).toArray();
  efcFoxPlace(grey, efcFoxJoints(grey.D, t / 5 + 0.3, h));
  efcFoxHead(grey, grey.D.look[0] * (1 - up), grey.D.look[1] + 0.12 * up);
  efcFoxCigStep(grey, up, p, dt, still);
}
/* The cigarette between his fingers, across the end of his forearm; the ember and the smoke */
function efcFoxCigStep(grey, up, p, dt, still) {
  const J = grey.M.J, S = SIDE_B(1), cig = grey.cig, fd = _efcFox.v.subVectors(J[S.jHa], J[S.jEl]).normalize();
  const out = _efcFox.w.crossVectors(fd, UP).normalize().negate();
  cig.position.copy(J[S.jHa]).addScaledVector(fd, 0.085).addScaledVector(out, 0.025);
  cig.quaternion.setFromUnitVectors(UP, out.addScaledVector(UP, 0.35).normalize());
  const ember = cig.userData.ember, glow = smoothstep(grey.D.smoke.draw[0], grey.D.smoke.draw[0] + 0.5, p) * (1 - smoothstep(grey.D.smoke.draw[1] - 0.4, grey.D.smoke.draw[1], p));
  ember.material.emissiveIntensity = 1 + 3 * glow;
  if (still || !grey.smoke) { if (grey.smoke) grey.smoke.visible = false; return; }
  grey.smoke.visible = true;
  ember.updateMatrixWorld(true);
  const tip = ember.getWorldPosition(new V3());
  grey.wisp = (grey.wisp || 0) - dt;
  if (grey.wisp <= 0 && up < 0.5) { grey.wisp = 0.45; efcFoxPuff(grey.smoke, tip, new V3(0, 0.22, 0), 0.22, 0.02, 0.12, 2.6); }
  const ex = grey.D.smoke.exhale, last = grey.lastP || 0; grey.lastP = p;
  if (p >= ex && p < ex + 1.2 && Math.floor((p - ex) / 0.2) !== Math.floor((last - ex) / 0.2)) {
    const fw = new V3(0, 0, -1).applyAxisAngle(UP, EFC_FOX.yaw + grey.D.look[0]), mouth = J[J_HEAD].clone().addScaledVector(fw, 0.11);
    mouth.y -= 0.06;
    const dir = fw.multiplyScalar(0.45); dir.y = 0.12;
    efcFoxPuff(grey.smoke, mouth, dir, 0.32, 0.05, 0.3, 2.4);
  }
  efcFoxSmokeStep(grey.smoke, dt);
}
efcOn('tick', (dt) => { if (EFC_RANGE.active && EFC_FOX.figs.length) { try { efcFoxStep(dt); } catch (e) { console.error('[efc] range: Kaiser Cat', e); EFC_FOX.figs.length = 0; } } });
