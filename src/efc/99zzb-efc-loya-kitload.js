/* LoYa: the raid loads while the player picks his kit. The operator screen (92) knows the operation, so its map is built behind it: surfaces, the place itself,
   the baked light, the bots' routes, the shader programs asked for. The job is the loading's own (mapBuild, 09a) with the same operation, light and weather, and
   stops at mapCompile: who is in the raid and with what is only known at Ready up. Then the loading screen takes the same job over and finishes it at full speed.
   The kit screen comes first: small steps run between two pictures (efcKitPace), the few that cannot be cut up (the place, its pieces, the grass) wait until the
   player's hands have been still for a moment, and never while something is dragged. Files are fetched ahead by 89z.
   Another raid, the camp or another light and weather asked for: the job is dropped and its map let go. Not for battles and large fights (the second core sets
   their pace), phones, the safe mode and players who save data. EFC_KITLOAD.off = true: the old way. */
const EFC_KITLOAD = { off: false, wait: 1200, slice: 6, quiet: 600, cap: 8000, keep: 60000, on: false, go: true, drop: false, held: false, asking: false, job: null, prev: null, input: 0, drag: false, timer: 0, left: 0, last: null };
const EFC_KITLOAD_SCREENS = new Set(['loyaop', 'hideout', 'arsenal', 'options']);
/* Is a map being built behind the kit screen (or on its way out: the next efcKitPace ends it)? */
const efcKitSlow = () => EFC_KITLOAD.on && (!EFC_KITLOAD.go || EFC_KITLOAD.drop);
const efcKitSleep = (ms) => new Promise((r) => setTimeout(r, ms));
/* After the next picture (or 50 ms, when none is drawn) */
const efcKitPicture = () => new Promise((r) => { let done = false; const go = () => { if (!done) { done = true; setTimeout(r, 0); } }; requestAnimationFrame(go); setTimeout(go, 50); });
function efcKitDropped() { return Object.assign(new Error('the map built ahead is not wanted'), { efcDropped: true }); }
function efcKitQuiet(since) { const K = EFC_KITLOAD, t = performance.now(), idle = t - K.input; return !K.drag && (idle > K.quiet || (t - since > K.cap && idle > 150)); }
/* Between two steps. long: the next one cannot be cut up. The item pictures (52, 09o) stand still while a map is loading: not during this wait */
async function efcKitPace(long) {
  const K = EFC_KITLOAD, was = MAPL.state, t0 = performance.now(); MAPL.state = 'held';
  try { // still twice, a picture apart: after a long step the clicks and moves made during it are only being handed over
    for (let still = 0; long && !K.go && still < 2;) { if (efcKitQuiet(t0)) { still++; await efcKitPicture(); } else { still = 0; await efcKitSleep(40); } }
    if (!K.go) await efcKitPicture(); } finally { MAPL.state = was; }
  if (K.drop) throw efcKitDropped();
}
async function efcKitSteps(steps) {
  let t = performance.now();
  while (!steps.next().done) if (efcKitSlow() && performance.now() - t > EFC_KITLOAD.slice) { await efcKitPace(); t = performance.now(); }
}

/* ---------- The operation is put on as Ready up will do it (loya:raidStart: 91, 96b, 96c, 98d), and taken off when the player goes elsewhere ---------- */
function efcKitWear(op, map) {
  const L = EFC_LOYA_RAID, K = EFC_KITLOAD; K.prev ||= { op: L.op, rebel: L.rebel, result: L.result, time: EFC_NIGHT.time, night: EFC_NIGHT.map, kind: EFC_WX.kind, wx: EFC_WX.map, def: EFC_DEF.map };
  L.op = op; L.result = null; EFC_NIGHT.time = efcNightTimeOf(op); EFC_WX.kind = efcWxKind(op.weather); EFC_NIGHT.map = EFC_WX.map = EFC_DEF.map = map;
}
function efcKitDoff() {
  const K = EFC_KITLOAD, p = K.prev; if (!p) return; K.prev = null;
  Object.assign(EFC_LOYA_RAID, { op: p.op, rebel: p.rebel, result: p.result }); EFC_NIGHT.time = p.time; EFC_NIGHT.map = p.night; EFC_WX.kind = p.kind; EFC_WX.map = p.wx; EFC_DEF.map = p.def;
}
function efcKitDrop() { const K = EFC_KITLOAD; clearTimeout(K.left); if (K.on) { K.drop = K.go = true; } }
function efcKitWants() {
  const op = EFC_LOYA_OP.op, net = navigator.connection; if (EFC_KITLOAD.off || (net && net.saveData) || EFC_CORE2.worker || COARSE || GFX_SAFE || !renderer || gpuLostNow() || UI.screen !== 'loyaop' || UI.busy || UI.flow || MATCH.state !== 'menu' || MATCH.online) return null;
  return op && op.map && !op.loadout && !op.battle && !op.large && !efcCall('intro:active') ? op : null;
}
/* The same key: the same map in the same light, weather and hands, whatever the operation */
const efcKitKey = (op, map) => [map, efcNightTimeOf(op), efcWxKind(op.weather), !!op.defend, op.camp || '', op.region || '', op.op || ''].join('|');
async function efcKitBegin() {
  const K = EFC_KITLOAD; if (!efcKitWants()) return;
  if (!EFC_LAZY.ready) await EFC_LAZY.promise; // the guns first: this screen shows them
  const op = efcKitWants(); if (!op) return;
  const map = mapById(efcLoyaRaidMap(op)).id, key = efcKitKey(op, map);
  if (K.on) { // one is under way: kept for the same raid, else let go, and this one after it
    if (K.key === key && !K.drop) { clearTimeout(K.left); efcKitWear(op, map); return; }
    efcKitDrop(); try { await K.asked; } catch (e) { /* as wanted */ }
    efcKitSoon(); return;
  }
  clearTimeout(K.left); efcKitWear(op, map);
  const t0 = performance.now(); Object.assign(K, { on: true, go: false, drop: false, key, last: { map, ready: 0, held: 0 } });
  K.asking = true; try { K.asked = mapEnsure(map); } finally { K.asking = false; }
  K.job = MAPL.job;
  try { await K.asked; } catch (e) { /* told where it is wanted (mapEnsure) */ } finally { K.last.ms = Math.round(performance.now() - t0); Object.assign(K, { on: false, go: true, drop: false, job: null }); }
}
const efcKitSoon = () => { clearTimeout(EFC_KITLOAD.timer); EFC_KITLOAD.timer = setTimeout(efcKitBegin, EFC_KITLOAD.wait); };

if (!EFC_CORE2.worker) {
  /* Whoever asks for a map: the same one is finished at full speed, another one drops this */
  const ensure = mapEnsure, compile = mapCompile;
  // eslint-disable-next-line no-global-assign
  mapEnsure = function (...a) {
    const K = EFC_KITLOAD; if (K.on && K.drop && !K.asking && MAPL.job === K.job) MAPL.jobId = null; // on its way out already: a new job after it, or this raid would fail with the one let go
    const r = ensure(...a); if (K.asking || !K.on) return r;
    if (MAPL.job === K.job) { if (!K.go && K.last) K.last.ready = Math.round(MAPL.p * 100); K.go = true; } else { efcKitDrop(); efcKitDoff(); } // (doff: nothing to take off once Ready up was pressed)
    return r;
  };
  /* What stands is kept here until Ready up; meanwhile the guns and soldiers of the raid that are known already (89y) are made, one in a quiet moment */
  // eslint-disable-next-line no-global-assign
  mapCompile = async function (...a) {
    const K = EFC_KITLOAD;
    if (K.on && !K.go) {
      const t0 = performance.now(), J = EFC_FILL.jobs; K.held = true; MAPL.state = 'held'; let sound = false;
      if (EFC_LAZY.ready && !EFC_FILL.off) J.push(() => { // what lies in the containers: the guns, then the pictures of the raid's panels
        const loot = efcFillLoot(); J.push(...efcGunWarmDefs(loot, true).map(efcFillGun));
        for (const k of efcThumbWarmKeys(loot)) if (!EFC_TH.url[k]) J.push(() => { const [id, v] = k.split('|'); efcThumbRender(id, v, null, () => {}); });
      });
      try {
        while (!K.go) {
          if (AU.ctx && !sound) { sound = true; efcSoundWarm(MAPL.id); if (AMB.pack) sfxLoad(AMB.pack); } // (no sound before the first press on a page: it came after the build had asked)
          if (J.length && efcKitQuiet(t0)) { const t = performance.now(); try { J.shift()(); EFC_FILL.done++; } catch (e) { /* made again where it is needed */ } const d = performance.now() - t; await efcKitPicture(); if (d > 12 && !K.go) await efcKitSleep(d * 2); } else await efcKitSleep(30);
        }
      } finally { MAPL.state = 'loading'; K.held = false; if (K.last) K.last.held = Math.round(performance.now() - t0); }
    }
    if (K.on && K.drop) throw efcKitDropped();
    return compile(...a);
  };
  /* The programs asked for ahead are handed back as they get ready, so that the kit screen never draws with one that is not (gpuDefer, 01a) */
  const ahead = mapCompileAhead;
  // eslint-disable-next-line no-global-assign
  mapCompileAhead = async function (...a) { const r = await ahead(...a); if (efcKitSlow()) gpuProgramsReady().catch(() => {}); return r; };

  efcOn('loya:op', efcKitSoon);
  efcOn('loya:raidStart', () => { const K = EFC_KITLOAD; clearTimeout(K.timer); clearTimeout(K.left); K.prev = null; }); // from here on the operation is worn for good
  efcOn('ui:screen', (name) => {
    const K = EFC_KITLOAD; if (name === 'loyaop') { efcKitSoon(); return; }
    if (EFC_KITLOAD_SCREENS.has(name) || UI.flow || UI.busy) return;
    clearTimeout(K.timer); efcKitDoff(); if (!K.on) return;
    if (!K.held) efcKitDrop(); else { clearTimeout(K.left); K.left = setTimeout(efcKitDrop, K.keep); } // finished as far as it goes: kept a minute, he may come back
  });
  const seen = () => { EFC_KITLOAD.input = performance.now(); };
  for (const n of ['pointermove', 'pointerdown', 'pointerup', 'keydown', 'wheel']) addEventListener(n, seen, { capture: true, passive: true });
  addEventListener('pointerdown', () => { EFC_KITLOAD.drag = true; }, true); for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => { EFC_KITLOAD.drag = false; }, true);
}
