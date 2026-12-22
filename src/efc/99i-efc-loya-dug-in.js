/* LoYa W70: a town or a camp whose defence was prepared (22 Dec 2026). Two hours of digging in on the island before the column arrives (canDigIn and
   digIn, island/shared/campaign/stances.js; for the camp Partisan's "Prepare") and the defence of 98d starts with op.prepared:
   - a wall of sandbags towards each way in, on the edge of the square (99, 'works:sandbag'); never on the road the vehicle takes, on the crate or
     where it would shut a way;
   - rows of three mines (97i, EFC_PREP.mines) across the way two of their sides take, in sight of the square where there is room and off the vehicle's road: that one is for
     the rocket. A layout may name its own (`mines`, the camp's track). They are yours: they do not go off under your side and you can lift them.
   The rest of a prepared ambush (99) is not for a defence. Nothing here knows which side the attack comes from. EFC_DUG.done says what was laid. */
const EFC_DUG = {
  rows: 2, near: 12, far: 27, best: 18, entry: 10, apart: 9, // rows; m from the square's middle to a row, and where it is best; m it keeps from where they walk in, and from the other row
  road: 3.4, // m from the middle of a vehicle's road
  tight: { near: 8, entry: 7, apart: 7 }, // in the small streets, where they need not be in sight of the square
  done: null,
};
const _dugA = new V3(), _dugB = new V3();
function efcDugRoad(x, z) { return (EFC_DEF.roads || []).some((R) => Math.abs((R.axis === 'x' ? z : x) - R.line) < EFC_DUG.road); }
/* A wall towards the way in w: { x, z, yaw, len } or null: a short one where there is no room for more */
function efcDugWall(w) {
  const c = EFC_DEF.at0, a0 = Math.atan2(w.x - c.x, w.z - c.z), K = EFC_DEF.layout.crate;
  for (const len of [EFC_PREP.len, 1.6]) for (const r of [6.5, 5.5, 7.5, 4.5, 8.5, 3.5]) for (const o of [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75]) {
    const a = a0 + o, dx = Math.sin(a), dz = Math.cos(a), x = c.x + dx * r, z = c.z + dz * r, y = gy0(x, z), yaw = Math.atan2(-dx, -dz);
    if (Math.abs(y - c.y) > 0.6 || (K && hyp(K.x - x, K.z - z) < 2) || efcDugRoad(x, z) || EFC_PREP.walls.some((q) => hyp(q.x - x, q.z - z) < 2.6)) continue;
    if (efcAwRoom(new V3(x, y, z), yaw, len) && botSpotFree(x - dx, z - dz, gy0(x - dx, z - dz), false)) return { x, z, yaw, len };
  }
  return null;
}
/* Three mines across the way from w to the square, or null */
function efcDugRow(w, taken, tight) {
  const D = tight ? { ...EFC_DUG, ...EFC_DUG.tight } : EFC_DUG, c = EFC_DEF.at0, from = efcDefEntry(w)[0], road = from && findPath(from, c); if (!road) return null;
  let best = null, bs = 1e9; const eye = _dugA.set(c.x, c.y + 1.6, c.z);
  for (let i = 1; i < road.length; i++) {
    const a = road[i - 1], b = road[i], l = hyp(b.x - a.x, b.z - a.z); if (l < 0.3) continue;
    for (let s = 0; s < l; s += 1) {
      const x = lerp(a.x, b.x, s / l), z = lerp(a.z, b.z, s / l), y = groundHeight(x, z, lerp(a.y, b.y, s / l) + 0.6, 0.1), d = hyp(x - c.x, z - c.z), k = Math.abs(d - D.best); if (k >= bs || d < D.near || d > D.far || hyp(x - from.x, z - from.z) < D.entry) continue;
      if (taken.some((q) => hyp(q.x - x, q.z - z) < D.apart) || (!tight && !lineClear(eye, _dugB.set(x, y + 0.5, z)))) continue;
      const L = []; for (let j = 0; j < EFC_PREP.mines; j++) {
        const o = (j - (EFC_PREP.mines - 1) / 2) * EFC_PREP.gap, X = x - (b.z - a.z) / l * o, Z = z + (b.x - a.x) / l * o, Y = groundHeight(X, Z, y + 0.6, 0.1);
        if (Math.abs(Y - y) < 0.7 && !efcDugRoad(X, Z) && botSpotFree(X, Z, Y, false) && efcMineSpot(X, Z, Y)) L.push(new V3(X, Y, Z));
      }
      if (L.length < 2) continue;
      best = L; bs = k;
    }
  }
  return best;
}
efcOn('raid:begin', () => {
  const S = EFC_DEF, op = EFC_LOYA_RAID.op; EFC_DUG.done = null; if (!S.on || !op || !op.prepared) return;
  const D = EFC_DUG.done = { walls: 0, rows: [], say: [] }, lay = (p) => efcCall('mines:lay', { x: p.x, z: p.z, y: p.y, yaw: Math.random() * TAU });
  for (const w of S.sides) { const p = efcDugWall(w); if (p) { efcCall('works:sandbag', p); D.walls++; } }
  if (S.layout.mines) { D.rows.push(S.layout.mines.map(([x, z]) => new V3(x, gy0(x, z), z))); D.say.push(S.sides[0].say); } else {
    const rng = efcRng(((op.seed >>> 0) || 1) + 70), L = S.sides.map((w) => ({ w, k: rng() })).sort((a, b) => a.k - b.k);
    for (const tight of [false, true]) for (const { w } of L) { if (D.rows.length >= EFC_DUG.rows || D.say.includes(w.say)) continue; const r = efcDugRow(w, D.rows.flat(), tight); if (r) { D.rows.push(r); D.say.push(w.say); } }
  }
  D.rows.flat().forEach(lay);
  if (D.say.length) hudMsg(`You are dug in. Mines against an attack ${D.say.join(', and ')}.`, 'ally', 6);
});
efcOn('match:left', () => { EFC_DUG.done = null; });
