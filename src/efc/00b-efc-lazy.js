/* Menu download diet (wave 4, 16 Dec 2026): the nine GLB guns, both rebel heads and the Partisan rifle meshes (11 MB together) are
   not fetched to reach the main menu. The page carries only the Partisan names, mounts and weights (build.py, tex/partisan.*.js); the
   meshes come in tex/partisan-geo.*.js, listed in <meta name="efc-lazy">. Every GLTFLoader.load of a guns/ or characters/ file made
   before then is held here and run on release. Release: the player's first click or key on the menu, any screen past the main menu,
   a map load or a match start. Heavy screens (stash, operator, workbench, deploy) wait for the pack behind a small Loading line, and
   every map load (menuLoading: raids, the range) waits under the engine's loading screen, so rebel, head and gun never pop in.
   Once everything has landed, models built at boot from the empty meshes (the bots' AKMS, class prebuilds, thumbnails, soldiers'
   cached guns) are dropped and rebuilt. Browser tests (EFC_TEST) release at once and boot waits for the pack, as before;
   EFC_LAZY_TEST keeps the real behaviour for tools/dev/loya/load-weight.mjs and test-lazy-load.mjs. */
const EFC_LAZY = { started: false, ready: false, held: [], pending: 0, partisan: 'none', promise: null, done: null, reason: '', t0: 0, ms: 0, waitEl: null, goTo: null };
const EFC_LAZY_GATE = new Set(['hideout', 'loyaop', 'arsenal', 'classes', 'deploy', 'skins']);
const EFC_LAZY_FILES = /(^|\/)(guns|characters)\/[^/]+\.glb(\?|$)/;
EFC_LAZY.promise = new Promise((r) => { EFC_LAZY.done = r; });

function efcLazyUrls() {
  try { const m = document.querySelector('meta[name="efc-lazy"]'); return (m && m.content && JSON.parse(m.content)) || {}; } catch (e) { return {}; }
}
/* Called by tex/partisan-geo.*.js: fills each model's meshes list in place (copies share it) and gives the parts their vertices */
function efcPartisanGeo(pack) {
  if (typeof EFC_PARTISAN_MODELS !== 'undefined') for (const [k, own] of Object.entries(pack.models || {})) {
    const list = typeof own === 'string' ? structuredClone(pack.models[own]) : own; // the name of the gun it shares its meshes with (build.py)
    const m = EFC_PARTISAN_MODELS[k]; if (m && Array.isArray(m.meshes)) { m.meshes.length = 0; m.meshes.push(...list); }
  }
  if (typeof EFC_PARTISAN_PARTS !== 'undefined') for (const [k, v] of Object.entries(pack.parts || {})) {
    const p = EFC_PARTISAN_PARTS[k]; if (p) { p.positions = v.positions; p.indices = v.indices; }
  }
  EFC_LAZY.partisan = 'ready';
}
/* Until then a part is one tiny triangle at its mount (a finite stand-in: optics read its bounding box) */
if (typeof EFC_PARTISAN_PARTS !== 'undefined') {
  for (const p of Object.values(EFC_PARTISAN_PARTS)) if (p.positions == null) { p.positions = 'AAAAAAAAAQAAAAAAAAABAAAA'; p.indices = 'AAABAAIA'; }
  if (Object.values(EFC_PARTISAN_MODELS).some((m) => m.meshes && m.meshes.length)) EFC_LAZY.partisan = 'ready'; // an old page with the meshes inline
} else EFC_LAZY.partisan = 'ready';

/* The bodies' files come packed (W96, tools/glb_pack.py): a triangle corner is written as how far it lies behind the newest vertex so far
   (0 = the next new one), low bytes first, then high bytes. Puts the plain list back in place; any other file is left as it is */
function efcGlbUnpack(data) {
  if (!(data instanceof ArrayBuffer) || data.byteLength < 28) return data;
  const V = new DataView(data); if (V.getUint32(0, true) !== 0x46546C67) return data;
  const n = V.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 20, n)));
  if (!j.asset || !j.asset.extras || j.asset.extras.efcIdx !== 1) return data;
  data = data.slice(0); // a cached file may be read twice
  for (const m of j.meshes) for (const p of m.primitives) {
    const a = j.accessors[p.indices], at = 28 + n + (j.bufferViews[a.bufferView].byteOffset || 0) + (a.byteOffset || 0), c = a.count;
    const src = new Uint8Array(data, at, c * 2).slice(), out = new Uint16Array(data, at, c);
    for (let i = 0, top = 0; i < c; i++) { const v = top - (src[i] | src[c + i] << 8); out[i] = v; if (v === top) top++; }
  }
  return data;
}
if (typeof THREE !== 'undefined' && typeof THREE.GLTFLoader === 'function') {
  const parse = THREE.GLTFLoader.prototype.parse;
  THREE.GLTFLoader.prototype.parse = function (data, ...rest) { return parse.call(this, efcGlbUnpack(data), ...rest); };
}

/* Hold the GLB loads of guns/ and characters/ until release */
if (typeof THREE !== 'undefined' && typeof THREE.GLTFLoader === 'function') {
  const load = THREE.GLTFLoader.prototype.load;
  THREE.GLTFLoader.prototype.efcLazyLoad = load;
  THREE.GLTFLoader.prototype.load = function (url, onLoad, onProgress, onError) {
    if (!EFC_LAZY_FILES.test(String(url))) return load.call(this, url, onLoad, onProgress, onError);
    if (!EFC_LAZY.started) { EFC_LAZY.held.push([this, url, onLoad, onProgress, onError]); return; }
    efcLazyRun(this, url, onLoad, onProgress, onError);
  };
}
function efcLazyRun(loader, url, onLoad, onProgress, onError) {
  EFC_LAZY.pending++;
  const settle = () => { EFC_LAZY.pending--; efcLazyCheck(); };
  loader.efcLazyLoad(url, (g) => { try { if (onLoad) onLoad(g); } finally { settle(); } }, onProgress,
    (e) => { try { if (onError) onError(e); } finally { settle(); } });
}
function efcLazyStart(reason) {
  if (EFC_LAZY.started) return EFC_LAZY.promise;
  EFC_LAZY.started = true; EFC_LAZY.reason = reason || ''; EFC_LAZY.t0 = performance.now();
  const url = efcLazyUrls().partisan;
  if (EFC_LAZY.partisan !== 'ready' && url) {
    EFC_LAZY.partisan = 'loading'; EFC_LAZY.pending++;
    const s = document.createElement('script'); s.src = url; s.async = true;
    s.onload = () => { if (EFC_LAZY.partisan !== 'ready') EFC_LAZY.partisan = 'failed'; EFC_LAZY.pending--; efcLazyCheck(); };
    s.onerror = () => { EFC_LAZY.partisan = 'failed'; console.warn('[efc] lazy: rifle meshes did not load'); EFC_LAZY.pending--; efcLazyCheck(); };
    document.head.appendChild(s);
  }
  const held = EFC_LAZY.held.splice(0);
  for (const h of held) efcLazyRun(...h);
  setTimeout(() => { if (!EFC_LAZY.ready) { console.warn('[efc] lazy: still loading after 30 s, going on'); efcLazyFinish(); } }, 30000);
  efcLazyCheck();
  return EFC_LAZY.promise;
}
function efcLazyCheck() { if (EFC_LAZY.started && !EFC_LAZY.ready && EFC_LAZY.pending <= 0) setTimeout(efcLazyFinish, 0); }
function efcLazyFinish() {
  if (EFC_LAZY.ready) return;
  EFC_LAZY.ready = true; EFC_LAZY.ms = Math.round(performance.now() - EFC_LAZY.t0);
  try { if (typeof GPUX === 'undefined' || GPUX.booted) efcLazyRefresh(); } catch (e) { console.error('[efc] lazy: refresh failed', e); }
  EFC_LAZY.done();
  if (typeof efcEmit === 'function') efcEmit('lazy:ready', EFC_LAZY.ms);
}

/* Gun keys built from the Partisan meshes or a held file: the LoYa AKMS, the Partisan rifles and the RPK-C, the range's GLB guns,
   and any gun wearing a Partisan part */
function efcLazyGunHit(key) {
  try {
    const s = gunSpec(key), ids = EFC_LAZY.ids || (EFC_LAZY.ids = new Set(['ak47', 'stg44', 'draco', 'sak21', 'pkm', 'spas12',
      ...(typeof EFC_EXT_WEAPON_MODELS !== 'undefined' ? EFC_EXT_WEAPON_MODELS.keys() : []), ...(typeof EFC_GLBGUNS !== 'undefined' ? Object.keys(EFC_GLBGUNS) : [])]));
    return ids.has(s.model) || s.att.some((a) => ATT[a] && ATT[a].extPart);
  } catch (e) { return false; }
}
function efcLazyRefresh() {
  if (typeof EFC_PARTISAN_GEOMETRY !== 'undefined') EFC_PARTISAN_GEOMETRY.clear();
  if (typeof EFC_PARTISAN_SPARE_MESHES !== 'undefined') EFC_PARTISAN_SPARE_MESHES.clear();
  const caches = [VM.models, typeof WORLD_GUN_GEO !== 'undefined' ? WORLD_GUN_GEO : {}, typeof GRIP_SHAPES !== 'undefined' ? GRIP_SHAPES : {},
    typeof PALM_GRIDS !== 'undefined' ? PALM_GRIDS : {}, typeof SKV !== 'undefined' ? SKV.guns : {}, typeof SKV !== 'undefined' && SKV.lguns ? SKV.lguns : {}];
  for (const cache of caches) for (const k of Object.keys(cache)) if (efcLazyGunHit(k)) delete cache[k];
  // soldiers: the boot's bots, the player's bodies, the killcam body, every model the head module tracks
  const models = new Set();
  if (typeof EFC_LOYA_HEAD !== 'undefined') for (const M of EFC_LOYA_HEAD.soldiers) models.add(M);
  for (const e of entities) if (e && e.model) models.add(e.model);
  if (typeof KC !== 'undefined' && KC.body) models.add(KC.body);
  if (typeof PL !== 'undefined' && PL.ent && PL.ent.model) models.add(PL.ent.model);
  for (const M of models) {
    if (M.guns) for (const k of Object.keys(M.guns)) if (efcLazyGunHit(k) && M.guns[k].group !== M.gun) delete M.guns[k];
    if (M.gun && M.gunKey && efcLazyGunHit(M.gunKey)) setSoldierGun(M, M.gunKey);
  }
  if (VM.curDef && efcLazyGunHit(VM.curDef.key)) vmEquip(VM.curDef);
  if (typeof arsenalPrebuild === 'function') arsenalPrebuild();
  if (typeof VTHUMB !== 'undefined') {
    for (const k of Object.keys(VTHUMB.img)) if (efcLazyGunHit(k)) delete VTHUMB.img[k];
    if (VTHUMB.ready && typeof thumbsStart === 'function') thumbsStart();
  }
  if (typeof EFC_LOYA_OP !== 'undefined') EFC_LOYA_OP.drawn = '';
}

/* A small line while a heavy screen waits (Claudov menu look: grey capitals, no eyebrow, no edge stripe) */
function efcLazyWait(on) {
  let el = EFC_LAZY.waitEl;
  if (on && !el) {
    el = EFC_LAZY.waitEl = document.createElement('div'); el.id = 'efcLazyWait'; el.setAttribute('role', 'status');
    el.textContent = 'LOADING';
    el.style.cssText = 'position:fixed;left:50%;bottom:9%;transform:translateX(-50%);z-index:60;font:600 15px/1 "Barlow Condensed",Inter,sans-serif;'
      + 'letter-spacing:.18em;color:#b9bcb6;pointer-events:none';
    document.body.appendChild(el);
  }
  if (el) el.style.display = on ? 'block' : 'none';
}
const efcLazyUiGo = uiGo;
// eslint-disable-next-line no-global-assign
uiGo = function (name, ...rest) {
  if (name !== 'main') efcLazyStart('screen ' + name);
  if (EFC_LAZY.ready || !EFC_LAZY_GATE.has(name)) { EFC_LAZY.goTo = null; efcLazyWait(false); return efcLazyUiGo(name, ...rest); }
  const go = EFC_LAZY.goTo = [name, rest];
  efcLazyWait(true);
  EFC_LAZY.promise.then(() => { if (EFC_LAZY.goTo !== go) return; EFC_LAZY.goTo = null; efcLazyWait(false); efcLazyUiGo(name, ...rest); });
};
/* Every map load (raid deploy, the range) also waits for the pack, under the engine's own loading screen */
const efcLazyMenuLoading = menuLoading;
// eslint-disable-next-line no-global-assign
menuLoading = async function (...a) { efcLazyStart('map load'); const [ok] = await Promise.all([efcLazyMenuLoading(...a), EFC_LAZY.promise]); return ok; };
const efcLazyStartMatch = startMatch;
// eslint-disable-next-line no-global-assign
startMatch = function (...a) { efcLazyStart('match'); return efcLazyStartMatch(...a); };
/* Thumbnails of the held guns wait for their meshes (the refresh queues them) */
const efcLazyThumbsStart = thumbsStart;
// eslint-disable-next-line no-global-assign
thumbsStart = function (...a) {
  const r = efcLazyThumbsStart(...a);
  if (!EFC_LAZY.ready) VTHUMB.queue = VTHUMB.queue.filter((k) => k.startsWith('skin:') || !efcLazyGunHit(k));
  return r;
};
efcOn('ui:ready', () => {
  const go = () => efcLazyStart('input');
  for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, go, { once: true, capture: true });
});
if (window.EFC_TEST && !window.EFC_LAZY_TEST) {
  efcLazyStart('test');
  const efcLazyBoot = boot;
  // eslint-disable-next-line no-global-assign
  boot = async function () { await EFC_LAZY.promise; return efcLazyBoot(); };
}
