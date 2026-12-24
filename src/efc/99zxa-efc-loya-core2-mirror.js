/* LoYa: what the page keeps in step with the second core besides the soldiers (99zx, 99zy, 99zz; docs/loya/LARGE-BATTLES.md, SC4):
   - vehicles: both sides made them at the start; each step carries where the hull, body, turret and gun stand (efcC2Cars, efcC2CarsDraw);
   - things that come and go: rockets, shells, drones, charges. The worker says what it is, the page builds the same and moves it (EFC_C2_THING);
   - the numbers the HUD reads: who is left, the phase, the goals (EFC_C2_STATE). Only what changed goes over, ten times a second;
   - what a soldier is: his name, squad, order, shield (EFC_C2_FACTS), a few men a step. */

/* ---------- Vehicles ---------- */
/* Number, flags, place, speed, rolled, steer, turret and gun angle, health, axle, gear, wanted speed; then hull, body, turret and gun, each as place and turn */
const EFC_C2_CAR = 14 + 4 * 7;
function efcC2CarNodes(V) { return [V.root, V.body, V.turret, V.gun]; }
function efcC2Cars() {
  const L = EFC_VEH.list, F = new Float32Array(L.length * EFC_C2_CAR);
  L.forEach((V, i) => {
    let o = i * EFC_C2_CAR; const a = V.axles[0], num = [V.id, (V.alive ? 1 : 0) | (V.root.visible ? 2 : 0) | (V.tgt ? 4 : 0) | (V.hold ? 8 : 0), V.x, V.y, V.z, V.v, V.rolled, V.steer, V.yaw, V.pitch, V.hp, a ? a.rotation.x : 0, V.gear, V.want];
    for (const n of num) F[o++] = n;
    for (const n of efcC2CarNodes(V)) { if (n) { n.position.toArray(F, o); n.quaternion.toArray(F, o + 3); } o += 7; }
  });
  return F;
}
const _c2v = new V3(), _c2q = new THREE.Quaternion(), _c2r = new THREE.Quaternion();
/* An object between two steps: A at p, B at o, k of the way */
function efcC2Between(n, A, p, B, o, k) {
  n.position.fromArray(A, p).lerp(_c2v.fromArray(B, o), k); n.quaternion.copy(_c2q.fromArray(A, p + 3)).slerp(_c2r.fromArray(B, o + 3), k);
}
function efcC2CarsDraw(A, B, k, dt) {
  for (let o = 0; o < B.length; o += EFC_C2_CAR) {
    const V = EFC_VEH.list.find((q) => q.id === B[o]); if (!V) continue;
    let p = -1; for (let i = 0; i < A.length; i += EFC_C2_CAR) if (A[i] === B[o]) p = i;
    const X = p < 0 || Math.abs(A[p + 2] - B[o + 2]) + Math.abs(A[p + 4] - B[o + 4]) > 6 ? B : A; if (X === B) p = o;
    const f = B[o + 1], x = X[p + 2] + (B[o + 2] - X[p + 2]) * k, z = X[p + 4] + (B[o + 4] - X[p + 4]) * k;
    V.root.visible = !!(f & 2); V.tgt = f & 4 ? PL.ent : null; V.hold = !!(f & 8);
    if (x !== V.x || z !== V.z) { V.x = x; V.z = z; efcVehPlace(V, false); }
    V.v = B[o + 5]; V.rolled = X[p + 6] + (B[o + 6] - X[p + 6]) * k; V.steer = B[o + 7]; V.yaw = B[o + 8]; V.pitch = B[o + 9]; V.hp = B[o + 10]; V.gear = B[o + 12];
    efcC2CarNodes(V).forEach((n, i) => { if (n) efcC2Between(n, X, p + 14 + i * 7, B, o + 14 + i * 7, k); });
    if (V.alive) { const r = X[p + 11] + (B[o + 11] - X[p + 11]) * k; for (const a of V.axles) a.rotation.x = r; if (V.root.visible) efcVehSound(V, true); }
    if (V.K.onTick) V.K.onTick(V, dt);
  }
}

/* ---------- Things that come and go ---------- */
/* By the name of the object the worker puts into the scene */
const EFC_C2_THING = {
  rocket: () => efcRpgRocketMesh(), lob: () => efcAbShellMesh(), shell: () => new THREE.Mesh(...efcVehShellKit()), drone: () => fpvMesh(), handset: () => efcRtoSet(),
  charge: () => { const m = new THREE.Mesh(efcMineGeo(), efcLmMaterial()); m.scale.setScalar(0.7); m.castShadow = true; return m; },
};
const EFC_C2_BIT = 9; /* its number, whether it is seen, where it is and how it is turned */
/* The worker: everything that is put into the scene while the battle runs, and nobody has made on the page already */
function efcC2ThingsWatch(W) {
  const add = scene.add; W.things = new Map(); W.unknown = {}; W.thingN = 0;
  scene.add = function (...L) {
    for (const o of L) if (o && !W.depth && !W.things.has(o)) {
      if (EFC_C2_THING[o.name]) { W.things.set(o, ++W.thingN); W.calls.push(['thing', [W.thingN, o.name]]); }
      else if (!/^efc-container|^nade|warm$|^spot mark$/.test(o.name)) W.unknown[o.name || o.type] = (W.unknown[o.name || o.type] || 0) + 1; // (99zy: a test looks at these)
    }
    return add.apply(this, L);
  };
}
function efcC2Things(W) {
  for (const [o, n] of W.things) if (o.parent !== scene) { W.things.delete(o); W.calls.push(['thingGone', [n]]); }
  const F = new Float32Array(W.things.size * EFC_C2_BIT); let i = 0;
  for (const [o, n] of W.things) { F[i] = n; F[i + 1] = o.visible ? 1 : 0; o.position.toArray(F, i + 2); o.quaternion.toArray(F, i + 5); i += EFC_C2_BIT; }
  return F;
}
const EFC_C2_HERE = new Map(); // the page: number -> { o, name, snd }
function efcC2ThingMake(n, name) {
  const T = { o: EFC_C2_THING[name](), name, snd: null, pos: new V3(), vel: new V3(), yaw: 0, owner: null }; T.o.visible = false; T.o.name = name; scene.add(T.o); EFC_C2_HERE.set(n, T);
}
function efcC2ThingGone(n) { const T = EFC_C2_HERE.get(n); if (!T) return; EFC_C2_HERE.delete(n); scene.remove(T.o); if (T.snd) fpvSoundStop(T.snd); }
function efcC2ThingsDraw(A, B, k, dt) {
  for (let o = 0; o < B.length; o += EFC_C2_BIT) {
    const T = EFC_C2_HERE.get(B[o]); if (!T) continue; let p = -1; for (let i = 0; i < A.length; i += EFC_C2_BIT) if (A[i] === B[o]) p = i;
    efcC2Between(T.o, p < 0 ? B : A, (p < 0 ? o : p) + 2, B, o + 2, k); T.o.visible = !!B[o + 1];
    if (T.name !== 'drone') continue;
    T.vel.copy(T.o.position).sub(T.pos).divideScalar(dt > 0 ? dt : 1); T.pos.copy(T.o.position); fpvSpin({ mesh: T.o, vel: T.vel, in: { fw: 0, st: 0, up: 0 } }, dt);
    if (!T.snd) T.snd = fpvSoundStart(T); else fpvSoundUpdate(T.snd, T);
  }
}

/* ---------- The numbers behind the HUD ---------- */
/* name: [the object, its fields, what the page draws anew when one of them has changed] */
function efcC2Goals() { if (EFC_OBJ.on) efcObjDraw(); if (EFC_AMB.on || EFC_DEF.on) efcAmbObjectives(); }
const EFC_C2_STATE = {
  me: [() => PL.ent, 'kills assists score streak'],
  battle: [() => EFC_BATTLE, 'won'],
  fight: [() => EFC_BATTLE_FIGHT, 'go line fallen lost fresh', efcC2Goals],
  goal: [() => EFC_OBJ, 'done gone losses held warned down', efcC2Goals],
  ambush: [() => EFC_AMB, 'phase sprung blown done goAt driveT paid', efcC2Goals],
  defence: [() => EFC_DEF, 'phase t0 endAt overAt homeAt taken men waves paid'],
  square: [() => EFC_DEF.sq, 'owner v n contest'],
  cut: [() => EFC_CUT, 'down', () => { const S = EFC_CUT.set; if (S && EFC_CUT.down) { S.live.visible = S.lit.visible = false; S.dead.visible = true; EFC_CUT.holdT = -1; EFC_RADIO_CHATTER.held = true; efcCutPrompt(''); efcCutMark(); } }],
  armour: [() => EFC_ARM, 'told paid', efcC2Goals],
  fallen: [() => EFC_LOSS, 'men'],
  alarm: [() => EFC_FELT, 'alarm'],
  cargo: [() => EFC_CARGO, 'down crates', efcC2Goals],
  hq: [() => EFC_ESC, 'heat tier', () => efcEscPaint()],
  marks: [() => EFC_AR, 'marks'],
  operator: [() => EFC_RTO, 'had'],
  prepared: [() => EFC_PREP, 'on phase'],
  patrol: [() => EFC_PAT, 'on phase dir met'],
  carrier: [() => EFC_CC, 'by', efcC2Goals],
  hot: [() => EFC_ALLY, 'hotUntil'],
};
/* The worker: [name, field, value] of all that changed */
function efcC2State(W) {
  const was = W.was || (W.was = new Map()), out = [];
  for (const name in EFC_C2_STATE) {
    const [get, fields] = EFC_C2_STATE[name], O = get(); if (!O) continue;
    for (const f of fields.split(' ')) {
      if (O[f] === undefined) continue; const v = efcC2Pack(O[f]), s = JSON.stringify(v), key = name + '.' + f; if (was.get(key) === s) continue;
      was.set(key, s); out.push([name, f, v]);
    }
  }
  if (out.length) W.calls.push(['state', [out]]);
}
function efcC2StateTake(L) {
  const draw = new Set();
  for (const [name, f, v] of L) { const [get, , then] = EFC_C2_STATE[name], O = get(); if (!O) continue; O[f] = v; if (then) draw.add(then); }
  for (const go of draw) go();
}
/* What a soldier is. Those from efcStayDead on matter only once the page has the men back (the worker died): without them a wave or squad that came in
   during the battle would stand up again after its death, and nobody would know which way it came in */
const EFC_C2_FACTS = 'name squad team skin efcShw efcShwMade efcMarksman efcElite efcPost efcRout efcOff efcHeld efcRto kills weapon efcStayDead efcStarted efcEsc efcDefWay'.split(' '), EFC_C2_FACTS_ALLY = 'order own loss id name from cls kind gun'.split(' ');
function efcC2Facts(W, n) {
  const was = W.men || (W.men = new Map());
  for (let c = 0; c < n; c++) {
    const i = (W.manAt = ((W.manAt || 0) + 1) % entities.length), e = entities[i]; if (e.isPlayer) continue; const o = {};
    for (const f of EFC_C2_FACTS) if (e[f] !== undefined && e[f] !== null) o[f] = efcC2Pack(e[f]);
    if (e.efcAlly) { const a = o.efcAlly = {}; for (const f of EFC_C2_FACTS_ALLY) a[f] = efcC2Pack(e.efcAlly[f]); }
    const s = JSON.stringify(o); if (was.get(i) === s) continue; was.set(i, s); W.calls.push(['facts', [i, o]]);
  }
}
/* The "!" over somebody who has just seen you (40f): at once, not when his turn comes */
function efcC2Spots(W) {
  for (const b of entities) { const t = b.efcSpotHold ? b.efcSpotHold.t0 : null; if ((b.efcSpotTold ?? null) === t) continue; b.efcSpotTold = t; W.calls.push(['spot', [efcC2Pack(b), t]]); }
}
function efcC2SpotsDraw() {
  for (const b of entities) if (b.efcSpotTold !== undefined) { if (b.alive && b.efcSpotTold !== null && b.model.root.visible && EFC.cfg.spotMark !== false) efcWardenSpotMark(b, MATCH.time - b.efcSpotTold); else if (b.efcSpotMark) b.efcSpotMark.visible = false; }
}
function efcC2FactsTake(i, o) {
  const e = entities[i]; if (!e) return; const a = o.efcAlly; delete o.efcAlly;
  for (const f of EFC_C2_FACTS) if (o[f] === undefined && e[f]) e[f] = f === 'kills' ? 0 : typeof e[f] === 'string' ? '' : null;
  Object.assign(e, o); if (a && e.efcAlly) Object.assign(e.efcAlly, a);
}
