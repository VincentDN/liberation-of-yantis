/* ==========================================================================
   NAVIGATION : grille 1 m multi-niveaux générée depuis les collisions
   ========================================================================== */
const NAV = { x0: MAP.x0, z0: MAP.z0, W: MAP.x1 - MAP.x0, H: MAP.z1 - MAP.z0, cells: null, nx: null, ny: null, nz: null, adjStart: null, adj: null, adjCost: null, count: 0 };
const NAV_DH = 0.62, NAV_R = 0.42;

function navClear(x, z, h) {
  for (const c of queryBoxes(x - NAV_R, z - NAV_R, x + NAV_R, z + NAV_R)) {
    if (c.ray) continue;
    if (c.y1 <= h + 0.3 || c.y0 >= h + 1.7) continue;
    const cx = clamp(x, c.x0, c.x1), cz = clamp(z, c.z0, c.z1);
    if ((x - cx) ** 2 + (z - cz) ** 2 < NAV_R * NAV_R) return false;
  }
  for (const rp of RAMPS) {
    const cx = clamp(x, rp.x0, rp.x1), cz = clamp(z, rp.z0, rp.z1);
    if ((x - cx) ** 2 + (z - cz) ** 2 >= NAV_R * NAV_R) continue;
    if (rampHeight(rp, cx, cz) > h + 0.35) return false;
  }
  return true;
}

/* Lien entre deux nœuds voisins : le segment qui les joint ne traverse aucun mur à hauteur de corps. Chaque nœud a son dégagement (navClear),
   mais une cloison de moins de 16 cm posée entre deux centres de case (1 m d'écart, 0,42 m de dégagement de chaque côté) passait entre eux :
   le réseau reliait les deux côtés et les bots butaient dans le mur. La marche d'un nœud plus haut (jusqu'à NAV_DH) ne compte pas. */
function navLinkClear(x0, z0, h0, x1, z1, h1) {
  const top = Math.max(h0, h1), low = Math.min(h0, h1), dx = x1 - x0, dz = z1 - z0;
  for (const c of queryBoxes(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1))) {
    if (c.ray || c.y1 <= top + 0.3 || c.y0 >= low + 1.7) continue;
    let t0 = 0, t1 = 1;
    for (let a = 0; a < 2; a++) { // (no lists here: called thousands of times a picture)
      const o = a ? z0 : x0, d = a ? dz : dx, lo = (a ? c.z0 : c.x0) + 0.005, hi = (a ? c.z1 : c.x1) - 0.005;
      if (Math.abs(d) < 1e-9) { if (o <= lo || o >= hi) { t0 = 2; break; } continue; }
      const u = (lo - o) / d, v = (hi - o) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
    }
    if (t0 < t1) return false;
  }
  return true;
}

/* Montée d'un nœud à l'autre : au-delà de la marche automatique (STEP, ctlMove), elle doit se faire par petites marches (escalier, rampe).
   Un ressaut d'un seul tenant plus haut que STEP (banc, muret, borne de 0,5 à 0,62 m) se saute : les bots ne sautent pas et y restaient
   bloqués. Le sol est relevé tous les 12,5 cm le long du lien. */
function navStepOk(x0, z0, h0, x1, z1, h1) {
  if (Math.abs(h1 - h0) <= STEP) return true;
  const top = Math.max(h0, h1) - STEP + 0.05; let prev = h0; // groundHeight prend les appuis jusqu'à y + STEP : ici jusqu'au plus haut des deux nœuds
  for (let k = 1; k <= 8; k++) {
    const t = k / 8, y = k === 8 ? h1 : groundHeight(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, top, 0.05);
    if (Math.abs(y - prev) > STEP + 0.02) return false;
    prev = y;
  }
  return true;
}

/* LoYa PF1: the same with the width of a body. True when a body of radius r gets along the segment: no box and no ramp side that stands more than a
   step above the feet comes nearer to it than r. One it already touches at the start only counts when the way leads closer to it. */
const EFC_NAV_BODY = 0.35; // (a soldier's own radius is 0.34)
function efcNavSegDist2(x0, z0, dx, dz, L2, px, pz) { const t = L2 > 1e-9 ? clamp(((px - x0) * dx + (pz - z0) * dz) / L2, 0, 1) : 0, ex = x0 + dx * t - px, ez = z0 + dz * t - pz; return ex * ex + ez * ez; }
function efcNavSweep(x0, z0, h0, x1, z1, h1, r, strict = false) {
  const top = Math.max(h0, h1), low = Math.min(h0, h1), dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz, r2 = r * r;
  const arr = queryBoxes(Math.min(x0, x1) - r, Math.min(z0, z1) - r, Math.max(x0, x1) + r, Math.max(z0, z1) + r);
  for (let k = 0; k < arr.length; k++) {
    const c = arr[k];
    if (c.ray || c.y1 <= top + STEP - 0.03 || c.y0 >= low + 1.7) continue;
    let t0 = 0, t1 = 1;
    for (let a = 0; a < 2; a++) {
      const o = a ? z0 : x0, d = a ? dz : dx, lo = (a ? c.z0 : c.x0) - r, hi = (a ? c.z1 : c.x1) + r;
      if (Math.abs(d) < 1e-9) { if (o <= lo || o >= hi) { t0 = 2; break; } continue; }
      const u = (lo - o) / d, v = (hi - o) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
    }
    if (t0 >= t1) continue;
    // the nearest the segment comes to the box: 0 when it crosses it, else from an end of the segment or a corner of the box
    let near2 = 0, s0 = 0, s1 = 1;
    for (let a = 0; a < 2; a++) {
      const o = a ? z0 : x0, d = a ? dz : dx, lo = a ? c.z0 : c.x0, hi = a ? c.z1 : c.x1;
      if (Math.abs(d) < 1e-9) { if (o <= lo || o >= hi) { s0 = 2; break; } continue; }
      const u = (lo - o) / d, v = (hi - o) / d; s0 = Math.max(s0, Math.min(u, v)); s1 = Math.min(s1, Math.max(u, v));
    }
    const ax = x0 - clamp(x0, c.x0, c.x1), az = z0 - clamp(z0, c.z0, c.z1), a2 = ax * ax + az * az;
    if (s0 >= s1) {
      const bx = x1 - clamp(x1, c.x0, c.x1), bz = z1 - clamp(z1, c.z0, c.z1);
      near2 = Math.min(a2, bx * bx + bz * bz, efcNavSegDist2(x0, z0, dx, dz, L2, c.x0, c.z0), efcNavSegDist2(x0, z0, dx, dz, L2, c.x1, c.z0), efcNavSegDist2(x0, z0, dx, dz, L2, c.x0, c.z1), efcNavSegDist2(x0, z0, dx, dz, L2, c.x1, c.z1));
    }
    if (near2 < r2 && !(!strict && a2 < r2 && a2 > 1e-6 && near2 > a2 * 0.8)) return false;
  }
  for (let k = 0; k < RAMPS.length; k++) {
    const rp = RAMPS[k], cx = clamp(x1, rp.x0, rp.x1), cz = clamp(z1, rp.z0, rp.z1);
    if ((x1 - cx) ** 2 + (z1 - cz) ** 2 < r2 && rampHeight(rp, cx, cz) > h0 + STEP - 0.04) return false;
  }
  return true;
}
function efcNavHole(x0, z0, h, x1, z1, t) { return Math.abs(groundHeight(lerp(x0, x1, t), lerp(z0, z1, t), h, 0.24) - h) > 0.3; } // a corner of a floor cut across
/* LoYa PF2: a slanting link at the top or foot of stairs, or one through a narrow gap, must also do for a man who is a hand's breadth off the exact line, both ways */
function efcNavAside(x0, z0, h0, x1, z1, h1) {
  for (const k of [0.13, -0.13]) {
    const ax = (z1 - z0) * k, az = (x0 - x1) * k, a = groundHeight(x0 + ax, z0 + az, h0, 0.3), b = groundHeight(x1 + ax, z1 + az, h1, 0.3);
    if (!efcNavBodyWalks(x0 + ax, z0 + az, a, x1, z1, h1) || !efcNavBodyWalks(x1 + ax, z1 + az, b, x0, z0, h0)) return false;
  }
  return true;
}
/* LoYa PF2: a link that rises or passes close to something is walked once by the body itself (collideCircle, groundHeight: what ctlMove does) */
const _efcNavB = new V3();
function efcNavBodyWalks(x0, z0, h0, x1, z1, h1) {
  const p = _efcNavB.set(x0, h0, z0); let best = 1e9, held = 0;
  for (let i = 0; i < 40; i++) {
    const dx = x1 - p.x, dz = z1 - p.z, d = Math.sqrt(dx * dx + dz * dz);
    if (d < 0.25) return Math.abs(p.y - h1) < 0.7;
    if (d < best - 0.02) { best = d; held = 0; } else if (++held > 6) return false;
    const s = Math.min(d, 0.13); p.x += dx / d * s; p.z += dz / d * s; collideCircle(p, 0.34, 1.75);
    const g = groundHeight(p.x, p.z, p.y, 0.3); p.y = g < p.y - 0.5 ? Math.max(g, p.y - 0.3) : g;
  }
  return false;
}

/* Îles flottantes (VOID) : un nœud à moins de NAV_EDGE du vide n'est pas gardé, sauf si un mur (rambarde de pont) l'en sépare. Le réseau
   recule ainsi d'une case le long du bord, et un bot qui suit son chemin, coupe un virage ou déborde sur son élan reste sur l'île (la
   garde de ctlMove fait le reste). Le vide seul compte : le bord d'une terrasse au-dessus de l'île garde ses nœuds. */
const NAV_EDGE = 0.6;
function navEdgeOk(x, z, h) {
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, px = x + Math.cos(a) * NAV_EDGE, pz = z + Math.sin(a) * NAV_EDGE;
    if (groundHeight(px, pz, h + 0.05, 0.1) > VOID.floor + 1) continue; // de l'appui de ce côté
    // un mur entre le nœud et le vide (segment contre boîte, à plat, à hauteur de corps) : le côté est sûr
    const walls = queryBoxes(Math.min(x, px), Math.min(z, pz), Math.max(x, px), Math.max(z, pz)).filter((c) => !c.ray && c.y1 > h + 0.3 && c.y0 < h + 1.7);
    let walled = false;
    for (const c of walls) {
      let t0 = 0, t1 = 1; const dx = px - x, dz = pz - z;
      for (const [o, d, lo, hi] of [[x, dx, c.x0, c.x1], [z, dz, c.z0, c.z1]]) {
        if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { t0 = 2; break; } continue; }
        const u = (lo - o) / d, v = (hi - o) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
      }
      if (t0 <= t1) { walled = true; break; }
    }
    if (!walled) return false;
  }
  return true;
}

/* In steps, a row of cells each: the loading takes them all at once, or a few between two pictures while the player picks his kit (99zzb-efc-loya-kitload.js) */
function buildNav() { for (const s of efcNavSteps()) void s; }
function* efcNavSteps() {
  Object.assign(NAV, { x0: MAP.x0, z0: MAP.z0, W: MAP.x1 - MAP.x0, H: MAP.z1 - MAP.z0 });
  const W = NAV.W, H = NAV.H;
  const xs = [], ys = [], zs = [], cellList = new Array(W * H);
  for (let cz = 0; cz < H; cz++) {
    yield;
    for (let cx = 0; cx < W; cx++) {
      const x = NAV.x0 + cx + 0.5, z = NAV.z0 + cz + 0.5;
      if (RING.on && (x - RING.x) ** 2 + (z - RING.z) ** 2 > (RING.r - 0.5) ** 2) { cellList[cz * W + cx] = []; continue; } // zone ronde : aucun nœud dehors, les bots restent dedans
      const cand = [gy0(x, z)], pool = POOLS.length ? poolAt(x, z) : null; if (pool) cand.push(pool.bed); // dans un bassin, le fond est une surface praticable
      for (const c of queryBoxes(x, z, x, z)) {
        if (c.ray || c.inv || (c.prop && c.prop.d.noNav)) continue; // murs invisibles du bord de l'eau, sacs de sable (noNav) : pas de surface au-dessus
        if (x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1 && c.y1 < 12) cand.push(c.y1);
      }
      for (const rp of RAMPS) if (x >= rp.x0 && x <= rp.x1 && z >= rp.z0 && z <= rp.z1) cand.push(rampHeight(rp, x, z));
      cand.sort((a, b) => a - b);
      const list = [];
      let prev = -9;
      for (const h of cand) {
        if (h - prev < 0.1) continue;
        // la surface doit être la plus haute sous ce point à cette hauteur
        if (Math.abs(groundHeight(x, z, h + 0.05, 0.1) - h) > 0.08) continue;
        if (!navClear(x, z, h)) continue;
        if (VOID.on && !navEdgeOk(x, z, h)) continue;
        prev = h;
        list.push(xs.length); xs.push(x); ys.push(h); zs.push(z);
      }
      cellList[cz * W + cx] = list;
    }
  }
  const N = xs.length;
  NAV.count = N; NAV.cells = cellList;
  NAV.nx = new Float32Array(xs); NAV.ny = new Float32Array(ys); NAV.nz = new Float32Array(zs);
  const adjStart = new Int32Array(N + 1), adj = [], cost = [];
  const nodeAt = (cx, cz, h) => {
    if (cx < 0 || cz < 0 || cx >= W || cz >= H) return -1;
    let best = -1, bd = NAV_DH;
    for (const id of cellList[cz * W + cx]) { const d = Math.abs(ys[id] - h); if (d <= bd) { bd = d; best = id; } }
    return best;
  };
  for (let cz = 0; cz < H; cz++) for (let cx = 0; cx < W; cx++) {
    if (!(cx & 31)) yield;
    for (const id of cellList[cz * W + cx]) {
      adjStart[id] = adj.length;
      const h = ys[id];
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue;
        const n = nodeAt(cx + dx, cz + dz, h); if (n < 0) continue;
        if (dx && dz) { if (nodeAt(cx + dx, cz, h) < 0 || nodeAt(cx, cz + dz, h) < 0) continue; }
        if (!navLinkClear(xs[id], zs[id], h, xs[n], zs[n], ys[n])) continue; // une cloison mince entre les deux
        if (!navStepOk(xs[id], zs[id], h, xs[n], zs[n], ys[n])) continue; // un ressaut à sauter
        // LoYa PF2: a rise, a tight spot or a floor's corner is walked by the body itself, both ways (or the parts of the network would no longer be whole)
        const tight = !efcNavSweep(xs[id], zs[id], h, xs[n], zs[n], ys[n], 0.34, true), slant = dx && dz;
        if ((tight || Math.abs(ys[n] - h) > 0.15 || slant && [0.3, 0.4, 0.6, 0.7].some((t) => efcNavHole(xs[id], zs[id], h, xs[n], zs[n], t)))
          && !(efcNavBodyWalks(xs[id], zs[id], h, xs[n], zs[n], ys[n]) && efcNavBodyWalks(xs[n], zs[n], ys[n], xs[id], zs[id], h) && (!slant && !tight || efcNavAside(xs[id], zs[id], h, xs[n], zs[n], ys[n])))) continue;
        adj.push(n); cost.push(hyp3(dx, dz, (ys[n] - h) * 1.5));
      }
    }
  }
  // correction : adjStart doit suivre l'ordre des identifiants
  const order = new Int32Array(N); let k = 0;
  for (let cz = 0; cz < H; cz++) for (let cx = 0; cx < W; cx++) for (const id of cellList[cz * W + cx]) order[k++] = id;
  const adj2 = new Int32Array(adj.length), cost2 = new Float32Array(adj.length), start2 = new Int32Array(N + 1);
  const ends = new Int32Array(N);
  for (let i = 0; i < N; i++) { const id = order[i]; ends[id] = i + 1 < N ? adjStart[order[i + 1]] : adj.length; }
  let p = 0;
  for (let id = 0; id < N; id++) {
    start2[id] = p;
    for (let j = adjStart[id]; j < ends[id]; j++) { adj2[p] = adj[j]; cost2[p] = cost[j]; p++; }
  }
  start2[N] = p;
  NAV.adjStart = start2; NAV.adj = adj2; NAV.adjCost = cost2;
  NAV.g = new Float32Array(N); NAV.f = new Float32Array(N); NAV.from = new Int32Array(N); NAV.stamp = new Int32Array(N); NAV.closed = new Int32Array(N); NAV.gen = 1;
  NAV.kind = new Uint8Array(N); NAV.lead = new Float32Array(N); NAV.adjKind = new Uint8Array(adj2.length); NAV.adjLead = new Float32Array(adj2.length);
  yield; computeComponents();
  yield; navLeaps();
}

/* Sauts du réseau. Au-delà des liens de marche, un lien relie deux nœuds que la marche automatique ne sait pas joindre :
   montée (type 1) sur un rebord de 0,47 à 1 m d'un nœud voisin, descente (type 2) d'un rebord de 0,47 à 3 m dont on se laisse tomber (il n'y a pas
   de dégâts de chute ; l'arrivée doit être à ciel ouvert), enjambement (type 3) d'un obstacle bas (muret, banc, caisse, sacs : au plus 1 m de haut
   et 1,5 m de large, rien au-dessus) entre deux nœuds de même niveau distants de 1 à 3 cases. Un bot les prend comme un joueur prendrait un
   raccourci : le coût du lien est la distance plus une pénalité. Ils n'ouvrent aucune zone : seuls des nœuds déjà reliés entre eux par la marche
   le sont, donc ni apparition ni point d'intérêt ne change de composante. Les props (déplaçables) ne s'enjambent pas, ni rien de ce qui se pose au bord d'un rebord (rambarde). Chaque lien garde sa
   distance d'élan (lead : de A au point où le corps touche l'obstacle), que le bot lit pour sauter à temps (botLeapNow, 07e-humain.js).
   Le contrôle (tools/dev/visual/sauts.js) fait passer chaque lien au contrôleur du jeu. */
const NAV_LEAP = { up: 1.0, down: 3.0, hop: 1.0, depth: 1.5 };
const _nobs = { lead: 0, top: 0, any: false, closed: false };
/* Ce que le corps rencontre sur le segment A-B à plat, pieds à la hauteur base : _nobs.any si un obstacle bas s'enjambe (lead : distance depuis A
   où le corps le touche, top : sa hauteur), _nobs.closed si quelque chose ferme la voie (obstacle trop haut ou trop large, prop, mur invisible,
   plafond bas) */
function navObstacle(ax, az, base, bx, bz) {
  const dx = bx - ax, dz = bz - az, L = hyp(dx, dz), R = 0.3;
  let s0 = 1e9, s1 = -1e9, top = base;
  _nobs.any = _nobs.closed = false;
  const arr = queryBoxes(Math.min(ax, bx) - R, Math.min(az, bz) - R, Math.max(ax, bx) + R, Math.max(az, bz) + R);
  for (let k = 0; k < arr.length; k++) {
    const c = arr[k];
    if (c.ray || c.y1 <= base + STEP + 0.02 || c.y0 >= base + 2.9) continue;
    let t0 = 0, t1 = 1;
    for (let a = 0; a < 2; a++) {
      const o = a ? az : ax, d = a ? dz : dx, lo = (a ? c.z0 : c.x0) - R, hi = (a ? c.z1 : c.x1) + R;
      if (Math.abs(d) < 1e-9) { if (o <= lo || o >= hi) { t0 = 2; break; } continue; }
      const u = (lo - o) / d, v = (hi - o) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
    }
    if (t0 >= t1) continue;
    if (c.prop || c.inv || c.y0 > base + STEP || c.y1 > base + NAV_LEAP.hop + 0.02) { _nobs.closed = true; return _nobs; }
    s0 = Math.min(s0, t0 * L); s1 = Math.max(s1, t1 * L); top = Math.max(top, c.y1);
  }
  if (s0 > 1e8) return _nobs;
  if (s1 - s0 - 2 * R > NAV_LEAP.depth) { _nobs.closed = true; return _nobs; }
  _nobs.any = true; _nobs.lead = Math.max(0, s0); _nobs.top = top; return _nobs;
}
function navLeaps() {
  const N = NAV.count, W = NAV.W, H = NAV.H, nx = NAV.nx, ny = NAV.ny, nz = NAV.nz, comp = NAV.comp, main = NAV.mainComp, st = NAV.adjStart, adj = NAV.adj;
  const from = [], to = [], cost = [], kind = [], lead = [];
  const linked = (a, m) => { for (let j = st[a]; j < st[a + 1]; j++) if (adj[j] === m) return true; return false; };
  const DX = [1, -1, 0, 0], DZ = [0, 0, 1, -1];
  for (let cz = 0; cz < H; cz++) for (let cx = 0; cx < W; cx++) {
    for (const id of NAV.cells[cz * W + cx]) {
      if (comp[id] !== main) continue;
      const h = ny[id], head = ceilingAbove(nx[id], nz[id], h + 0.3, 0.3) >= h + 2.9; // de quoi sauter sans se cogner la tête
      for (let d = 0; d < 4; d++) {
        // la case voisine est-elle déjà ouverte à la marche ? Sinon (cloison, muret) un enjambement peut s'y poser
        let open = false;
        for (let j = st[id]; j < st[id + 1] && !open; j++) { const m = adj[j]; if (Math.abs(ny[m] - h) <= 0.62 && Math.floor(nx[m] - NAV.x0) === cx + DX[d] && Math.floor(nz[m] - NAV.z0) === cz + DZ[d]) open = true; }
        for (let k = 1; k <= 3; k++) {
          const ncx = cx + DX[d] * k, ncz = cz + DZ[d] * k;
          if (ncx < 0 || ncz < 0 || ncx >= W || ncz >= H) break;
          for (const m of NAV.cells[ncz * W + ncx]) {
            if (comp[m] !== main) continue;
            const dh = ny[m] - h;
            let t = 0;
            if (k === 1 && dh > STEP + 0.02 && dh <= NAV_LEAP.up) t = 1;
            else if (k === 1 && dh < -(STEP + 0.02) && dh >= -NAV_LEAP.down) t = 2;
            else if (Math.abs(dh) <= 0.62 && !open) t = 3;
            if (!t || !head && t !== 2 || linked(id, m)) continue;
            if (t === 2) { // on tombe : à ciel ouvert au-dessus de l'arrivée, rien sur le trajet
              if (ceilingAbove(nx[m], nz[m], ny[m] + 0.3, 0.35) < h + 1.8 || !navLinkClear(nx[id], nz[id], h, nx[m], nz[m], ny[m])) continue;
              const o = navObstacle(nx[id], nz[id], h, nx[m], nz[m]); if (o.any || o.closed) continue; // une rambarde au bord, un muret : on ne tombe pas par là
              from.push(id); to.push(m); kind.push(2); lead.push(0); cost.push(hyp(1, dh * 0.5) + 1.2 - dh * 0.4);
            } else {
              const o = navObstacle(nx[id], nz[id], Math.min(h, ny[m]), nx[m], nz[m]);
              if (!o.any || o.closed || (t === 1 && o.top > ny[m] + 0.05)) continue;
              from.push(id); to.push(m); kind.push(t); lead.push(o.lead); cost.push(hyp(k, Math.abs(dh) * 1.5) + 2 + (o.top - Math.min(h, ny[m])) * 1.5);
            }
          }
        }
      }
    }
  }
  const M = from.length; if (!M) return;
  const extra = new Int32Array(N); for (let i = 0; i < M; i++) extra[from[i]]++;
  const st2 = new Int32Array(N + 1); for (let i = 0; i < N; i++) st2[i + 1] = st2[i] + (st[i + 1] - st[i]) + extra[i];
  const adj2 = new Int32Array(st2[N]), cost2 = new Float32Array(st2[N]), kind2 = new Uint8Array(st2[N]), lead2 = new Float32Array(st2[N]), fill = new Int32Array(N);
  for (let i = 0; i < N; i++) { let p = st2[i]; for (let j = st[i]; j < st[i + 1]; j++, p++) { adj2[p] = adj[j]; cost2[p] = NAV.adjCost[j]; } fill[i] = p; }
  for (let i = 0; i < M; i++) { const p = fill[from[i]]++; adj2[p] = to[i]; cost2[p] = cost[i]; kind2[p] = kind[i]; lead2[p] = lead[i]; }
  NAV.adjStart = st2; NAV.adj = adj2; NAV.adjCost = cost2; NAV.adjKind = kind2; NAV.adjLead = lead2;
}

/* Déchargement de la carte */
function navUnload() {
  EFC_NAV_EDGE_CACHE.graph = EFC_NAV_EDGE_CACHE.states = null;
  for (const k of ['cells', 'nx', 'ny', 'nz', 'adjStart', 'adj', 'adjCost', 'adjKind', 'adjLead', 'kind', 'lead', 'g', 'f', 'from', 'stamp', 'closed', 'comp']) NAV[k] = null;
  NAV.count = 0; efcNavJamClear();
}
/* Composantes connexes : sert à éviter les nœuds isolés (dessus de caisses) */
function computeComponents() {
  const N = NAV.count, comp = new Int32Array(N).fill(-1); let c = 0, big = 0, bigSize = 0;
  const stack = [];
  for (let i = 0; i < N; i++) {
    if (comp[i] >= 0) continue;
    let size = 0; stack.push(i); comp[i] = c;
    while (stack.length) {
      const n = stack.pop(); size++;
      for (let j = NAV.adjStart[n]; j < NAV.adjStart[n + 1]; j++) { const m = NAV.adj[j]; if (comp[m] < 0) { comp[m] = c; stack.push(m); } }
    }
    if (size > bigSize) { bigSize = size; big = c; }
    c++;
  }
  NAV.comp = comp; NAV.mainComp = big;
}

/* LoYa W95: ground that every bot keeps off though nothing stands on it (a minefield, 97n-efc-loya-minefields.js): turned rectangles
   { x, y, z, c, s, hw, hd }, c and s the cosine and sine of its yaw. They count as a runtime box does: change the list with efcNavZonesSet. */
const EFC_NAV_ZONES = [];
function efcNavZonesSet(L) { EFC_NAV_ZONES.length = 0; EFC_NAV_ZONES.push(...L); efcRuntimeBoxRevision++; }
function efcNavZoneAt(x, y, z, pad = 0) {
  for (const q of EFC_NAV_ZONES) { const dx = x - q.x, dz = z - q.z; if (Math.abs(dx * q.c - dz * q.s) < q.hw + pad && Math.abs(dx * q.s + dz * q.c) < q.hd + pad && Math.abs(y - q.y) < 1.6) return q; }
  return null;
}

/* The static path graph stays intact. Reject only nodes and sampled segments touched by current raid boxes. */
function efcNavRuntimeClear(x, y, z) {
  if (EFC_NAV_ZONES.length && efcNavZoneAt(x, y, z)) return false;
  if (!EFC_RUNTIME_BOXES.size) return true;
  const r = EFC_NAV_BODY + 0.01; // LoYa PF3: the room a body needs (NAV_R, 0.42, closed alleys a man walks through)
  for (let cx = Math.floor((x - r) / HCELL); cx <= Math.floor((x + r) / HCELL); cx++)
    for (let cz = Math.floor((z - r) / HCELL); cz <= Math.floor((z + r) / HCELL); cz++) {
      const bucket = EFC_RUNTIME_CELLS.get(cx * 1000 + cz);
      if (!bucket) continue;
      for (const { box } of bucket) {
        if (box.y1 <= y + 0.3 || box.y0 >= y + 1.7) continue;
        const bx = clamp(x, box.x0, box.x1), bz = clamp(z, box.z0, box.z1);
        if ((x - bx) ** 2 + (z - bz) ** 2 < r * r) return false;
      }
    }
  return true;
}

/* Any runtime box cell within NAV_R of the box spanned by two points? (the cells every efcNavRuntimeClear sample along that edge looks at) */
function efcNavRuntimeNear(x0, z0, x1, z1) {
  const r = NAV_R;
  for (const q of EFC_NAV_ZONES) { const R = q.hw + q.hd; if (Math.max(x0, x1) > q.x - R && Math.min(x0, x1) < q.x + R && Math.max(z0, z1) > q.z - R && Math.min(z0, z1) < q.z + R) return true; }
  for (let cx = Math.floor((Math.min(x0, x1) - r) / HCELL); cx <= Math.floor((Math.max(x0, x1) + r) / HCELL); cx++)
    for (let cz = Math.floor((Math.min(z0, z1) - r) / HCELL); cz <= Math.floor((Math.max(z0, z1) + r) / HCELL); cz++) {
      const bucket = EFC_RUNTIME_CELLS.get(cx * 1000 + cz);
      if (bucket && bucket.size) return true;
    }
  return false;
}
function efcNavRuntimeEdge(from, to, j = -1) {
  const nx = NAV.nx, ny = NAV.ny, nz = NAV.nz;
  if (!efcNavRuntimeNear(nx[from], nz[from], nx[to], nz[to])) return true; // LoYa S50 #3: no runtime box near the edge (most of them), no sampling
  if (!efcNavRuntimeClear(nx[to], ny[to], nz[to])) return false;
  const steps = Math.ceil(hyp(nx[from] - nx[to], nz[from] - nz[to]) / 0.45);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (!efcNavRuntimeClear(lerp(nx[from], nx[to], t), lerp(ny[from], ny[to], t), lerp(nz[from], nz[to], t))) return false;
  }
  // LoYa PF3: a crate beside a wall that is there anyway: is there still room for a body between the two?
  return j >= 0 && NAV.adjKind[j] > 0 || efcNavSweep(nx[from], nz[from], ny[from], nx[to], nz[to], ny[to], 0.34, true) || efcNavBodyWalks(nx[from], nz[from], ny[from], nx[to], nz[to], ny[to]) && efcNavAside(nx[from], nz[from], ny[from], nx[to], nz[to], ny[to]);
}

/* A* revisits the same edges across bots and replans. Resample only after a map
   rebuild or a runtime collider change. The graph itself is never modified. */
const EFC_NAV_EDGE_CACHE = { graph: null, revision: -1, states: null };
function efcNavEdgeStates() {
  if (!EFC_RUNTIME_BOXES.size && !EFC_NAV_ZONES.length) return null;
  const c = EFC_NAV_EDGE_CACHE;
  if (c.graph !== NAV.adj) {
    c.graph = NAV.adj;
    c.states = new Uint8Array(NAV.adj.length);
  } else if (c.revision !== efcRuntimeBoxRevision) c.states.fill(0);
  c.revision = efcRuntimeBoxRevision;
  return c.states;
}

/* LoYa S50 #6: a goal walled in by runtime boxes (containers, sandbags placed for the raid) is unreachable, but A* only learns it after
   visiting the whole map (30000 steps, 8 to 15 ms in one bot's frame, every replan). Before searching, the nodes that can still reach
   the goal are flooded backwards from it, up to EFC_NAV_POCKET.max; a flood that closes below that is a pocket, kept per runtime box
   revision, and a start outside it fails at once. Reverse edges are built once per graph (one-way drops and jumps count right). */
const EFC_NAV_POCKET = { max: 1500, graph: null, rs: null, ra: null, rev: -1, memo: new Map(), q: null, seen: null, gen: 0 };
function efcNavPocket(e, edgeStates) {
  const P = EFC_NAV_POCKET, n = NAV.adjStart.length - 1;
  if (P.graph !== NAV.adj) { // reverse adjacency (CSR): for each node, the forward edge indices that end at it
    const rs = new Int32Array(n + 1), ra = new Int32Array(NAV.adj.length);
    for (let j = 0; j < NAV.adj.length; j++) rs[NAV.adj[j] + 1]++;
    for (let i = 0; i < n; i++) rs[i + 1] += rs[i];
    const fill = rs.slice(0, n);
    for (let m = 0; m < n; m++) for (let j = NAV.adjStart[m]; j < NAV.adjStart[m + 1]; j++) ra[fill[NAV.adj[j]]++] = j;
    const src = new Int32Array(NAV.adj.length); for (let m = 0; m < n; m++) for (let j = NAV.adjStart[m]; j < NAV.adjStart[m + 1]; j++) src[j] = m;
    Object.assign(P, { graph: NAV.adj, rs, ra, src, rev: -1, q: new Int32Array(P.max + 1), seen: new Uint32Array(n), gen: 0 });
  }
  if (P.rev !== efcRuntimeBoxRevision) { P.rev = efcRuntimeBoxRevision; P.memo.clear(); }
  if (P.memo.has(e)) return P.memo.get(e);
  const gen = ++P.gen, q = P.q; let h = 0, t = 0, open = false; q[t++] = e; P.seen[e] = gen;
  while (h < t) {
    const v = q[h++];
    for (let k = P.rs[v]; k < P.rs[v + 1]; k++) {
      const j = P.ra[k], m = P.src[j]; if (P.seen[m] === gen) continue;
      if ((edgeStates[j] || (edgeStates[j] = efcNavRuntimeEdge(m, v, j) ? 1 : 2)) === 2) continue;
      if (t >= P.max) { open = true; break; }
      P.seen[m] = gen; q[t++] = m;
    }
    if (open) break;
  }
  const pocket = open ? null : new Set(q.subarray(0, t));
  P.memo.set(e, pocket); return pocket;
}

function navNode(x, y, z) {
  const cx0 = Math.floor(x - NAV.x0), cz0 = Math.floor(z - NAV.z0);
  let best = -1, bd = 1e9;
  for (let r = 0; r <= 4 && best < 0; r++) {
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      const cx = cx0 + dx, cz = cz0 + dz;
      if (cx < 0 || cz < 0 || cx >= NAV.W || cz >= NAV.H) continue;
      for (const id of NAV.cells[cz * NAV.W + cx]) {
        if (NAV.comp[id] !== NAV.mainComp) continue;
        const dy = NAV.ny[id] - y;
        if (dy > 0.9 || !efcNavRuntimeClear(NAV.nx[id], NAV.ny[id], NAV.nz[id])) continue;
        const d = Math.abs(dy) * 3 + hyp(NAV.nx[id] - x, NAV.nz[id] - z);
        if (d < bd) { bd = d; best = id; }
      }
    }
  }
  return best;
}

/* LoYa PF7: where a man was held twice in a row, the way costs more for a while, so he and the men behind him take another one if there is one */
const EFC_NAV_JAM = { at: new Map(), until: -99, cost: 8, last: 15, r: 0.95 };
function efcNavJamClear() { EFC_NAV_JAM.at.clear(); EFC_NAV_JAM.until = -99; }
function efcNavJamAt(x, y, z) {
  const J = EFC_NAV_JAM, t = MATCH.time + J.last, cx = Math.floor(x - NAV.x0), cz = Math.floor(z - NAV.z0);
  if (J.at.size > 400) efcNavJamClear();
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    if (cx + i < 0 || cz + j < 0 || cx + i >= NAV.W || cz + j >= NAV.H) continue;
    for (const id of NAV.cells[(cz + j) * NAV.W + cx + i]) if (Math.abs(NAV.ny[id] - y) < 1.2 && hyp(NAV.nx[id] - x, NAV.nz[id] - z) < J.r) { J.at.set(id, t); J.until = t; }
  }
}
/* LoYa PF4: the node nearest to a place that a man standing at node s can really get to: for a goal inside furniture, on a roof or in a
   room that the raid's own objects have closed. Rings of cells round the place, 8 m at most; -1 when there is none. */
function efcNavNearest(p, s) {
  const cx0 = Math.floor(p.x - NAV.x0), cz0 = Math.floor(p.z - NAV.z0), states = efcNavEdgeStates();
  let best = -1, bd = 1e9;
  for (let r = 0; r <= 8 && r < bd + 1; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx += Math.abs(dz) === r ? 1 : Math.max(1, 2 * r)) {
    const cx = cx0 + dx, cz = cz0 + dz; if (cx < 0 || cz < 0 || cx >= NAV.W || cz >= NAV.H) continue;
    for (const id of NAV.cells[cz * NAV.W + cx]) {
      if (NAV.comp[id] !== NAV.mainComp) continue;
      const dy = Math.abs(NAV.ny[id] - p.y), d = hyp(NAV.nx[id] - p.x, NAV.nz[id] - p.z) + (dy > 0.9 ? dy * 2 : 0);
      if (d >= bd || dy > 5 || !efcNavRuntimeClear(NAV.nx[id], NAV.ny[id], NAV.nz[id])) continue;
      if (states && id !== s) { const pk = efcNavPocket(id, states); if (pk && !pk.has(s)) continue; }
      bd = d; best = id;
    }
  }
  return best;
}
/* LoYa PF9: does something the raid put down since (a vehicle that stopped, sandbags) lie on the next stretch of this way? */
function efcNavPathShut(from, path, i) {
  let a = from, left = 25;
  for (; i < path.length && left > 0; i++) {
    const p = path[i], d = hyp(p.x - a.x, p.z - a.z), n = Math.max(1, Math.ceil(d / 0.45));
    if (efcNavRuntimeNear(a.x, a.z, p.x, p.z)) for (let k = i === 0 || a === from ? Math.min(n, 2) : 1; k <= n; k++) { const t = k / n; if (!efcNavRuntimeClear(lerp(a.x, p.x, t), lerp(a.y, p.y, t), lerp(a.z, p.z, t))) return true; }
    left -= d; a = p;
  }
  return false;
}

/* Tas binaire minimal pour A* */
const HEAP = { a: new Int32Array(40000), n: 0 };
function heapPush(id) {
  const a = HEAP.a, f = NAV.f; let i = HEAP.n++; a[i] = id;
  while (i > 0) { const p = (i - 1) >> 1; if (f[a[p]] <= f[a[i]]) break; const t = a[p]; a[p] = a[i]; a[i] = t; i = p; }
}
function heapPop() {
  const a = HEAP.a, f = NAV.f, top = a[0]; a[0] = a[--HEAP.n]; let i = 0;
  for (;;) {
    const l = i * 2 + 1, r = l + 1; let m = i;
    if (l < HEAP.n && f[a[l]] < f[a[m]]) m = l; if (r < HEAP.n && f[a[r]] < f[a[m]]) m = r;
    if (m === i) break; const t = a[m]; a[m] = a[i]; a[i] = t; i = m;
  }
  return top;
}
/* sid : nœud de départ imposé (le plus proche qu'on rejoint en ligne droite), à défaut le plus proche tout court */
function findPath(from, to, sid = -1) {
  const s = sid >= 0 ? sid : navNode(from.x, from.y, from.z), e = navNode(to.x, to.y, to.z);
  if (s < 0 || e < 0) return null;
  const jam = EFC_NAV_JAM.until > MATCH.time ? EFC_NAV_JAM.at : null; // LoYa PF7
  const gen = ++NAV.gen, g = NAV.g, f = NAV.f, fr = NAV.from, st = NAV.stamp, cl = NAV.closed, kd = NAV.kind;
  const ex = NAV.nx[e], ey = NAV.ny[e], ez = NAV.nz[e], edgeStates = efcNavEdgeStates();
  if (edgeStates && s !== e) { const pk = efcNavPocket(e, edgeStates); if (pk && !pk.has(s)) return null; } // goal walled in: no full-map search
  HEAP.n = 0; st[s] = gen; g[s] = 0; f[s] = hyp(NAV.nx[s] - ex, NAV.nz[s] - ez); fr[s] = -1; heapPush(s);
  let iter = 0, found = false;
  while (HEAP.n > 0 && iter++ < 30000) {
    const n = heapPop();
    if (cl[n] === gen) continue; cl[n] = gen;
    if (n === e) { found = true; break; }
    for (let j = NAV.adjStart[n]; j < NAV.adjStart[n + 1]; j++) {
      const m = NAV.adj[j]; if (cl[m] === gen) continue;
      const ng = g[n] + NAV.adjCost[j] + (jam && jam.get(m) > MATCH.time ? EFC_NAV_JAM.cost : 0);
      if (st[m] !== gen || ng < g[m]) {
        if (edgeStates) {
          const state = edgeStates[j] || (edgeStates[j] = efcNavRuntimeEdge(n, m, j) ? 1 : 2);
          if (state === 2) continue;
        }
        st[m] = gen; g[m] = ng; fr[m] = n; kd[m] = NAV.adjKind[j]; NAV.lead[m] = NAV.adjLead[j];
        f[m] = ng + hyp3(NAV.nx[m] - ex, NAV.nz[m] - ez, (NAV.ny[m] - ey)) * 1.05;
        if (HEAP.n < HEAP.a.length) heapPush(m);
      }
    }
  }
  if (!found) return null;
  const ids = []; for (let n = e; n >= 0; n = fr[n]) ids.push(n);
  ids.reverse();
  const pts = ids.map((id) => { const v = new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]); v.pin = v.jump = v.drop = false; v.lead = 0; return v; });
  for (let i = 1; i < ids.length; i++) { const k = kd[ids[i]]; if (k) { pts[i].pin = pts[i - 1].pin = true; if (k === 2) pts[i].drop = true; else { pts[i].jump = true; pts[i].lead = NAV.lead[ids[i]]; } } } // pin : un point de saut ou de chute ne se coupe pas
  return smoothPath(pts);
}
function navWalkable(a, b) {
  const d = hyp(b.x - a.x, b.z - a.z), steps = Math.ceil(d / 0.45);
  let h = a.y, px = a.x, pz = a.z, uneven = false;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t), ph = h;
    const cx = Math.floor(x - NAV.x0), cz = Math.floor(z - NAV.z0);
    if (cx < 0 || cz < 0 || cx >= NAV.W || cz >= NAV.H) return false;
    let ok = false;
    for (const id of NAV.cells[cz * NAV.W + cx]) { if (NAV.comp[id] === NAV.mainComp && Math.abs(NAV.ny[id] - h) <= 0.5) { h = NAV.ny[id]; ok = !(EFC_NAV_JAM.until > MATCH.time && EFC_NAV_JAM.at.get(id) > MATCH.time); break; } } // LoYa PF1: never over the top of a bench or a crate, which nobody can step up to
    if (!ok || !efcNavRuntimeClear(x, h, z)) return false;
    if (!navLinkClear(px, pz, ph, x, z, h) || !efcNavSweep(px, pz, ph, x, z, h, EFC_NAV_BODY)) return false; // LoYa W50: a wall thinner than the grid lies between two walkable cells; the links avoid it, the shortcut went through it
    px = x; pz = z; if (Math.abs(h - a.y) > 0.15) uneven = true;
    if (VOID.on && groundHeight(x, z, h + 0.05, 0.3) <= VOID.floor + 1) return false; // un raccourci ne passe pas au-dessus du vide (coin d'une case du bord)
  }
  if (Math.abs(h - b.y) >= 0.5) return false;
  if (!uneven && Math.abs(a.y - b.y) < 0.15) return true;
  // LoYa PF1: the network has one height a metre; beside a flight of stairs the floor above lies half a step too high for the feet themselves
  h = a.y; px = a.x; pz = a.z; const n = Math.ceil(d / 0.15);
  for (let i = 1; i <= n; i++) {
    const t = i / n, x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t), g = groundHeight(x, z, h, 0.3);
    if (g < h - 0.7 && g < b.y - 0.3 || !efcNavSweep(px, pz, h, x, z, h, 0.33)) return false;
    h = g; px = x; pz = z;
  }
  return Math.abs(h - b.y) < 0.35;
}
function smoothPath(pts) {
  if (pts.length <= 2) return pts;
  const out = [pts[0]]; let i = 0;
  while (i < pts.length - 1) {
    let j = Math.min(pts.length - 1, i + 14);
    for (let k = i + 1; k < j; k++) if (pts[k].pin) { j = k; break; }
    while (j > i + 1 && !navWalkable(pts[i], pts[j])) j--;
    out.push(pts[j]); i = j;
  }
  return out;
}
function randomNavPoint(x0, x1, z0, z1) {
  for (let k = 0; k < 40; k++) {
    const x = rand(x0, x1), z = rand(z0, z1);
    const id = navNode(x, gy0(x, z), z);
    if (id >= 0 && Math.abs(NAV.nx[id] - x) < 2 && Math.abs(NAV.nz[id] - z) < 2) return new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]);
  }
  return null;
}
