/* LoYa W88: what the newer systems do can be heard (22 Dec 2026). Recordings we already have (assets/sfx: handling, foley, inventory_foley,
   loya_field, impacts), no new ones. This file only listens: it reads the state and the events of the other systems and plays a sound where the
   thing happens. It changes no rule and is never a sound event, so no soldier reacts to it.
     the radio operator (96e)  keys his handset, lets go when the call is through, an open line when he falls in the middle of it
     the supply cache (91f)    heavy, when you lift it and when it lands
     engineers (98o)           every bag of a wall, a mine set, a mine lifted (their digging is their own)
     medics (98e)              bandages and tins while they work, the bag closed when they are done
     rockets (98g)             the tube coming off the shoulder: your warning to keep out from behind it
     the patrol (99g)          straps and plates on the march, some way beyond where their steps carry
   Levels measured next to steps, voices and the open air (W114, tools/dev/loya/sound-levels.mjs): run it again after changing one.
   Tests: EFC_HEAR.log has every sound asked for. */
const EFC_HEAR = {
  // [bank, gain, delay in s, rate]; ref: m at which it is at full level; far: m beyond which it is not played; foe: louder while you listen (hold 1)
  set: {
    handset: { far: 60, ref: 4, foe: true, play: [['hf_handle', 0.4, 0, 1.1]] },
    cacheUp: { far: 20, ref: 3, play: [['invf_plate_pick', 0.2, 0, 0.82], ['hf_handle', 0.12, 0.12, 0.8], ['lx_cloth', 0.12, 0.3, 0.9]] },
    cacheDown: { far: 30, ref: 4, play: [['invf_plate_place', 0.28, 0, 0.75], ['i_dirt', 0.12, 0.03, 0.75]] },
    bag: { far: 30, ref: 4, play: [['invf_fabric_place', 0.36, 0, 0.75], ['i_dirt', 0.13, 0.05, 0.7]] },
    mineSet: { far: 25, ref: 3, play: [['invf_metal_place', 0.4, 0, 0.85], ['hf_ratchet', 0.14, 0.35, 1.1]] },
    mineUp: { far: 25, ref: 3, play: [['invf_metal_pick', 0.45, 0, 0.9]] },
    care: { far: 25, ref: 3, any: [['invf_med_pick', 0.4, 0, 1], ['invf_fabric_pick', 0.44, 0, 1.1], ['invf_med_place', 0.32, 0, 1]] },
    careDone: { far: 25, ref: 3, play: [['invf_fabric_place', 0.4, 0, 1.05]] },
    tube: { far: 40, ref: 5, play: [['invf_rifle_equip', 0.6, 0, 0.85], ['hf_clunk', 0.35, 0.35, 0.85]] },
    march: { far: 45, ref: 6, foe: true, any: [['s_gear', 0.34, 0, 1], ['s_gear', 0.34, 0, 0.9], ['lx_plate', 0.4, 0, 0.95]] },
  },
  radio: 1.6, // his set, here and while he talks (96e)
  every: { care: [1, 1.5], march: [0.5, 0.9] }, // s
  cache: false, marchT: 0, mines: new Set(), log: [],
};
function efcHearLog(k) { EFC_HEAR.log.push(k); if (EFC_HEAR.log.length > 60) EFC_HEAR.log.shift(); }
/* Plays the sound k at pos; false when it is too far away. your: in your own hands, no direction */
function efcHear(k, pos, your) {
  const S = EFC_HEAR.set[k]; if (!your && pos.distanceTo(camera.position) > S.far) return false;
  efcHearLog(k); if (!AU.ready) return true;
  const o = auOut(your ? null : pos, 0.1, S.foe && EFC_LISTEN.on ? EFC_LISTEN.steps : 1, 1.1, S.ref), t = AU.ctx.currentTime;
  for (const [bank, gain, delay, rate] of S.any ? [pick(S.any)] : S.play) if (sfxHas(bank)) sfxPlay(bank, o, t + delay, { gain, rate: rate * rand(0.95, 1.05) });
  return true;
}

/* ---------- The operator ---------- */
function efcHearRadio(b, kind) {
  if (!efcHear('handset', b.pos)) return;
  efcHearLog('radio ' + kind); if (!AU.ready) return;
  const o = auOut(b.pos.clone().setY(b.pos.y + 1.2), 0.2, EFC_HEAR.radio * (EFC_LISTEN.on ? EFC_LISTEN.steps : 1), 1.2, 4), t = AU.ctx.currentTime + 0.12;
  if (kind === 'open') nz(o, t, 1.6, 'bandpass', 2100, 1700, 1.2, 0.38, 0.02); // nobody lets go of the key: static until it fades
  else if (!efcRadioBeep(o, t, kind)) efcRadioSquelch(o, t, 0.4);
}
efcOn('operator:call', (b) => efcHearRadio(b, 'in'));
efcOn('operator:sent', (b) => efcHearRadio(b, 'out'));
efcOn('operator:dead', (b, d) => { if (d && d.calling) efcHearRadio(b, 'open'); });

/* ---------- The cache ---------- */
efcOn('inv:changed', () => {
  if (!EFC_CACHE.on || !efcRaidLive()) return;
  const now = efcCacheCarried(); if (now === EFC_HEAR.cache) return; EFC_HEAR.cache = now;
  const w = now ? null : efcCacheWorld(); efcHear(now ? 'cacheUp' : 'cacheDown', w ? new V3(w.x, w.y, w.z) : PL.ent.pos, now);
});

/* ---------- Allies at work ---------- */
function efcHearAlly(b, now) {
  const A = b.efcAlly, K = A.ac, H = A.hear || (A.hear = { tube: null, task: null, up: 0, next: 0, wall: null }); if (!K) return;
  const Q = b.alive ? K.task : null, T = b.alive ? K.tube : null;
  if (T !== H.tube) { if (T) efcHear('tube', b.pos); H.tube = T; }
  if (Q !== H.task) {
    if (H.task && !H.task.jobs && H.task.work >= EFC_AC.act[H.task.name].dur) efcHear('careDone', b.pos);
    H.task = Q; H.up = 0; H.next = 0;
  }
  if (!Q || !(Q.work > 0)) return;
  if (Q.jobs) { const W = Q.jobs[0] && Q.jobs[0].wall; if (W && W.boxes) { if (W !== H.wall) { H.wall = W; H.up = W.up; } if (W.up > H.up) { H.up = W.up; efcHear('bag', new V3(W.x, W.y, W.z)); } } return; }
  if (now >= H.next) { H.next = now + rand(...EFC_HEAR.every.care); efcHear('care', b.pos); }
}
/* An ally's mine laid or lifted: the list of 97i, compared with what it was. One that blew up has its own noise */
function efcHearMines() {
  const H = EFC_HEAR, L = EFC_MINE.list; if (L.length === H.mines.size && L.every((m) => H.mines.has(m))) return;
  for (const m of L) if (!H.mines.has(m) && m.owner && m.owner.efcAlly) efcHear('mineSet', m.p);
  for (const m of H.mines) if (!L.includes(m) && EFC_ALLY.on.some((b) => b.efcAlly.hear && b.efcAlly.hear.task && b.efcAlly.hear.task.jobs && b.pos.distanceTo(m.p) < 8)) // (he lifts all within 6 m of the first)
    efcHear('mineUp', m.p);
  H.mines = new Set(L);
}
efcOn('mine:blown', (m) => EFC_HEAR.mines.delete(m));

/* ---------- The patrol on its road: the nearest man who walks ---------- */
function efcHearPatrol(now) {
  const S = EFC_PAT, H = EFC_HEAR; if (!S.on || S.phase !== 'beat' || now < H.marchT) return;
  H.marchT = now + rand(...H.every.march); let near = null, d = Infinity;
  for (const b of S.men) if (b.alive && !b.off && hyp(b.vel.x, b.vel.z) > 0.5) { const e = b.pos.distanceTo(camera.position); if (e < d) { d = e; near = b; } }
  if (near) efcHear('march', near.pos);
}

efcOn('raid:begin', () => {
  Object.assign(EFC_HEAR, { cache: false, marchT: 0, mines: new Set(EFC_MINE.list) }); EFC_HEAR.log.length = 0;
  efcInvFoleyLoad(); // (a raid can start from the island, without the hideout's screens that ask for it)
});
efcOn('match:left', () => EFC_HEAR.mines.clear());
efcOn('tick', () => {
  if (!efcRaidLive()) return; const now = MATCH.time;
  efcHearMines(); for (const b of EFC_ALLY.on) efcHearAlly(b, now); efcHearPatrol(now);
});
