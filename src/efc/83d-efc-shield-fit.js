/* S11 Shield Warden wall fit (16 Dec 2026): the plate sits 0.5 m in front and its left edge 0.66 m to the side of his centre, well past
   his body radius, so walking along a wall or into a corner pushed it through the wall. Ten times a second (every machine, from the
   static map only) we look for the furthest-out plate that is clear of walls: first pull it in, then slide it toward his right, and
   the plate eases there. efcShwPlate (83-efc-shield-warden.js) takes the fitted forward and side offsets, so the mesh (83b) and the
   bullet test move together. */
const EFC_SHWF = {
  fwd: [1, 0.78, 0.56, 0.36, 0.22],  // share of EFC_SHW.fwd to try, furthest first
  side: [0, 0.14, 0.28, 0.42, -0.12], // m slid toward his right (negative: left) to try
  ys: [0.62, 1.28],                  // heights of the edge rays above his feet (m)
  margin: 0.07, hz: 10, ease: 10,
};
/* Pure test seam: is a plate of forward f and side s clear, given clear(a, b) for a line from his chest to a point */
function efcShwFitOk(x, y, z, yaw, f, s, clear) {
  const S = EFC_SHW, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw), m = EFC_SHWF.margin;
  for (const u of [-1, 1]) {
    const lat = s + u * (S.w / 2 + m), fw = f + 0.04 + m; // the edge, the plate's thickness and a margin
    for (const h of EFC_SHWF.ys) if (!clear(x, y + h, z, x + fx * fw + rx * lat, y + h, z + fz * fw + rz * lat)) return false;
  }
  return true;
}
const _efcShwFa = new V3(), _efcShwFb = new V3();
function efcShwFitClear(ax, ay, az, bx, by, bz) { return lineClear(_efcShwFa.set(ax, ay, az), _efcShwFb.set(bx, by, bz)); }
/* The best fit for a Shield Warden where he stands: { f, s } in metres (forward, side), the default plate when it is clear */
function efcShwFitFind(e) {
  const S = EFC_SHW, yaw = e.efcShwYaw ?? e.yaw;
  for (const k of EFC_SHWF.fwd) for (const d of EFC_SHWF.side) {
    const f = S.fwd * k, s = S.side + d;
    if (efcShwFitOk(e.pos.x, e.pos.y, e.pos.z, yaw, f, s, efcShwFitClear)) return { f, s };
  }
  return { f: S.fwd * EFC_SHWF.fwd[EFC_SHWF.fwd.length - 1], s: S.side + EFC_SHWF.side[2] }; // boxed in: tight to his chest, centred
}
/* Every tick (83b efcShwPlace calls it): refresh the goal ten times a second, ease toward it; returns e.efcShwFit */
function efcShwFit(e, dt) {
  const S = EFC_SHW, F = e.efcShwFit || (e.efcShwFit = { f: S.fwd, s: S.side, gf: S.fwd, gs: S.side, next: 0 });
  const now = MATCH.time;
  if (now >= F.next || now < F.next - 1) { F.next = now + 1 / EFC_SHWF.hz; const g = efcShwFitFind(e); F.gf = g.f; F.gs = g.s; }
  // pulling in or sliding away from a wall is instant (never inside it for a frame); going back out eases
  const tighter = F.gf < F.f - 1e-3 || Math.abs(F.gs - S.side) > Math.abs(F.s - S.side) + 1e-3, r = tighter ? 1 : 1 - Math.exp(-(dt || 0) * EFC_SHWF.ease);
  F.f += (F.gf - F.f) * r; F.s += (F.gs - F.s) * r;
  return F;
}
