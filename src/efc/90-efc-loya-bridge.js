/* Liberation of Yantis bridge (docs/loya/BRIDGE.md): the island page and this game page share only localStorage and links.
   EFC.loya.op is the operation the island launched (from 'loya-op', read once at load), EFC.loya.finish writes 'loya-result' and
   goes back to the island. Lanes listen to 'loya:op' (emitted after the menus are built) instead of reading the keys themselves. */
const EFC_LOYA_KEYS = { campaign: 'loya-campaign-v1', op: 'loya-op', result: 'loya-result', look: 'loya-rebel-look' };

function efcLoyaRead(key) {
  try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : null; } catch (e) { return null; }
}
function efcLoyaWrite(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
}

/* The launched operation, only when the page was opened with #loya-op; the key is consumed so a reload does not relaunch it. */
function efcLoyaTakeOp() {
  if (typeof location === 'undefined' || location.hash !== '#loya-op') return null;
  const op = efcLoyaRead(EFC_LOYA_KEYS.op);
  try { localStorage.removeItem(EFC_LOYA_KEYS.op); } catch (e) { /* storage blocked: the op still runs once */ }
  if (op && typeof op === 'object' && op.op === 'loadout') { // the island's Loadout entry: the operator screen for that rebel, no raid
    op.id = op.id || 'loadout-' + Date.now().toString(36); op.loadout = true; return op;
  }
  return op && typeof op === 'object' && op.id ? op : null;
}

function efcLoyaRebel(id) {
  const c = efcLoyaRead(EFC_LOYA_KEYS.campaign);
  const list = c && Array.isArray(c.roster) ? c.roster : [];
  return list.find(r => r && r.id === id) || null;
}

/* The menu song carries into the island (campaign lane, island/loya/music-carry.js plays it on from where it was, then fades it out) */
function efcLoyaCarryMusic() {
  try {
    const L = typeof MUS !== 'undefined' ? MUS.el : null, a = L && !L.dead && L.playing ? L.els[L.cur] : null;
    if (!a || a.paused || typeof efcMenuTrack !== 'function') return;
    const id = efcMenuTrack();
    sessionStorage.setItem('loya-music', JSON.stringify({ id, url: efcMusicUrl(id), at: a.currentTime, t: Date.now(), vol: Settings.music }));
  } catch (e) { /* no music or no storage: the island starts quiet */ }
}
function efcLoyaToIsland(hash) {
  if (typeof location === 'undefined' || EFC.loya.test) return;
  efcLoyaCarryMusic();
  location.href = 'island.html' + (hash ? '#' + hash : '');
}

/* Ends the operation: result { outcome: 'extracted'|'killed'|'timeout', kills, xp, carriedValue, items }. */
function efcLoyaFinish(result) {
  const op = EFC.loya.op;
  if ((op && op.quick) || (result && /^quick-/.test(String(result.opId || '')))) { EFC.loya.op = null; efcEmit('loya:result', result || {}); return result || {}; }
  const r = Object.assign({ opId: op ? op.id : null, outcome: 'killed', kills: 0, xp: 0, carriedValue: 0, items: [] }, result || {});
  efcLoyaWrite(EFC_LOYA_KEYS.result, r);
  EFC.loya.op = null;
  efcEmit('loya:result', r);
  efcLoyaToIsland('result');
  return r;
}

EFC.loya = { keys: EFC_LOYA_KEYS, op: null, test: false, rebel: efcLoyaRebel, finish: efcLoyaFinish, toIsland: efcLoyaToIsland,
  read: efcLoyaRead, write: efcLoyaWrite };
EFC.loya.op = efcLoyaTakeOp();
/* Once the load has finished and opened the main menu (ui:ready, 09-game.js): every screen is mounted and nothing replaces ours after */
efcOn('ui:ready', () => { if (EFC.loya.op) efcEmit('loya:op', EFC.loya.op); });

/* Title menu: Campaign opens the island page (a fresh campaign starts there when none is saved) */
efcOn('ui:init', () => {
  const b = typeof document !== 'undefined' && document.getElementById('efcMmCampaign');
  if (b) b.addEventListener('click', () => efcLoyaToIsland(''));
});

/* A LoYa operation goes straight in: the operator screen (92) already is the pre-mission screen, so Claudov's deploy screen is
   passed through as soon as the engine shows it after loading (Ready up -> loading -> raid). Quick raid from the title keeps it. */
let efcLoyaAutoDeploy = false;
efcOn('loya:raidStart', () => { efcLoyaAutoDeploy = true; });
efcOn('ui:screen', (name) => {
  if (name !== 'deploy' || !efcLoyaAutoDeploy) return;
  efcLoyaAutoDeploy = false;
  setTimeout(() => { const go = typeof document !== 'undefined' && document.getElementById('depGo'); if (go) go.click(); }, 0);
});

/* Vincent 8 Dec: the operator screen (92) is reachable outside the campaign too. Quick raid's Go (map picker) and the title menu's
   Operator entry open it with a quick operation: no island, the result is not written, the summary returns to the menu as Claudov's does. */
function efcLoyaQuickOp(mapId) {
  const c = efcLoyaRead(EFC_LOYA_KEYS.campaign), r = c && Array.isArray(c.roster) && c.roster.find((x) => x && !x.wounded) || null;
  const map = mapId || (typeof EFC_UI !== 'undefined' && EFC_UI.map) || 'claudov';
  return { id: 'quick-' + Date.now().toString(36), op: 'raid', map, quick: true, night: false, seed: (Math.random() * 1e9) >>> 0,
    rebel: r ? { id: r.id, name: r.name, level: r.level || 1, perks: r.perks || {}, cosmetics: r.cosmetics || {} } : { id: 'quick', name: 'Rebel', level: 1, perks: {}, cosmetics: {} } };
}
function efcLoyaOpenQuick(mapId) {
  const op = efcLoyaQuickOp(mapId);
  EFC.loya.op = op;
  efcEmit('loya:op', op);
  return op;
}
efcOn('ui:init', () => {
  const go = typeof document !== 'undefined' && document.getElementById('efcRaidGo');
  if (go) go.addEventListener('click', (e) => { e.stopImmediatePropagation(); e.preventDefault(); efcLoyaOpenQuick(); }, true);
  const op = document.getElementById('efcMmOperator');
  if (op) op.addEventListener('click', () => efcLoyaOpenQuick());
});
