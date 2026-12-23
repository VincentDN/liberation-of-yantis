/* Liberation of Yantis bridge (docs/loya/BRIDGE.md): the island page and this game page share only localStorage and links.
   EFC.loya.op is the operation the island launched (from 'loya-op', read once at load), EFC.loya.finish writes 'loya-result' and
   goes back to the island. Lanes listen to 'loya:op' (emitted after the menus are built) instead of reading the keys themselves. */
/* Public slice mode, the one switch: null in the normal game, else the slice's title and save key (90d-efc-loya-slice.js). shell.html turns it
   on before the first paint (?slice=1, or a build made with build.py --slice) as the class efc-slice on the page. */
const EFC_SLICE = typeof document !== 'undefined' && document.documentElement && document.documentElement.classList.contains('efc-slice')
  ? { title: document.querySelector('meta[name="efc-slice"]').content, save: 'loya-slice-v1' } : null;
/* The slice's own save has the campaign's shape with one rebel in it, so every reader of the band (levels, perks, carry squares) works on it */
const EFC_LOYA_KEYS = { campaign: EFC_SLICE ? EFC_SLICE.save : 'loya-campaign-v1', op: 'loya-op', result: 'loya-result', look: 'loya-rebel-look' };

function efcLoyaRead(key) {
  try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : null; } catch (e) { return null; }
}
function efcLoyaWrite(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
}

/* The operation under way, kept for this tab until it is over (22 Dec 2026): 'loya-op' is consumed when the page opens, so a page that reloads
   (F5, the graphics card dropping the page, "try again in economy mode") used to lose the operation and open the main menu.
   { op, began }: began once the raid itself runs. Quick raids are kept too, for the engine's own restart (90e-efc-loya-return.js). */
const EFC_LOYA_LIVE_KEY = 'loya-op-live';
function efcLoyaLive() { try { return JSON.parse(sessionStorage.getItem(EFC_LOYA_LIVE_KEY) || 'null'); } catch (e) { return null; } }
function efcLoyaKeepLive(op, began) {
  try { if (op) sessionStorage.setItem(EFC_LOYA_LIVE_KEY, JSON.stringify({ op, began: !!began })); else sessionStorage.removeItem(EFC_LOYA_LIVE_KEY); } catch (e) { /* storage blocked: a reload loses the operation */ }
}
/* The kept operation, when it can still be opened: its raid had not begun, and the campaign still waits for its result */
function efcLoyaLiveOp() {
  const V = efcLoyaLive(), op = V && V.op; if (!op || op.quick || V.began) return null;
  const c = op.loadout ? null : efcLoyaRead(EFC_LOYA_KEYS.campaign), d = c && c.deployment;
  return !c || (d && d.id === op.id && !d.result) ? op : null;
}

/* The launched operation, only when the page was opened with #loya-op; the key is consumed, a reload finds the operation in the tab's own copy. */
function efcLoyaTakeOp() {
  if (EFC_SLICE || typeof location === 'undefined' || location.hash !== '#loya-op') return null;
  let op = efcLoyaRead(EFC_LOYA_KEYS.op);
  try { localStorage.removeItem(EFC_LOYA_KEYS.op); } catch (e) { /* storage blocked: the op still runs once */ }
  if (!op || typeof op !== 'object') op = efcLoyaLiveOp();
  if (op && typeof op === 'object' && op.op === 'loadout') { // the island's Loadout entry: the operator screen for that rebel, no raid
    op.id = op.id || 'loadout-' + Date.now().toString(36); op.loadout = true;
  }
  const ok = op && typeof op === 'object' && op.id ? op : null;
  efcLoyaKeepLive(ok); return ok;
}

/* The campaign save keeps its rebels as Partisan's band (c.band.fighters: { id: { career, perks, wounded, cosmetics } }); older notes
   spoke of c.roster, still read when present. Level and perk ranks as island/loya/perks.js counts them (keep EFC_LOYA_LEVEL_XP in step). */
const EFC_LOYA_LEVEL_XP = [0, 0, 100, 250, 450, 700, 1000, 1350, 1750, 2200, 2700];
function efcLoyaFighter(id, f) {
  if (!f || typeof f !== 'object') return null;
  let level = 1; const xp = (Number(f.career) || 0) + efcLoyaWaitingXp(id); // raids the island has not booked yet count at once
  while (level < 10 && xp >= EFC_LOYA_LEVEL_XP[level + 1]) level++;
  const perks = EFC_PERKS.perkMap(f); // the island's own count (island/loya/perks.js, by build.py), free slow-mo rank included
  const name = id === 'player' ? 'Lead rebel' : String(id).charAt(0).toUpperCase() + String(id).slice(1);
  return { id, name, level, perks, cosmetics: f.cosmetics || {}, wounded: !!f.wounded };
}
function efcLoyaRoster() {
  const c = efcLoyaRead(EFC_LOYA_KEYS.campaign);
  if (c && Array.isArray(c.roster)) return c.roster.filter(Boolean);
  const F = c && c.band && c.band.fighters;
  return F && typeof F === 'object' ? Object.entries(F).map(([id, f]) => efcLoyaFighter(id, f)).filter(Boolean) : [];
}
function efcLoyaRebel(id) {
  return efcLoyaRoster().find(r => r && r.id === id) || null;
}

/* The song carries into the island and back (docs/loya/BRIDGE.md; island/loya/music.js plays it on from where it was): the menu's, or after a
   raid the summary's (EFCM.after, 46). mood and left: how many more sad or happy songs are due. 'loya-volume' is the level the island plays at. */
function efcLoyaVolume() { return clamp(Settings.music * Settings.volume, 0, 1); }
function efcLoyaCarryMusic() {
  try {
    localStorage.setItem('loya-volume', String(efcLoyaVolume()));
    const L = typeof MUS !== 'undefined' ? MUS.el : null, a = L && !L.dead && L.playing ? L.els[L.cur] : null, now = Date.now();
    const out = { t: now, vol: efcLoyaVolume(), mood: EFCSG.mood, left: EFCSG.left }, S = EFCM.after;
    if (a && !a.paused) Object.assign(out, { id: efcMenuTrack(), url: MUS.url, at: a.currentTime });
    else if (S && now - S.t < 60000) Object.assign(out, { id: S.id, url: efcSongUrl(S.id), at: S.at + (now - S.t) / 1000 });
    EFCM.after = null;
    sessionStorage.setItem('loya-music', JSON.stringify(out));
  } catch (e) { /* no storage: the island starts on a song of its own */ }
}
/* From the island into an operation: its song goes on over the operator screen and the loading. The main menu opens on the anthem instead */
function efcLoyaTakeMusic() {
  try {
    localStorage.setItem('loya-volume', String(efcLoyaVolume()));
    const S = JSON.parse(sessionStorage.getItem('loya-music') || 'null'); sessionStorage.removeItem('loya-music');
    if (!S || !S.id || !EFC.loya.op || !(Date.now() - S.t < 60000)) return;
    if (S.mood && EFC_TUNES.MOODS[S.mood]) Object.assign(EFCSG, { mood: S.mood, left: S.left | 0 });
    if (efcBradioTakeBack(S.id, S.at + (Date.now() - S.t) / 1000)) initAudio(); // a browser that wants a click first starts it then
  } catch (e) { /* no storage: the menu's own song */ }
}
/* To another page of the game, without the browser keeping this one: Chrome holds a page left the usual way for "Back", its map, sounds and
   graphics memory with it, over 1 GB per raid (W52). A page that is replaced is not kept; the copy of its history entry put in first makes Back
   come here as before. The island does the same on its way here (island/loya/leave.js). */
function efcGoTo(url) {
  try { history.pushState(history.state, '', location.href); } catch (e) { /* the address then takes the place of this one */ }
  location.replace(url);
}
const EFC_LOYA_AWAY = { on: false }; // on the way to the island: no menu shows meanwhile (90e)
function efcLoyaToIsland(hash) {
  if (EFC_SLICE || typeof location === 'undefined' || EFC.loya.test) return; // the slice has no island
  efcLoyaCarryMusic(); efcLoyaKeepLive(null); EFC_LOYA_AWAY.on = true;
  efcGoTo('island.html' + (hash ? '#' + hash : ''));
}

/* A quick raid's result for the island (Vincent 11 Dec: what you extract goes to the campaign's faction stash and counts towards the
   campaign). The items themselves are already banked in Claudov's stash, which is the Resistance stash (raid:commit, 22-efc-stash.js);
   'loya-result' carries the rest with quick: true and no navigation. Quick raids played before the island is opened again add up in
   one result (raids, kills, xp, value, items). When a campaign operation's result still waits there, they travel with it as its
   'quickRaids' (S74), and an operation that ends while quick raids wait takes them along the same way: neither replaces the other. */
/* The quick raids waiting for the island, on their own or inside an operation's result; null when there are none */
function efcLoyaWaitingQuick(res) {
  const q = res && typeof res === 'object' ? (res.quick ? res : res.quickRaids) : null;
  return q && typeof q === 'object' && q.quick ? q : null;
}
/* XP a rebel has earned that the island has not booked yet: waiting quick raids, and a waiting operation they led */
function efcLoyaWaitingXp(id) {
  const res = efcLoyaRead(EFC_LOYA_KEYS.result), q = efcLoyaWaitingQuick(res), n = (v) => Math.max(0, Math.round(Number(v) || 0));
  let xp = q ? (q.xpBy && typeof q.xpBy === 'object' ? n(q.xpBy[id]) : q.rebel === id ? n(q.xp) : 0) : 0;
  if (res && !res.quick) {
    const c = efcLoyaRead(EFC_LOYA_KEYS.campaign), d = c && c.deployment;
    if (d && d.id === res.opId && Array.isArray(d.fighters) && d.fighters[0] === id) xp += n(res.xp);
  }
  return xp;
}
function efcLoyaQuickResult(op, result) {
  const r = Object.assign({ outcome: 'killed', kills: 0, xp: 0, carriedValue: 0, items: [] }, result || {});
  const thisXp = Math.max(0, Math.round(r.xp || 0));
  const q = { opId: (op && op.id) || r.opId || 'quick-' + Date.now().toString(36), quick: true, raids: 1, extracted: r.outcome === 'extracted' ? 1 : 0,
    map: (op && op.map) || null, rebel: (op && op.rebel && op.rebel.id) || null, outcome: r.outcome, kills: r.kills | 0,
    xp: thisXp, xpBy: {}, carriedValue: Math.max(0, Math.round(r.carriedValue || 0)), items: Array.isArray(r.items) ? r.items.slice() : [] };
  if (q.rebel && thisXp > 0) q.xpBy[q.rebel] = thisXp;
  if (EFC_SLICE) { efcSliceBook(q.rebel, thisXp); return q; } // no island to book it: straight into the slice's save
  const waiting = efcLoyaRead(EFC_LOYA_KEYS.result), prev = efcLoyaWaitingQuick(waiting);
  if (prev) {
    q.raids += prev.raids | 0; q.extracted += prev.extracted | 0; q.kills += prev.kills | 0;
    q.carriedValue += prev.carriedValue | 0; q.items = (Array.isArray(prev.items) ? prev.items : []).concat(q.items).slice(-200);
    const merged = {};
    if (prev.xpBy && typeof prev.xpBy === 'object') {
      for (const [id, v] of Object.entries(prev.xpBy)) {
        const n = Math.max(0, Math.round(Number(v) || 0));
        if (id && n > 0) merged[id] = n;
      }
    } else if (prev.rebel && (prev.xp | 0) > 0) {
      merged[prev.rebel] = prev.xp | 0;
    }
    if (q.rebel && thisXp > 0) merged[q.rebel] = (merged[q.rebel] || 0) + thisXp;
    q.xpBy = merged;
    q.xp = q.rebel ? (merged[q.rebel] || 0) : (prev.xp | 0) + thisXp;
  }
  // a campaign operation's result is waiting for the island: it stays as it is and carries the quick raids
  efcLoyaWrite(EFC_LOYA_KEYS.result, waiting && typeof waiting === 'object' && !waiting.quick ? Object.assign(waiting, { quickRaids: q }) : q);
  return q;
}

/* Ends the operation: result { outcome: 'extracted'|'killed'|'timeout', kills, xp, carriedValue, items }. */
function efcLoyaFinish(result) {
  const op = EFC.loya.op;
  if ((op && op.quick) || (result && /^quick-/.test(String(result.opId || '')))) {
    efcLoyaKeepLive(null);
    const q = efcLoyaQuickResult(op, result); EFC.loya.op = null; efcEmit('loya:result', q); return q;
  }
  const r = Object.assign({ opId: op ? op.id : null, outcome: 'killed', kills: 0, xp: 0, carriedValue: 0, items: [] }, result || {});
  const quickRaids = efcLoyaWaitingQuick(efcLoyaRead(EFC_LOYA_KEYS.result));
  if (quickRaids) r.quickRaids = quickRaids;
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
if (typeof addEventListener === 'function') addEventListener('pagehide', () => { try { localStorage.setItem('loya-volume', String(efcLoyaVolume())); } catch (e) { /* storage unavailable */ } });
efcOn('ui:ready', () => { efcLoyaTakeMusic(); if (EFC.loya.op) efcEmit('loya:op', efcLoyaOpMap(EFC.loya.op)); });
/* Convoy ambushes and base attacks are fought on their own maps (94c-efc-loya-missions.js): set op.map before any listener draws the
   operation, so the operator screen names the map the raid really happens on (Lykos pass, the forest road, Kastri), not the region's */
function efcLoyaOpMap(op) {
  const m = op && typeof efcLoyaMissionMap === 'function' ? efcLoyaMissionMap(op) : null;
  if (m) op.map = m;
  return op;
}

/* Title menu: Campaign opens the island page (a fresh campaign starts there when none is saved) */
efcOn('ui:init', () => {
  const b = typeof document !== 'undefined' && document.getElementById('efcMmCampaign');
  if (b) b.addEventListener('click', () => efcLoyaToIsland(''));
  // New campaign: only there is one to replace; the island asks before it does (island/loya/save-rescue.js)
  const n = b && document.getElementById('efcMmNew'); if (!n || EFC_SLICE) return;
  const show = () => n.classList.toggle('hidden', !efcLoyaRead(EFC_LOYA_KEYS.campaign));
  n.addEventListener('click', () => efcLoyaToIsland('start-over')); show(); efcOn('ui:screen', (name) => { if (name === 'main') show(); });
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
   Operator entry open it with a quick operation: no island trip, the summary returns to the menu as Claudov's does, and the result
   goes to the island as a quick result (efcLoyaQuickResult). Vincent 11 Dec: Quick raid is a 20-minute solo raid with the free
   loadout (op.free). Vincent 22 Dec: it always counts for your campaign character, so the rebel is the Lead rebel, wounded or not (a quick
   raid is off the map and changes no wound). Before any campaign it is the Lead rebel of the one to come: the XP waits for it. */
function efcLoyaQuickRebel() {
  const list = efcLoyaRoster().filter(Boolean);
  if (!list.length && !EFC_SLICE && !efcLoyaRead(EFC_LOYA_KEYS.campaign)) return efcLoyaFighter('player', {});
  return list.find((x) => x.id === 'player') || list.find((x) => !x.wounded) || list[0] || null;
}
function efcLoyaQuickOp(mapId, opt) {
  const r = efcLoyaQuickRebel();
  const map = mapId || (EFC_SLICE ? efcUiRaidMap().id : '') || (typeof EFC_UI !== 'undefined' && EFC_UI.map) || 'claudov';
  return { id: 'quick-' + Date.now().toString(36), op: 'raid', map, quick: true, free: !!(opt && opt.free), night: false, seed: (Math.random() * 1e9) >>> 0,
    rebel: r ? { id: r.id, name: r.name, level: r.level || 1, perks: r.perks || {}, cosmetics: r.cosmetics || {} } : { id: 'quick', name: 'Rebel', level: 1, perks: {}, cosmetics: {} } };
}
function efcLoyaOpenQuick(mapId, opt) {
  const op = efcLoyaQuickOp(mapId, opt);
  EFC.loya.op = op;
  efcEmit('loya:op', op);
  return op;
}
efcOn('ui:init', () => {
  const go = typeof document !== 'undefined' && document.getElementById('efcRaidGo');
  if (go) go.addEventListener('click', (e) => { e.stopImmediatePropagation(); e.preventDefault(); efcLoyaOpenQuick(null, { free: true }); }, true);
  const op = document.getElementById('efcMmOperator');
  if (op) op.addEventListener('click', () => efcLoyaOpenQuick());
});

/* "Raid again" after a Quick raid is another Quick raid: same map and kit, a new operation, so it earns XP like the first (22 Dec; it used to
   start a bare Claudov raid that counted for nothing). Asked by the summary (efcSumLeave, 50-efc-ui-summary.js); false: not a Quick raid. */
let efcLoyaLastQuick = null;
efcOn('loya:raidStart', (e) => { efcLoyaLastQuick = e && e.op && e.op.quick ? { map: e.map, free: !!e.op.free } : null; });
efcProvide('sum:again', () => {
  const q = efcLoyaLastQuick;
  if (!q || !efcHas('loya:start')) return false;
  const op = EFC.loya.op = efcLoyaQuickOp(q.map, { free: q.free });
  efcCall('loya:start', { op, rebel: op.rebel });
  return true;
});

/* The raid kit follows the operation: the free loadout for a Quick raid (op.free), the player's own loadout otherwise (what the operator
   screen shows). Claudov keeps the choice in the stash (stash:setFreeKit, read by raid:kit at raid start), so it is set for this raid
   and put back once the raid is over, as the range and the art lab do. */
const EFC_LOYA_KIT = { prev: null };
function efcLoyaKitRestore() {
  if (EFC_LOYA_KIT.prev === null) return;
  efcCall('stash:setFreeKit', EFC_LOYA_KIT.prev); EFC_LOYA_KIT.prev = null;
}
efcOn('loya:raidStart', (e) => {
  if (!efcHas('stash:setFreeKit') || !e || !e.op) return;
  if (EFC_LOYA_KIT.prev === null) { const st = efcCall('stash:get'); EFC_LOYA_KIT.prev = !!(st && st.freeKit); }
  efcCall('stash:setFreeKit', !!e.op.free);
});
efcOn('raid:over', efcLoyaKitRestore);
efcOn('ui:screen', (name) => { if (name === 'main') efcLoyaKitRestore(); });
