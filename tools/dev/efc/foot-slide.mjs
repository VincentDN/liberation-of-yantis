// The measuring of loya-foot-slide.mjs, run inside the page (also by test-loya-feet.mjs).
/* One man, 60 steps a second, over a floor of our own */
export function footLab() {
  const X = 700, e = entities.find((o) => !o.isPlayer && o.model && !o.efcMarksman && !o.efcShw), S = e.model, dt = 1 / 60, keep = [groundHeight, RELIEF.on, VOID.on], out = {};
  let H = () => 0; groundHeight = (x, z) => H(x, z); RELIEF.on = false; VOID.on = false;
  const stairs = (x, z) => Math.floor((X - z) / 0.3) * 0.17, slope = (x, z) => (X - z) * 0.36, cross = (x) => (x - X) * 0.36;
  const run = (name, o) => {
    H = o.H || (() => 0);
    Object.assign(e, { alive: true, off: false, efcProne: null, efcDowned: null, efcTip: null, efcStg: null, pitch: 0, onGround: true, vy: 0, recoil: 0, efcPose: o.pose || 0, target: null, visible: false, lastShotT: -9, lastSeenT: -99, slideT: 0, slideAmt: 0, crouchAmt: o.c || 0, crouch: !!o.c, sprinting: !!o.sprint, arms: Object.assign(e.arms, { reload: null, adsW: 0 }) });
    Object.assign(S, { rag: null, efcPr: 0, efcDn: 0, cyc: undefined, plantOn: false, gyL: 0, gyR: 0 });
    e.pos.set(X, 0, X); e.yaw = 0; e.vel.set(0, 0, 0);
    const F = [0, 1].map(() => ({ x: 0, z: 0, on: false })); let slide = 0, way = 0, off = 0, n = 0, worst = 0, low = 0, jolt = 0, py = 0, T = o.T || 6;
    for (let f = 0; f < T * 60; f++) {
      const t = f * dt, w = o.at(t); e.yaw = w.yaw || 0; if (o.aim) e.lastShotT = MATCH.time;
      if (w.c !== undefined) e.crouchAmt = w.c;
      const k = Math.exp(-(o.acc || 12) * dt); e.vel.x = w.x + (e.vel.x - w.x) * k; e.vel.z = w.z + (e.vel.z - w.z) * k;
      e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt;
      e.pos.y = Math.max(H(e.pos.x, e.pos.z), H(e.pos.x, e.pos.z - 0.15), H(e.pos.x, e.pos.z + 0.15), H(e.pos.x - 0.15, e.pos.z), H(e.pos.x + 0.15, e.pos.z)) - (o.H === slope || o.H === cross ? 0.054 : 0); // (as the controller: it stands on a stair at once)
      animSoldier(e, dt); if (t < 1) { F.forEach((p, i) => { const j = S.J[i ? J_FTR : J_FTL]; p.x = j.x; p.z = j.z; p.on = false; }); continue; }
      way += Math.hypot(e.vel.x, e.vel.z) * dt; let best = 9; const hip = S.J[J_PEL].y; if (n) jolt = Math.max(jolt, Math.abs(hip - py)); py = hip;
      F.forEach((p, i) => {
        const j = S.J[i ? J_FTR : J_FTL], h = j.y - H(j.x, j.z) - 0.085, on = h < 0.03;
        if (on && p.on) slide += Math.hypot(j.x - p.x, j.z - p.z); p.x = j.x; p.z = j.z; p.on = on; best = Math.abs(h) < Math.abs(best) ? h : best; low = Math.min(low, h);
      });
      off += Math.abs(best); worst = Math.max(worst, Math.abs(best)); n++;
    }
    out[name] = { slide: +(slide * 100 / (way > 0.5 ? way : T - 1)).toFixed(1), off: +(off * 100 / n).toFixed(1), worst: +(worst * 100).toFixed(1), sunk: +(-low * 100).toFixed(1), jolt: +(jolt * 100).toFixed(1) };
  };
  const go = (v, a = 0) => () => ({ x: -Math.sin(a) * v, z: -Math.cos(a) * v }), r = Math.PI;
  for (const v of [0.4, 0.7, 1.3, 2.2, 3, 4]) run('forward ' + v, { at: go(v), pose: v === 1.3 ? 1 : v === 2.2 ? 2 : 0 });
  run('sprint 6', { at: go(6), sprint: 1 }); run('crouch 1.8', { at: go(1.8), c: 1 }); run('crouch 0.6', { at: go(0.6), c: 1 });
  run('aim side 2', { at: go(2, r / 2), aim: 1 }); run('aim diagonal 2', { at: go(2, r / 4), aim: 1 }); run('aim back 2', { at: go(2, r), aim: 1 });
  run('stand', { at: go(0) }); run('stop and go', { at: (t) => go(t % 2 < 1 ? 3 : 0)() });
  run('dodge left right', { at: (t) => go(2.6, t % 1.6 < 0.8 ? r / 2 : -r / 2)(), aim: 1 });
  run('curve', { at: (t) => ({ yaw: t, x: -Math.sin(t) * 2.2, z: -Math.cos(t) * 2.2 }), pose: 2 });
  run('aim while circling', { at: (t) => ({ yaw: Math.sin(t * 2) * 1.2, x: 0, z: -2 }), aim: 1 });
  run('turn standing', { at: (t) => ({ yaw: Math.floor(t / 1.5) * 1.5 + Math.min(1, (t % 1.5) / 0.3) * 1.5, x: 0, z: 0 }) });
  run('turn crouched', { c: 1, at: (t) => ({ yaw: Math.floor(t / 1.5) * 1.5 + Math.min(1, (t % 1.5) / 0.3) * 1.5, x: 0, z: 0 }) });
  run('crouch and rise', { at: (t) => ({ x: 0, z: 0, c: 0.5 - 0.5 * Math.cos(t * 2) }) });
  for (const [n, h] of [['slope', slope], ['stairs', stairs]]) for (const [m, a] of [['up', 0], ['down', r]]) run(n + ' ' + m, { H: h, at: (t) => { const g = go(1.8, a)(); return { ...g, yaw: a, }; } });
  run('across slope', { H: cross, at: go(1.8) }); run('stand on slope', { H: slope, at: go(0) }); run('stand across', { H: cross, at: go(0) });
  run('stairs down fast', { H: stairs, at: (t) => ({ ...go(4, r)(), yaw: r }) });
  const ridge = (x, z) => -Math.abs(z - X) * 0.36;
  for (const [n, h] of [['slope', slope], ['ridge', ridge]]) for (const how of ['efcProne', 'efcDowned']) {
    H = h; Object.assign(e, { efcProne: null, efcDowned: null, crouchAmt: 0, onGround: true, yaw: 0 }); e[how] = { t0: 0, since: 0 }; e.pos.set(X, 0, X); e.vel.set(0, 0, 0);
    Object.assign(S, { efcPr: 0, efcDn: 0 }); for (let f = 0; f < 150; f++) { e.lastShotT = MATCH.time; animSoldier(e, dt); }
    let sunk = 0, off = 0; const N = [J_CHE, J_PEL, J_KNL, J_FTL, J_KNR, J_FTR]; for (const i of N) { const j = S.J[i], g = j.y - H(j.x, j.z); sunk = Math.max(sunk, 0.05 - g); off = Math.max(off, g); }
    e[how] = null; out[(how === 'efcProne' ? 'prone ' : 'downed ') + n] = { sunk: +(sunk * 100).toFixed(1), highest: +(off * 100).toFixed(1) };
  }
  [groundHeight, RELIEF.on, VOID.on] = keep;
  return out;
}
/* Every living man in a real raid, by what he is doing */
export function footRaid(sec) {
  EFC_ANIML.minDt = 0; const dt = 1 / 60, P = new Map(), R = {};
  if (typeof PL !== 'undefined') PL.ent.hp = 1e9;
  const add = (k, slide, way, off, sunk) => { const r = R[k] || (R[k] = { slide: 0, way: 0, off: 0, n: 0, sunk: 0, far: 0 }); r.slide += slide; r.way += way; r.off += Math.abs(off); r.n++; r.sunk += sunk; if (off > 0.05) r.far++; };
  for (let f = 0; f < sec * 60 && MATCH.state === 'playing'; f++) {
    PL.ent.hp = 100; matchTick(dt, false);
    for (const e of entities) {
      if (e.isPlayer || !e.alive || e.off || !e.model || !e.onGround || efcLying(e) || e.model.efcPr > 0.01 || e.efcMarksman || e.model.efcDn > 0.01) { P.delete(e); continue; }
      const J = e.model.J, p = P.get(e) || { ok: 0, f: [{}, {}], x: 0, z: 0, yaw: 0 };
      const way = Math.hypot(e.pos.x - p.x, e.pos.z - p.z), v = Math.hypot(e.vel.x, e.vel.z); let s = 0, best = 9, sunk = 0;
      for (let i = 0; i < 2; i++) {
        const j = J[i ? J_FTR : J_FTL], q = p.f[i], h = j.y - groundHeight(j.x, j.z, e.pos.y + 0.35, 0.06) - 0.085, on = h < 0.03;
        if (on && q.on && p.ok) s += Math.hypot(j.x - q.x, j.z - q.z); q.x = j.x; q.z = j.z; q.on = on; if (Math.abs(h) < Math.abs(best)) best = h; sunk = Math.max(sunk, -h);
      }
      if (p.ok && way < 0.5) { const c = (e.crouchAmt > 0.5 ? 'crouch ' : '') + (v < 0.2 ? 'still' : v < 0.8 ? 'slow' : v < 2.4 ? 'walk' : v < 4.2 ? 'run' : 'sprint'); add(c, s, way, best, sunk); add('all', s, way, best, sunk); if (Math.abs(way / dt - v) > 0.3) add('pushed', s, way, best, sunk); }
      p.ok = 1; p.x = e.pos.x; p.z = e.pos.z; P.set(e, p);
    }
  }
  const out = {}; for (const [k, r] of Object.entries(R)) out[k] = `slide ${(r.slide * 100 / (k.endsWith('still') ? r.n / 60 : r.way)).toFixed(1)} cm/${k.endsWith('still') ? 's' : 'm'}, off ${(r.off * 100 / r.n).toFixed(1)}, sunk ${(r.sunk * 100 / r.n).toFixed(1)}, floating ${(r.far * 100 / r.n).toFixed(1)} %, ${(r.n / 60).toFixed(0)} s`;
  return out;
}
