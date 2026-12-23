/* LoYa: the camp by the fire (GREATEST.md W16; Vincent's yes 22 Dec 2026): a place you walk through between raids. "Home is worth it. The
   camp is gentle so that the fighting is terrible." It is the camp the hunters would find (98f): the log lodge on Elatos ridge (moved: 98m), at dusk,
   green cloth instead of the Occupier's banners. This file is the place and the way in and out; who is in it is 98j, the guitar and the
   fire 98k, the guns, green cloth and bread 98l.
   - index.html#camp (the island's "Walk the camp", island/loya/walk-camp.js) opens it; M goes back to the island map at once.
   - It is a raid on the map 'elatos' with nobody hostile, nothing to search, no way to be hurt and an empty kit, as the range (66) and the
     intro (97d): the stash never hears about it, and the campaign save is only read. Nothing here costs time on the island.
   - No menus, no score, no tasks, no marks. The screen is empty but for what people say and the two keys. */
const EFC_HOME = {
  on: false, opening: false, built: false, jobFor: false, t: 0, prev: null, ui: null, css: null, worn: null, went: '', at: '', wx: 'clear',
  map: 'elatos', title: 'Oros Camp', line: 'Whoever came back is by the fire.',
  start: { x: -5.4, z: 19.8, yaw: Math.PI / 2 }, // just inside the gate, the fire and the lodge ahead (yaw: sin, cos)
};
const EFC_HOME_ROUTE = /^#camp(?:=([^&]*))?(?:&at=([\w-]+))?(?:&wx=(fog|rain))?$/; // its name, the settlement it is at, the day's weather (98m3)
/* The evening: the sun low behind the gate, warm on the logs; the shade blue, the lamps lit. After the engine's own dusk (ATMO_SABLE, 02s-sable.js), with the sky photo that came with it */
function efcHomeAtmo(A) {
  const D = ATMO_SABLE;
  return Object.assign({}, A, {
    sun: [-0.8, 0.26, -0.42], sunColor: 0xff9a54, sunI: 1.5, vmSun: 0xff9a54, fog: [0.36, 0.33, 0.42], fogD: 0.0062, fogSun: 0.7,
    hemi: [0x7888b8, 0x4a3c34, 0.62], vmHemi: [0x7888b8, 0x4a3c34], sky: D.sky, lit: true, lamps: 1.2, winLit: 0.7, bounce: [0.4, 0.28, 0.2],
    motes: null, grade: { lo: [0.94, 0.97, 1.1], hi: [1.1, 0.99, 0.88], exp: 1.2, sat: 0.95, con: 1.04 }, rays: D.rays, bloom: D.bloom, wind: [340, 0.045],
  }, EFC_HOME_SITES[EFC_HOME.site].air); // a site on paler ground takes less light (98m2)
}
const EFC_HOME_SKY = { key: 'qwantani_dusk_2', rot: 0.72, gain: 1.2 }; // as Claudov's Sable had it, turned from its sun to this one
function efcHomeSky(at) { const S = EFC_HOME_SKY, a = (s) => Math.atan2(s[2], s[0]) / TAU; return { key: S.key, gain: S.gain, rot: S.rot - a(at.sun) + a(ATMO_SABLE.sun) }; }

/* ---------- The same map in the evening is another map (as the night, 96b, and the town defence, 98d) ---------- */
function efcHomeFor(id) { return EFC_HOME.on && mapById(id).id === EFC_HOME.map; }
const efcHomeReady0 = mapReady, efcHomeEnsure0 = mapEnsure, efcHomeBuild0 = mapBuild, efcHomeUnload0 = mapUnload;
mapReady = function (id) { return efcHomeReady0(id) && EFC_HOME.built === efcHomeFor(id); };
mapEnsure = function (id) {
  const m = mapById(id).id, want = efcHomeFor(m);
  if (MAPL.jobId === m && EFC_HOME.jobFor !== want) MAPL.jobId = null; // a new job, after the running one
  EFC_HOME.jobFor = want;
  return efcHomeEnsure0(id);
};
mapBuild = function (id) {
  const H = EFC_HOME, D = MAP_DEFS[H.map];
  H.built = efcHomeFor(id);
  if (H.built) {
    H.worn = { atmo: D.atmo, skyPhoto: D.skyPhoto, efc: D.efc, ring: D.ring }; D.ring = EFC_HOME_SITES[H.site].ring || D.ring;
    D.atmo = efcHomeAtmo(D.atmo); D.skyPhoto = efcHomeSky(D.atmo); D.efc = { inserts: [{ ...H.start, line: [-Math.sin(H.start.yaw), -Math.cos(H.start.yaw)] }], extracts: [], containers: [], guards: [] };
  }
  return efcHomeBuild0(id);
};
mapUnload = function () {
  efcHomeUnload0(); const H = EFC_HOME; H.built = false;
  if (H.worn) { Object.assign(MAP_DEFS[H.map], H.worn); H.worn = null; }
};
/* Green cloth on the lodge, as when it is defended (98f) */
const efcHomeBanner0 = efcElBanner;
efcElBanner = function (...a) {
  if (!EFC_HOME.built || EFC_DEF.built) return efcHomeBanner0(...a);
  EFC_DEF.built = true; try { efcHomeBanner0(...a); } finally { EFC_DEF.built = false; }
};
const efcHomeLoad0 = EFC.services['load:screen'];
efcProvide('load:screen', (m) => {
  const r = efcHomeLoad0(m);
  if (m && efcHomeFor(m.id)) for (const [id, t] of [['mlName', EFC_HOME.title], ['mlDesc', EFC_HOME.line], ['mlTip', ''], ['mlMode', '']]) { const el = $(id); if (el) el.textContent = t; }
  return r;
});

/* ---------- Nobody hostile, nothing to lose ---------- */
const efcHomeNumber0 = efcWardenNumber, efcHomeEsc0 = efcEscOn, efcHomeCut0 = efcCutHere;
efcWardenNumber = function (squads, id) { return !id && EFC_HOME.on ? 0 : efcHomeNumber0(squads, id); };
efcEscOn = function () { return !EFC_HOME.on && efcHomeEsc0(); };
efcCutHere = function () { return !EFC_HOME.on && efcHomeCut0(); };
for (const [name, own] of [['raid:kit', () => efcInvNew()], ['raid:commit', () => true], ['raid:insertPick', () => 0]]) {
  const base = EFC.services[name]; efcProvide(name, (...a) => (EFC_HOME.on ? own(...a) : base ? base(...a) : undefined));
}
(EFC.hooks.damage || (EFC.hooks.damage = [])).unshift(() => (EFC_HOME.on ? 0 : undefined));
efcOn('raid:placed', () => {
  if (!EFC_HOME.on) return;
  for (const e of entities) {
    if (e.isPlayer || e.isRemote) continue;
    e.efcOff = true; e.off = true; e.alive = false; e.respawnT = Infinity; e.target = null;
    if (e.model) { e.model.rag = null; e.model.root.visible = false; }
  }
  EFC_GUNSHIP.at = -1;
});
efcOn('raid:begin', () => { if (EFC_HOME.on) { EFC_GUNSHIP.at = -1; efcMusicEnd(true); } }); // no raid music: the guitar is all

/* ---------- Coming in and going out ---------- */
async function efcHomeOpen() {
  const H = EFC_HOME; if (H.on || H.opening || MATCH.state !== 'menu' || UI.busy) return false;
  efcHomeSite(efcHomeSiteFor(H.at)); H.opening = true; H.on = true; const F = { map: H.map, raid: true };
  H.prev = { map: Settings.map, mode: Settings.mode, op: EFC_LOYA_RAID.op, time: EFC_NIGHT.time, wx: EFC_WX.kind, wxMap: EFC_WX.map, minutes: EFC.cfg.raidMinutes };
  EFC_LOYA_RAID.op = null; EFC_NIGHT.time = 'day'; EFC_WX.kind = H.wx; EFC_WX.map = mapById(H.map).id;
  UI.busy = true; UI.flow = F; uiHide();
  try {
    if (!await menuLoading(F)) { efcHomeRestore(); H.on = false; return false; } // the loading screen shows the error and its Back button
    efcHomeFolkBuild(); // under the loading screen, so nobody pops in
    $('matchload').classList.add('hidden'); UI.busy = false; UI.flow = null;
    efcHomeStart(); return true;
  } catch (e) {
    console.error('[efc] the camp could not open', e); efcHomeRestore(); efcHomeClear(); UI.busy = false; UI.flow = null; if (MATCH.state === 'menu') toMenu('main'); return false;
  } finally { H.opening = false; }
}
function efcHomeStart() {
  Settings.map = EFC_HOME.map; Settings.mode = 'raid'; window.MATCH_COUNTDOWN = 0; EFC.cfg.raidMinutes = 24 * 60;
  if (window.EFC_TEST) LOCK.fallback = true;
  startMatch(); efcHomeRestore();
  document.body.classList.add('efc-home'); efcHomeUi(); efcHomeSoundStart();
}
function efcHomeRestore() {
  const p = EFC_HOME.prev; if (!p) return; EFC_HOME.prev = null;
  Settings.map = p.map; Settings.mode = p.mode; EFC_LOYA_RAID.op = p.op; EFC_NIGHT.time = p.time; EFC_WX.kind = p.wx; EFC_WX.map = p.wxMap; EFC.cfg.raidMinutes = p.minutes;
  try { saveSettings(); } catch (e) { /* storage unavailable */ }
}
function efcHomeClear() {
  const H = EFC_HOME; H.on = false; efcHomeSoundStop(); efcHomeFolkClear();
  document.body.classList.remove('efc-home'); if (H.ui) H.ui.root.remove(); if (H.css) H.css.remove(); H.ui = H.css = null;
}
/* Left by M, by the pause menu or any other way: back to the island map, where the band's day goes on */
efcOn('match:left', () => {
  if (!EFC_HOME.on) return;
  efcHomeClear(); history.replaceState(null, '', location.pathname + location.search);
  if (EFC.loya.test) EFC_HOME.went = 'island'; else efcLoyaToIsland('');
});
function efcHomeKey(c) { // from 00c
  if (c === 'KeyM') efcCall('raid:leave');
  else if (c === 'KeyF') efcHomeTalk();
}

/* ---------- Every step ---------- */
/* Empty hands: the gun stays down and nothing can be fired */
function efcHomeHands() {
  VM.lower = VM.lowerTarget = 1; VM.lowV = 0; PL.nadeState = null; PL.knifeOut = false; PL.adsWant = false;
  const A = PL.ent.arms; if (A) A.fireCd = Math.max(A.fireCd || 0, 0.5);
  if (PL.ent.model && PL.ent.model.gun) PL.ent.model.gun.visible = false;
}
efcOn('tick', (dt) => {
  if (!EFC_HOME.on || MATCH.state !== 'playing') return;
  EFC_HOME.t += dt;
  try { efcHomeHands(); efcHomeFolkStep(dt); efcHomeFireStep(dt); efcYardStep(); efcDoStep(); efcHomeSoundStep(dt); } catch (e) { if (!EFC_HOME.err) console.error('[efc] camp', e); EFC_HOME.err = e; }
});

/* ---------- The screen: a name under the crosshair, the way out in the corner ---------- */
function efcHomeUi() {
  const H = EFC_HOME; H.css = document.createElement('style');
  H.css.textContent = `body.efc-home #hud, body.efc-home #msg, body.efc-home #hud * { visibility: hidden !important; }
    body.efc-home #hud #efcTalk, body.efc-home #hud #efcTalk * { visibility: visible !important; }
    .efc-home-p, .efc-home-m { position: fixed; z-index: 40; pointer-events: none; display: flex; align-items: center; gap: .55em; font: 500 clamp(14px, 1.9vh, 26px)/1.2 "Barlow Condensed", sans-serif; letter-spacing: .05em; text-transform: uppercase; color: #e8e5dc; text-shadow: 0 1px 3px rgba(0,0,0,.9); }
    .efc-home-p { left: 50%; top: calc(50% + 4.5vh); transform: translateX(-50%); white-space: nowrap; visibility: hidden; }
    .efc-home-p.show { visibility: visible; }
    .efc-home-m { right: clamp(18px, 3vw, 64px); bottom: clamp(18px, 3.4vh, 48px); color: #b9b6ac; }
    .efc-home-p b, .efc-home-m b { display: inline-grid; place-items: center; min-width: 1.6em; height: 1.6em; border: 1px solid currentColor; border-radius: 3px; font-weight: 600; font-size: .86em; }
    .efc-home-rack #menuBg { display: none !important; } /* the camp shows behind the stash, but nobody's words */
    body.efc-home.efc-home-rack #hud #efcTalk, body.efc-home.efc-home-rack #hud #efcTalk * { visibility: hidden !important; }
    body:not(.efc-home) .efc-home-m, .efc-home-rack .efc-home-m, .efc-home-rack .efc-home-p, .efc-home-rack #efcHoGo { display: none; }`;
  document.head.append(H.css);
  const root = document.createElement('div'), p = document.createElement('div'), m = document.createElement('div');
  p.className = 'efc-home-p'; p.setAttribute('role', 'status'); m.className = 'efc-home-m'; m.innerHTML = '<b>M</b><span>Island map</span>';
  root.append(p, m); document.body.append(root); H.ui = { root, p, who: null };
}

if (EFC_HOME_ROUTE.test(location.hash) && !EFC_SLICE) {
  try { const n = decodeURIComponent(EFC_HOME_ROUTE.exec(location.hash)[1] || ''); if (n) EFC_HOME.title = n.slice(0, 60); } catch (e) { /* keeps Oros Camp */ }
  EFC_HOME.at = EFC_HOME_ROUTE.exec(location.hash)[2] || ''; EFC_HOME.wx = efcWxKind(EFC_HOME_ROUTE.exec(location.hash)[3]);
  const t = setInterval(() => { if (typeof GPUX === 'undefined' || !GPUX.booted || MATCH.state !== 'menu' || UI.busy) return; clearInterval(t); efcHomeOpen(); }, 100);
}
