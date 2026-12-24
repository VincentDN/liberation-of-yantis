/* LoYa PF3 (docs/loya/PATHFINDING.md): nobody starts the raid shut in. The raid's crates and sandbags go down after the network is built, so now
   and then one closes a corner with a man in it. Such a man starts at the nearest free place outside it. Before that, a loot crate or locker that
   shuts a whole room (it stands in the door, or at the foot of the stairs) is moved aside, 1.25 m at most. */
const EFC_FREE_START = { at: 0.15, max: 1500, open: new Set(), shut: new Set(), done: true };
/* Does a man at this node get further than a closed part of the map? Followed outwards (a drop counts as a way out), up to max places */
function efcFreeStartOpen(id, states) {
  const F = EFC_FREE_START; if (F.open.has(id)) return true; if (F.shut.has(id)) return false;
  const seen = new Set([id]), q = [id];
  for (let k = 0; k < q.length; k++) for (let j = NAV.adjStart[q[k]]; j < NAV.adjStart[q[k] + 1]; j++) {
    const m = NAV.adj[j]; if (seen.has(m) || (states[j] || (states[j] = efcNavRuntimeEdge(q[k], m, j) ? 1 : 2)) === 2) continue;
    if (F.open.has(m) || q.length >= F.max) { F.open.add(id); return true; }
    seen.add(m); q.push(m);
  }
  for (const m of seen) F.shut.add(m);
  return false;
}
function efcFreeStartAt(b, states) {
  const cx0 = Math.floor(b.pos.x - NAV.x0), cz0 = Math.floor(b.pos.z - NAV.z0), N = [];
  for (let dz = -10; dz <= 10; dz++) for (let dx = -10; dx <= 10; dx++) {
    const cx = cx0 + dx, cz = cz0 + dz; if (cx < 0 || cz < 0 || cx >= NAV.W || cz >= NAV.H) continue;
    for (const id of NAV.cells[cz * NAV.W + cx]) if (NAV.comp[id] === NAV.mainComp) N.push([hyp(NAV.nx[id] - b.pos.x, NAV.nz[id] - b.pos.z) + Math.abs(NAV.ny[id] - b.pos.y) * 3, id]);
  }
  N.sort((p, q) => p[0] - q[0]);
  for (const [, id] of N) {
    const x = NAV.nx[id], y = NAV.ny[id], z = NAV.nz[id];
    if (!efcNavRuntimeClear(x, y, z) || !botSpotFree(x, z, y, false) || !efcFreeStartOpen(id, states)) continue;
    if (entities.some((o) => o !== b && o.alive && !o.off && Math.abs(o.pos.y - y) < 1.2 && hyp(o.pos.x - x, o.pos.z - z) < 0.9)) continue;
    return id;
  }
  return -1;
}
/** Moves every bot that has no way out; returns how many. */
function efcFreeStart() {
  const states = efcNavEdgeStates(); let n = 0; EFC_FREE_START.open.clear(); EFC_FREE_START.shut.clear(); if (!states || MATCH.online) return 0;
  for (const b of entities) {
    if (b.isPlayer || b.isRemote || !b.alive || b.off || b.efcMarksman) continue;
    let id = botNearNode(b); if (id < 0) { const g = efcBotGap(b); if (g) id = g.id; }
    if (id >= 0 && efcFreeStartOpen(id, states)) continue;
    const to = efcFreeStartAt(b, states); if (to < 0) continue;
    b.pos.set(NAV.nx[to], NAV.ny[to], NAV.nz[to]); b.vel.set(0, 0, 0); b.vy = 0; b.path = null; b.goal = null; if (b.lastPos) b.lastPos.copy(b.pos); n++;
  }
  return n;
}
/* The closed parts of the map larger than a corner: [set of nodes] */
function efcShutParts(least = 12) {
  const states = efcNavEdgeStates(), seen = new Set(), L = []; if (!states) return L;
  for (const { box } of EFC_RUNTIME_BOXES.values()) {
    const x = (box.x0 + box.x1) / 2, z = (box.z0 + box.z1) / 2;
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      const cx = Math.floor(x + dx - NAV.x0), cz = Math.floor(z + dz - NAV.z0); if (cx < 0 || cz < 0 || cx >= NAV.W || cz >= NAV.H) continue;
      for (const id of NAV.cells[cz * NAV.W + cx]) {
        if (seen.has(id) || NAV.comp[id] !== NAV.mainComp || Math.abs(NAV.ny[id] - box.y0) > 2 || !efcNavRuntimeClear(NAV.nx[id], NAV.ny[id], NAV.nz[id])) continue;
        seen.add(id); const pk = efcNavPocket(id, states); if (!pk) continue;
        for (const m of pk) seen.add(m); if (pk.size >= least) L.push(pk);
      }
    }
  }
  return L;
}
function efcCrateAside(c, parts) {
  const at = [c.x, c.z], own = EFC_RUNTIME_BOXES.get('loot:' + c.id), w = own ? (own.box.x1 - own.box.x0) / 2 + 0.02 : 0.6, d = own ? (own.box.z1 - own.box.z0) / 2 + 0.02 : 0.6, put = (x, z) => { c.x = x; c.z = z; efcWorldCollisionSet(c); };
  const opens = () => { const states = efcNavEdgeStates(); return parts.filter((p) => { for (const id of p) if (efcNavRuntimeClear(NAV.nx[id], NAV.ny[id], NAV.nz[id])) return !efcNavPocket(id, states); return false; }).length; };
  efcRuntimeBoxRemove('loot:' + c.id); let best = null, bn = 0;
  if (opens()) for (const r of [0.25, 0.5, 0.75, 1, 1.25]) { // (without it a part is open: it is the one in the way)
    for (let k = 0; k < 8 && !best; k++) {
      const x = at[0] + Math.sin(k * TAU / 8) * r, z = at[1] + Math.cos(k * TAU / 8) * r;
      efcRuntimeBoxRemove('loot:' + c.id);
      if (Math.abs(groundHeight(x, z, c.y + 0.1, 0.2) - c.y) > 0.08 || queryBoxes(x - w, z - d, x + w, z + d).some((q) => !q.ray && q.y1 > c.y + 0.1 && q.y0 < c.y + 1.9 && q.x1 > x - w && q.x0 < x + w && q.z1 > z - d && q.z0 < z + d)) continue;
      if (efcCall('armour:road', { x0: x - w, x1: x + w, z0: z - d, z1: z + d })) continue;
      put(x, z); const n = opens(); if (n > bn) { bn = n; best = [x, z]; }
    }
    if (best) break;
  }
  put(...(best || at)); if (!best) return false;
  efcWorldMeshDel(c.id); efcWorldMeshSet(c); return true;
}
/** Would this box, put down as a raid object, shut a part of the map that is open now? (for whoever places one: 97n) */
function efcBoxShuts(box) {
  if (!NAV.count) return false; const N = [], open = (id) => { const s = efcNavEdgeStates(); return !s || !efcNavPocket(id, s); };
  for (let z = Math.floor(box.z0 - 1.6 - NAV.z0); z <= Math.floor(box.z1 + 1.6 - NAV.z0); z++) for (let x = Math.floor(box.x0 - 1.6 - NAV.x0); x <= Math.floor(box.x1 + 1.6 - NAV.x0); x++) {
    if (x < 0 || z < 0 || x >= NAV.W || z >= NAV.H) continue;
    for (const id of NAV.cells[z * NAV.W + x]) if (NAV.comp[id] === NAV.mainComp && Math.abs(NAV.ny[id] - box.y0) < 1.5 && efcNavRuntimeClear(NAV.nx[id], NAV.ny[id], NAV.nz[id]) && open(id)) N.push(id);
  }
  efcRuntimeBoxAdd('try', box); const shut = N.some((id) => efcNavRuntimeClear(NAV.nx[id], NAV.ny[id], NAV.nz[id]) && !open(id)); efcRuntimeBoxRemove('try');
  return shut;
}
/** Moves the crates that shut a room; returns how many. */
function efcCratesAside() {
  if (MATCH.online || !NAV.count) return 0; let n = 0, parts = efcShutParts();
  for (const c of parts.length ? [...EFC_W.map.values()] : []) {
    if (!parts.length) break; if (c.kind !== 'crate' && c.kind !== 'locker') continue;
    if (!parts.some((p) => { for (const id of p) if (hyp(NAV.nx[id] - c.x, NAV.nz[id] - c.z) < 2.2 && Math.abs(NAV.ny[id] - c.y) < 1.5) return true; return false; })) continue;
    if (efcCrateAside(c, parts)) { n++; parts = efcShutParts(); }
  }
  return n;
}
efcOn('raid:begin', () => { EFC_FREE_START.done = false; });
efcOn('tick', () => { if (EFC_FREE_START.done || MATCH.time < EFC_FREE_START.at) return; EFC_FREE_START.done = true; if (efcRaidMode()) { EFC_FREE_START.moved = efcCratesAside(); efcFreeStart(); } }); // once everything of the raid is in place
