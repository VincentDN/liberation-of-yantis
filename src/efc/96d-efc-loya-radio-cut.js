/* W7 Cut the enemy radio (Vincent, 22 Dec 2026: "the greatest insurgency warfare simulator meets extraction shooter"). Every raid map has one
   long-range radio set, at the post that talks to HQ. While it stands, HQ answers the raid (S53, 96-efc-loya-escalation.js); destroy it and
   the squads, mortars and drones stop for the rest of the raid. A port of Partisan's radio mast:
   - 150 points of damage, from bullets or a blast (damageTarget, convoy/sim-combat.js); here also by hand: hold F, slower but silent;
   - once it is down no reinforcement call goes out and a squad still on its way is lost (reinforce, convoy/ai-squad.js: radioDown). Shells
     and drones already in the air still arrive;
   - word only travels by voice (shareLocal, convoy/sim-comms.js): a post that goes quiet is no longer missed over the net (40b), and HQ is
     not heard again. The Wardens' own handsets still work inside a post.
   Finding it: it crackles close by, and while the player listens (hold 1) his own radio shows where theirs stands. Only the player's bullets
   count, and any blast that is not the Occupier's. Solo and host only, like the escalation it cuts.
   Another map: add its set to EFC_CUT_AT; a map without an entry has none, and HQ cannot be cut off there. */
const EFC_CUT = {
  hp: 150, hold: 2.5, reach: 1.7, // points (Partisan's mast), seconds of F, metres
  half: [0.46, 0.3], h: 1.32, // its box: along x, along z, height without the antenna
  hear: 16, // metres: its crackle
  set: null, down: false, near: false, holdT: -1, el: null, mark: null, hinted: false, hum: 0, geo: null, mat: null, litMat: null, log: null,
};
/* Map id: x, floor y (null: the ground), z, yaw (the front, with the dials, looks along sin yaw, cos yaw) */
const EFC_CUT_AT = {
  claudov: [11.5, 0, -45.37, 0], // back wall of the warehouse
  simoun: [-3.5, 2.3, 26.05, 0], // south camp
  meltem: [-4.33, 0, 2.5, 4.712], // beside the chapel door, on the square
  lotissement: [-6.97, 0, 11.5, 1.571], // porch of the house west of the post
  embruns: [4.37, 0, 3.5, 4.712], // behind the fish market
  givre: [-5.5, 2.5, 7.33, 0], // end of the station's upper passage
  floreal: [14.17, 0, 1.5, 4.712], // foot of the east building
  tephra: [30.97, 0, 9.5, 4.712], // behind the water tank
  sable: [13.5, 0, 14.33, 0], // the shop
  outpost: [11.5, 0, 15.37, 3.142], // HQ hall, beside the radio desks
  village: [-0.2, 0, -18.6, 4.712], // the school's classroom, beside the teacher's desk
  roadblock: [9.3, 0.16, -12.75, 1.571], // command post, between the map table and the hearth
  elatos: [8.63, 3.65, 33.5, 1.571], // headquarters, ground floor
  river: [-37.62, 8.8, 14.2, 1.571], // customs hall, operations room upstairs (place given by the map's builder)
}; // Lykos pass and the forest road (the convoys) have no post with a set: nothing to cut there

/* ---------- The model: a steel rack with two sets, a hand microphone, a battery box and a whip antenna; front along +z ---------- */
function efcCutGeo() {
  if (EFC_CUT.geo) return EFC_CUT.geo;
  const Z = Math.PI / 2, make = (dead) => {
    const olive = dead ? 0x24231d : 0x4d5538, dark = dead ? 0x100f0d : 0x23261f, steel = dead ? 0x1d1b19 : 0x343832, pale = dead ? 0x2b2925 : 0x8f8b78, P = [];
    const B = (w, h, d, c, x, y, z, rx, ry, rz) => P.push([efcWmBox(w, h, d), c, efcWmM(x, y, z, rx, ry, rz)]), Y = (r, l, c, x, y, z, rx, ry, rz, n) => P.push([efcWmCyl(r, l, n || 8), c, efcWmM(x, y, z, rx, ry, rz)]);
    for (const x of [-0.42, 0.42]) for (const z of [-0.24, 0.24]) B(0.035, 1.3, 0.035, steel, x, 0.65, z);
    for (const y of [0.1, 0.5, 0.92]) B(0.88, 0.03, 0.52, steel, 0, y, 0);
    B(0.4, 0.26, 0.36, dark, -0.18, 0.245, 0); B(0.05, 0.03, 0.05, pale, -0.28, 0.39, 0.08); B(0.05, 0.03, 0.05, pale, -0.08, 0.39, 0.08); // battery
    // lower set: a wide receiver, slipped off its shelf when dead
    const q = dead ? 0.16 : 0, s = dead ? -0.14 : 0;
    B(0.78, 0.34, 0.42, olive, 0, 0.69 + s * 0.3, 0.01 + q * 0.6, q, 0, s); B(0.7, 0.26, 0.02, dark, 0, 0.69 + s * 0.3, 0.225 + q * 0.6, q, 0, s);
    if (!dead) { for (const x of [-0.24, -0.08]) Y(0.05, 0.03, pale, x, 0.74, 0.245, Z, 0, 0, 10); for (const x of [-0.28, -0.18, -0.08, 0.02]) Y(0.018, 0.03, steel, x, 0.62, 0.245, Z, 0, 0, 6); B(0.2, 0.16, 0.012, 0x15170f, 0.2, 0.7, 0.24); }
    // upper set, with handles
    B(0.56, 0.3, 0.38, olive, -0.1, 1.09, dead ? -0.02 : 0, dead ? -0.2 : 0, 0, dead ? 0.1 : 0);
    if (!dead) { B(0.5, 0.23, 0.02, dark, -0.1, 1.09, 0.195); for (const x of [-0.34, 0.14]) B(0.02, 0.2, 0.05, steel, x, 1.09, 0.22); Y(0.06, 0.03, pale, -0.18, 1.1, 0.215, Z, 0, 0, 12); for (const y of [1.04, 1.14]) Y(0.02, 0.03, steel, 0.02, y, 0.215, Z, 0, 0, 6); }
    // hand microphone on its hook, its lead; the cables hang loose when dead
    B(0.07, 0.17, 0.05, dark, 0.33, dead ? 0.98 : 1.08, 0.2, 0, 0, dead ? 1.3 : 0.12); Y(0.009, dead ? 0.8 : 0.42, dark, 0.36, dead ? 0.55 : 0.88, 0.27, 0.12, 0, 0.05, 5);
    if (dead) for (const x of [-0.3, -0.05, 0.16]) Y(0.008, 0.5, dark, x, 0.42, 0.29, 0.3, 0, x, 5);
    // whip antenna on the rack's back corner; bent over when dead
    Y(0.03, 0.1, dark, 0.38, 1.36, -0.2);
    if (dead) { Y(0.008, 0.3, steel, 0.38, 1.52, -0.2, 0, 0, 0, 5); Y(0.007, 0.75, steel, 0.65, 1.42, -0.2, 0, 0, 2.1, 5); } else Y(0.008, 0.95, steel, 0.38, 1.85, -0.2, 0, 0, 0, 5);
    const g = efcWmMerge(P); g.userData.efcKeep = true; return g;
  };
  const lit = efcWmMerge([[efcWmBox(0.17, 0.12, 0.004), 0xffa030, efcWmM(0.2, 0.7, 0.249)], [efcWmCyl(0.014, 0.012, 8), 0xff2a18, efcWmM(0.09, 1.17, 0.21, Z)], [efcWmBox(0.07, 0.016, 0.004), 0x46e070, efcWmM(0.08, 1.02, 0.207)]]);
  lit.userData.efcKeep = true;
  return (EFC_CUT.geo = { live: make(false), dead: make(true), lit });
}

/* Kept from raid to raid: a new material would have its shader built in the middle of one */
function efcCutMats() {
  EFC_CUT.mat ??= csmMaterial(volumeLit(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.8, metalness: 0.1 }))); // in the light and shadow of its room
  EFC_CUT.litMat ??= new THREE.MeshBasicMaterial({ vertexColors: true });
  return EFC_CUT;
}
efcRaidWarm((W) => { if (!EFC_CUT_AT[W.map]) return; const G = efcCutGeo(), M = efcCutMats(); W.mesh(G.live, M.mat); W.mesh(G.lit, M.litMat); });

/* ---------- Placing it ---------- */
function efcCutHere() { return efcRaidMode() && efcIsHost() && !MATCH.online && typeof MAPL !== 'undefined' && !!EFC_CUT_AT[MAPL.id] && !efcCall('intro:active'); }
function efcCutClear() {
  const S = EFC_CUT.set; if (S) { scene.remove(S.root); efcRuntimeBoxRemove('radio-set'); }
  Object.assign(EFC_CUT, { set: null, down: false, was: false, near: false, holdT: -1, hinted: false, hum: 0 }); efcCutPrompt(''); efcCutMark();
}
function efcCutBegin() {
  efcCutClear(); if (!efcCutHere()) return;
  const [x, y0, z, yaw] = EFC_CUT_AT[MAPL.id], y = y0 === null ? gy0(x, z) : y0, G = efcCutGeo(), root = new THREE.Group(), mk = (g, mat) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; root.add(m); return m; };
  const { mat, litMat } = efcCutMats(), live = mk(G.live, mat), dead = mk(G.dead, mat), lit = mk(G.lit, litMat);
  root.name = 'radio set'; dead.visible = false; lit.castShadow = false; root.position.set(x, y, z); root.rotation.y = yaw; scene.add(root);
  const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), hx = EFC_CUT.half[0] * c + EFC_CUT.half[1] * s, hz = EFC_CUT.half[0] * s + EFC_CUT.half[1] * c;
  const box = { x0: x - hx, x1: x + hx, y0: y, y1: y + EFC_CUT.h, z0: z - hz, z1: z + hz, m: 'metal' };
  efcRuntimeBoxAdd('radio-set', box);
  EFC_CUT.set = { x, y, z, yaw, hp: EFC_CUT.hp, root, live, dead, lit, box, at: new V3(x, y + 0.9, z) };
  const op = EFC_LOYA_RAID.op; // silenced in a raid here less than a day ago (W107): it stands there dead
  if (op && op.radioSilent && !op.quick) { EFC_CUT.down = EFC_CUT.was = EFC_RADIO_CHATTER.held = true; EFC_CUT.set.hp = 0; live.visible = lit.visible = false; dead.visible = true; }
}

/* ---------- Damage, and what stops with it ---------- */
function efcCutHurt(n, who) {
  const S = EFC_CUT.set; if (!S || EFC_CUT.down || !(n > 0)) return;
  S.hp -= n; if (S.hp <= 0) efcCutDown(who, true);
}
function efcCutDown(who, loud) {
  const S = EFC_CUT.set, E = EFC_ESC; if (!S || EFC_CUT.down) return;
  EFC_CUT.down = true; EFC_CUT.holdT = -1; S.hp = 0; S.live.visible = S.lit.visible = false; S.dead.visible = true;
  const lost = E.jobs.filter((j) => j.k === 'squad').length;
  E.jobs = E.jobs.filter((j) => j.k !== 'squad'); // Partisan: a call the set was carrying is lost; what is in the air still lands
  E.heat = 0; E.tier = 0; efcEscPaint(); // HQ no longer hears of the raid: nothing is wanted any more
  EFC_RADIO_CHATTER.held = true; // nor does Actual come back on the net
  efcCutFx(S, loud); efcCutPrompt(''); efcCutMark();
  if (typeof hudMsg === 'function') hudMsg('Their radio is dead. HQ sends nobody else', 'none', 4);
  if (EFC_CUT.log) EFC_CUT.log.push({ t: +MATCH.time.toFixed(2), loud: !!loud, lost });
  efcEmit('radio:cut', { who: who || null, loud: !!loud, lost });
}
function efcCutFx(S, loud) {
  const f = new V3(Math.sin(S.yaw), 0, Math.cos(S.yaw)), p = S.at.clone().addScaledVector(f, EFC_CUT.half[1]);
  for (let i = 0; i < (loud ? 3 : 1); i++) impactFx(p.clone().add(new V3(rand(-0.25, 0.25), rand(-0.25, 0.3), rand(-0.2, 0.2))), f, 'metal', false, true);
  for (let i = 0; i < 4; i++) FX.smoke.spawn(p.x, p.y + 0.3, p.z, rand(-0.1, 0.1), rand(0.4, 0.9), rand(-0.1, 0.1), rand(1.6, 3), 0.15, rand(0.6, 1), 0.09, 0.085, 0.08, 0.5, 0, -0.15, 0.6, rand(-0.6, 0.6));
  if (!AU.ready) return;
  const o = auOut(S.at, 0.3, loud ? 1.1 : 0.45, 1.1, 4), t = AU.ctx.currentTime;
  for (let i = 0; i < 5; i++) nz(o, t + i * 0.07 + Math.random() * 0.03, 0.05, 'highpass', 2600, 1800, 0.8, 0.5); // the short circuit
  tn(o, t, 0.5, 1900, 60, 'sawtooth', 0.12); if (loud) nz(o, t, 0.25, 'lowpass', 1800, 300, 0.8, 0.8); // the carrier dies away
}
/* The player's bullets: whatever the world's own ray meets first, when that is the set */
const efcCutRayBase = fireRay;
// eslint-disable-next-line no-global-assign
fireRay = function (shooter, origin, dir, def, muzzle, tracer, dmgMul = 1) {
  const S = EFC_CUT.set, hit = efcCutRayBase(shooter, origin, dir, def, muzzle, tracer, dmgMul);
  if (!S || EFC_CUT.down || !shooter.isPlayer || hit) return hit;
  const w = rayWorld(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, 300, 1); if (!w || w.prop) return hit;
  const x = origin.x + dir.x * w.t, y = origin.y + dir.y * w.t, z = origin.z + dir.z * w.t, b = S.box, m = 0.02;
  if (x > b.x0 - m && x < b.x1 + m && y > b.y0 - m && y < b.y1 + m && z > b.z0 - m && z < b.z1 + m) efcCutHurt(propDamage(def, w.t) * dmgMul, shooter);
  return hit;
};
const efcCutBlastBase = explode;
// eslint-disable-next-line no-global-assign
explode = function (p, owner, weaponName, radius, maxDmg, life, roofK) {
  efcCutBlastBase(p, owner, weaponName, radius, maxDmg, life, roofK);
  const S = EFC_CUT.set; if (!S || EFC_CUT.down || !owner || owner.squad === 'w' || owner.squad === 's' || (owner !== PL.ent && efcLargeOp())) return; // (in a large battle of the campaign whether HQ is silenced is yours to decide, not a stray grenade's)
  const b = S.box, q = new V3(clamp(p.x, b.x0, b.x1), clamp(p.y, b.y0, b.y1), clamp(p.z, b.z0, b.z1)), d = q.distanceTo(p); if (d >= radius) return;
  // a wall in between shelters it: seen from just above the blast to just outside the box
  const from = new V3(p.x, p.y + 0.35, p.z), to = q.clone().add(from.clone().sub(q).setLength(0.06)); if (d > 0.45 && !lineClear(from, to)) return;
  efcCutHurt(maxDmg * (1 - d / radius) + 12, owner);
};

/* ---------- No calls without it ---------- */
const efcCutHeatBase = efcEscHeat, efcCutSquadBase = efcEscSquadCall, efcCutMortarBase = efcEscMortarCall, efcCutDroneBase = efcEscDroneCall, efcCutLostBase = efcLostCall, efcCutSayBase = efcEscSay;
/* eslint-disable no-global-assign */
efcEscHeat = function (n, why, post) { if (!EFC_CUT.down) efcCutHeatBase(n, why, post); };
efcEscSquadCall = function (post, kind) { if (!EFC_CUT.down) efcCutSquadBase(post, kind); };
efcEscMortarCall = function () { return EFC_CUT.down ? false : efcCutMortarBase(); };
efcEscDroneCall = function () { return EFC_CUT.down ? false : efcCutDroneBase(); };
efcLostCall = function (p, now) { if (!EFC_CUT.down) efcCutLostBase(p, now); };
/* The first answer from HQ in a raid tells the player what can be done about it */
efcEscSay = function (kind, post) {
  efcCutSayBase(kind, post);
  if (!EFC_CUT.set || EFC_CUT.down || EFC_CUT.hinted) return;
  EFC_CUT.hinted = true; if (typeof hudMsg === 'function') hudMsg('HQ is answering their calls. Destroy their radio set to stop it', 'none', 5);
};
/* eslint-enable no-global-assign */

/* ---------- By hand: hold F in front of it ---------- */
function efcCutReach() {
  const S = EFC_CUT.set, me = PL.ent; if (!S || EFC_CUT.down || !me.alive || me.efcDowned || MATCH.state !== 'playing' || Math.abs(me.pos.y - S.y) > 1.2) return false;
  if (typeof EFC_UIR !== 'undefined' && (EFC_UIR.panel || EFC_UIR.near)) return false; // a container within reach keeps the key
  const b = S.box, dx = clamp(me.pos.x, b.x0, b.x1) - me.pos.x, dz = clamp(me.pos.z, b.z0, b.z1) - me.pos.z; if (hyp(dx, dz) > EFC_CUT.reach) return false;
  const f = camFwd(new V3()), tx = S.x - me.pos.x, tz = S.z - me.pos.z; if ((f.x * tx + f.z * tz) / (hyp(f.x, f.z) * hyp(tx, tz) || 1) < 0.5) return false;
  return lineClear(new V3(me.pos.x, me.pos.y + 1.4, me.pos.z), new V3(S.x, S.y + EFC_CUT.h + 0.08, S.z)); // not through a wall
}
function efcCutKey(e) {
  if (keyCanon(e.code) !== 'KeyF' || (typeof CHAT !== 'undefined' && CHAT.open)) return;
  const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (e.type === 'keyup') { if (EFC_CUT.holdT >= 0) { EFC_CUT.holdT = -1; stop(); } return; }
  if (EFC_CUT.holdT >= 0) { stop(); return; }
  if (!EFC_CUT.near || !efcUseIs('radio') || e.repeat || !pointerActive()) return;
  EFC_CUT.holdT = 0; stop();
}
efcUseAdd('radio', 50, () => !!EFC_CUT.set && !EFC_CUT.down && EFC_CUT.near);
addEventListener('keydown', efcCutKey, true);
addEventListener('keyup', efcCutKey, true);
addEventListener('blur', () => { EFC_CUT.holdT = -1; });
function efcCutPrompt(text, k) {
  let el = EFC_CUT.el;
  if (!el) {
    if (!text) return; const hud = $('efcPrompt'); if (!hud || !hud.parentNode) return;
    el = EFC_CUT.el = document.createElement('div'); el.id = 'efcCutPrompt'; el.className = 'efc-prompt'; el.setAttribute('aria-live', 'polite'); el.style.top = '66%'; el.innerHTML = '<span></span><i class="efc-pbar"><i></i></i>'; hud.parentNode.insertBefore(el, hud.nextSibling);
    const css = document.createElement('style'); css.textContent = `body #hud.efc-raid.efc-hud-bodycam > :is(#efcCutPrompt, #efcCutMark) { visibility: visible; }
#efcCutMark { position: absolute; left: 0; top: 0; font: 600 calc(13 * var(--hu, 1px))/1.2 var(--hud, sans-serif); color: var(--paper, #eee); text-shadow: 0 1px 2px rgba(0,0,0,.85); text-align: center; pointer-events: none; display: none; }
#efcCutMark::before { content: ''; display: block; width: .6em; height: .6em; margin: 0 auto .25em; border-radius: 50%; background: var(--ally, #8fd06b); }`; document.head.appendChild(css);
    EFC_CUT.mark = document.createElement('div'); EFC_CUT.mark.id = 'efcCutMark'; $('hud').appendChild(EFC_CUT.mark);
  }
  if (el.dataset.t !== text) { el.dataset.t = text; if (text) el.firstChild.innerHTML = `<b>${esc(efcUseLabel())}</b>${esc(text)}`; }
  el.classList.toggle('show', !!text); const bar = el.lastChild; bar.style.display = k === undefined ? 'none' : ''; if (k !== undefined) bar.firstChild.style.transform = `scaleX(${k.toFixed(3)})`;
}
/* Listening (hold 1): the player's own radio finds theirs */
const _cutP = new V3();
function efcCutMark() {
  const S = EFC_CUT.set; if (!EFC_CUT.mark) { if (!S || !EFC_LISTEN.on) return; efcCutPrompt(' '); efcCutPrompt(''); if (!EFC_CUT.mark) return; }
  const el = EFC_CUT.mark; let on = !!S && !EFC_CUT.down && EFC_LISTEN.on && PL.ent.alive;
  if (on) { _cutP.set(S.x, S.y + 1.5, S.z).project(camera); on = _cutP.z < 1 && Math.abs(_cutP.x) < 0.97 && Math.abs(_cutP.y) < 0.95; }
  el.style.display = on ? 'block' : 'none'; if (!on) return;
  el.textContent = `Their radio ${Math.round(hyp(S.x - PL.ent.pos.x, S.z - PL.ent.pos.z))} m`;
  el.style.transform = `translate(calc(${((_cutP.x + 1) * 50).toFixed(2)}vw - 50%), calc(${((1 - _cutP.y) * 50).toFixed(2)}vh - 50%))`;
}
efcOn('tick', (dt) => {
  const S = EFC_CUT.set; if (!S) return;
  if (EFC_CUT.down) return;
  dt = dt || 0; const me = PL.ent;
  EFC_CUT.near = efcCutReach(); if (!EFC_CUT.near) EFC_CUT.holdT = -1;
  if (EFC_CUT.holdT >= 0) {
    const was = EFC_CUT.holdT; EFC_CUT.holdT += dt;
    if (AU.ready && Math.floor(was / 0.6) !== Math.floor(EFC_CUT.holdT / 0.6)) { const o = auOut(S.at, 0.1, 0.35, 1.1, 2); nz(o, AU.ctx.currentTime, 0.07, 'bandpass', 3200, 1500, 2, 0.6); } // a cable parts
    if (EFC_CUT.holdT >= EFC_CUT.hold) { efcCutDown(me, false); return; }
  }
  efcCutPrompt(EFC_CUT.near && efcUseShow('radio') ? (EFC_CUT.holdT >= 0 ? 'Cutting the radio' : 'Hold to cut the radio') : '', EFC_CUT.holdT >= 0 ? EFC_CUT.holdT / EFC_CUT.hold : undefined);
  efcCutMark();
  if ((EFC_CUT.hum -= dt) > 0) return;
  EFC_CUT.hum = rand(1.6, 4.5);
  if (AU.ready && S.at.distanceTo(me.pos) < EFC_CUT.hear) { const o = auOut(S.at, 0.2, 1, 1.4, 2.5), t = AU.ctx.currentTime; efcRadioSquelch(o, t, 0.28); nz(o, t + 0.12, rand(0.3, 0.9), 'bandpass', 1900, 1500, 1.4, 0.09, 0.04); efcRadioSquelch(o, t + rand(0.9, 1.1), 0.18); }
});
efcOn('raid:begin', efcCutBegin);
efcOn('match:left', efcCutClear);
efcOn('raid:over', () => { EFC_CUT.near = false; EFC_CUT.holdT = -1; efcCutPrompt(''); if (EFC_CUT.mark) EFC_CUT.mark.style.display = 'none'; });
/* For other systems: is there a set, does it still work, was it dead before the raid began (W107), and where is it */
efcProvide('radio:set', () => { const S = EFC_CUT.set; return S ? { down: EFC_CUT.down, was: EFC_CUT.was, x: S.x, y: S.y, z: S.z } : null; });
