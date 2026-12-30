/* LoYa: feet that stay where they are put (U24). The engine's walk moves a foot on the ground back exactly as fast as the body goes forward, in a
   straight line at an even speed. Whenever a man speeds up, brakes, turns, changes direction or shuffles, his feet used to slide over the ground.
   Here a foot that touches the ground is held at its place in the world until the walk lifts it again. If the body gets EFC_FEET.reach metres
   away from where the walk wants that foot, he takes a real, small step to it, one foot at a time.
   The ground under each foot (S.gyL, S.gyR) is kept at its own height in the world when the body climbs a stair or a kerb in one jump, a foot in the
   air rises before the edge it is going over, and on a slope the sole lies along the ground. A man lying down follows the ground at his chest and
   at his legs. Looks only: where he is, how fast he goes and what he sees stay as they were.
   Engine seams: poseSoldier (06b-soldier.js) -> efcFeetCarry, efcFeetPlant, efcFootHold, efcFeetGround; efcPronePose (10) and the lying bodies'
   hit volumes (23a) -> efcLieTilt. EFC.cfg.feetHold = false: as before (to compare). */
EFC.cfg.feetHold = true;
const EFC_FEET = { reach: 0.13, touch: 0.022, sole: 0.085, quick: 0.2 };
function efcFeetOf(S) {
  return S.efcFeet || (S.efcFeet = [0, 1].map(() => ({ on: false, x: 0, z: 0, ox: 0, oz: 0, oy: 0, s: -1, ax: 0, az: 0, ay: 0, g: 0, air: false, tilt: 0, held: false, lift: 0, here: -99 })));
}
/* Before the pose: the body went up or down in one jump, the ground under the feet did not */
function efcFeetCarry(e, S, dt) {
  if (!(dt > 0) || EFC.cfg.feetHold === false) return;
  const d = (S.efcGyAt === undefined ? e.pos.y : S.efcGyAt) - e.pos.y; S.efcGyAt = e.pos.y;
  if (e.onGround === false || Math.abs(d) > 0.6) { S.gyL = S.gyR = S.efcHipG = 0; return; }
  S.gyL = clamp(S.gyL + d, -0.5, 0.45); S.gyR = clamp(S.gyR + d, -0.5, 0.45); S.efcHipG = clamp((S.efcHipG || 0) + d, -0.5, 0.45);
}
/* What the hips add to their height for the ground under the feet: the lower foot's, reached smoothly */
function efcFeetHip(S, dt) { S.efcHipG = damp(S.efcHipG || 0, Math.min(S.gyL, S.gyR) * 0.95, 12, dt); return S.efcHipG; }
/* The speed that chooses between the walking and the running steps: it follows the real one in a moment (a man who braked hard dropped 4 cm at once) */
function efcFeetPace(S, v, dt) { S.efcPace = EFC.cfg.feetHold === false || !(dt > 0) || S.amp < 0.1 ? v : damp(S.efcPace || 0, v, 14, dt); return S.efcPace; }
/* The direction the legs walk in (S.lth, body space) turns to the new one (b) in a moment instead of at once: a man who dodged left, then right,
   changed his whole step, hips included, from one picture to the next */
function efcFeetWay(S, b, dt) { return EFC.cfg.feetHold === false || !(dt > 0) || S.amp < 0.1 ? b : angDiff(0, S.lth + angDiff(S.lth, b) * (1 - Math.exp(-14 * dt))); }
/* Before footPlant: when he comes to a stop his feet are planted where they are seen, held ones included */
function efcFeetPlant(S, pk, gl, cy, sy) {
  if (S.plantOn || pk <= 0.001 || !S.efcFeet) return;
  for (let i = 0; i < 2; i++) { const F = S.efcFeet[i], g = gl[i]; g.x += F.ox * cy - F.oz * sy; g.z += F.ox * sy + F.oz * cy; }
}
/* The foot i the walk asks for (l, body space) becomes the foot he shows. free: in the air, sliding. turn: how far the body turned this step (its
   share that the planted feet do not make up for). Returns what is added to the foot's yaw */
function efcFootHold(e, S, i, l, cy, sy, dt, free, turn) {
  if (!(dt > 0) || EFC.cfg.feetHold === false) return 0;
  const A = efcFeetOf(S), F = A[i], C = EFC_FEET;
  if (free) { F.on = false; F.air = true; F.s = -1; F.ox = F.oz = F.oy = 0; return 0; }
  const wx = e.pos.x + l.x * cy + l.z * sy, wz = e.pos.z - l.x * sy + l.z * cy, lift = l.y - (i ? S.gyR : S.gyL) - C.sole;
  let up = 0;
  if (F.s >= 0) { // a small step of his own
    F.s += dt / C.quick; const s = Math.min(1, F.s), k = 1 - s * s * (3 - 2 * s);
    F.ox = F.ax * k; F.oz = F.az * k; F.oy = F.ay * k; up = Math.sin(Math.PI * s) * 0.06;
    if (F.s >= 1) F.s = -1;
  } else if (lift < C.touch) {
    if (!F.on) { F.on = true; F.x = wx + F.ox; F.z = wz + F.oz; }
    F.ox = F.x - wx; F.oz = F.z - wz; F.oy = clamp(F.oy - turn, -0.9, 0.9);
    const d = hyp(F.ox, F.oz), far = Math.max(d / C.reach, Math.abs(F.oy) / 0.6);
    if (d > 0.9) { F.on = false; F.ox = F.oz = F.oy = 0; } // he was put somewhere else
    else if (far > 1 && (A[1 - i].on || far > 1.8)) { F.on = false; F.s = 0; F.ax = F.ox; F.az = F.oz; F.ay = F.oy; }
  } else {
    F.on = false; const k = Math.exp(-10 * dt); F.ox *= k; F.oz *= k; F.oy *= k;
  }
  F.air = !F.on; F.lift = Math.max(0, lift) + up;
  l.x += F.ox * cy - F.oz * sy; l.z += F.ox * sy + F.oz * cy; l.y = Math.max(l.y, l.y - Math.max(0, lift) + up);
  return F.oy;
}
/* After the legs: the height of the ground under each foot (ft, body space) for the next picture. A foot that stands is looked up once */
function efcFeetGround(e, S, ft, cy, sy, dt) {
  if (!(dt > 0)) return;
  const A = efcFeetOf(S), y = e.pos.y;
  for (let i = 0; i < 2; i++) {
    let here = -99; const F = A[i], f = ft[i], x = e.pos.x + f.x * cy + f.z * sy, z = e.pos.z - f.x * sy + f.z * cy;
    if (F.air || !F.held) {
      F.held = !F.air;
      if (F.air) { const h = F.here, g = F.here = efcFootGround(x + e.vel.x * dt * 2, z + e.vel.z * dt * 2, y); F.g = here = Math.max(h, g); } // (where it is now was looked up two pictures ago)
      else F.g = here = F.here = efcFootGround(x, z, y);
      if (F.air) { const g = efcFootGround(x + e.vel.x * 0.12, z + e.vel.z * 0.12, y); if (g > F.g) F.g = g; F.tilt = 0; } // up before the edge
      else F.tilt = efcFootTilt(x, z, y, e.yaw + S.hipYaw + S.fy[i]);
    }
    const g = clamp(F.g - y, -0.4, 0.35), k = 1 - Math.exp(-(F.air ? 30 : 22) * dt), low = Math.min(0.35, here - y - F.lift); // low: not through the stair it is over
    if (i === 0) S.gyL = Math.max(low, lerp(S.gyL, g, k)); else S.gyR = Math.max(low, lerp(S.gyR, g, k));
  }
}
/* (at the edge of the void the foot stays level) */
function efcFootGround(x, z, y) { const g = groundHeight(x, z, y + 0.35, 0.06); return VOID.on && g <= VOID.floor + 1 ? y : g; }
/* How much the toes point up on a slope (0 on a stair or a kerb: the sole stands flat on it) */
function efcFootTilt(x, z, y, yaw) {
  if (!RELIEF.on && !RAMPS.length) return 0;
  const fx = -Math.sin(yaw) * 0.1, fz = -Math.cos(yaw) * 0.1, d = groundHeight(x + fx, z + fz, y + 0.35, 0.02) - groundHeight(x - fx, z - fz, y + 0.35, 0.02);
  return Math.abs(d) > 0.13 ? 0 : Math.atan2(d, 0.2);
}
/* A man on the ground: how much higher than under his hips the ground is at his chest and at his feet (not over an edge: there he stays straight) */
function efcLieStep(e, S, dt) {
  const L = S.efcLie || (S.efcLie = { f: 0, b: 0 }), fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw), y = e.pos.y, on = EFC.cfg.feetHold !== false && e.onGround !== false;
  const at = (d) => { const g = on ? groundHeight(e.pos.x + fx * d, e.pos.z + fz * d, y, 0.06) - y : 0; return Math.abs(g) > 0.5 ? 0 : g; };
  L.f = damp(L.f, at(0.5), 10, dt || 0); L.b = damp(L.b, at(-0.8), 10, dt || 0);
}
/* The same at f metres ahead of the hips (behind: negative) */
function efcLieTilt(e, f) { const L = e.model && e.model.efcLie; return !L ? 0 : f > 0 ? L.f * Math.min(1.4, f / 0.5) : L.b * Math.min(1.1, -f / 0.8); }
