/* LoYa operator screen (P0-4): before each LoYa raid the rebel stands waist-up in the centre in one idle pose (92b-efc-loya-operator-pose.js),
   in their militia look (93-efc-loya-cosmetics.js). Left: the operation card and the actions (Ready up, Edit loadout, Edit rebel, Back
   to the island). Right: the loadout slots and the backpack, from Claudov's stash (stash:get, efcThumbInvHtml); clicking one opens the
   hideout (Edit loadout). Edit rebel swaps the actions for the cosmetic slots; each change is worn at once and saved to
   loya-rebel-look. Claudov's main-menu look: grey capital lines, white with the green dot on hover or focus, no eyebrow text, no
   coloured edge stripes. Opens on the bridge's loya:op event (90-efc-loya-bridge.js, core); Ready up calls the loya:start service
   (raid lane) and emits loya:ready, or falls back to Claudov's raid launch. */
const EFC_LOYA_OP = { op: null, rebel: null, look: null, skin: '', mode: 'menu', angle: 0.35, angleT: 0.35, zoom: 0, zoomT: 0, eased: 0, t0: 0, frame: 0, drawn: '', canvas: null };
const EFC_LOYA_MAPS = { claudov: 'Claudov', simoun: 'Simoun' };
const efcLoyaWords = (s) => String(s || '').replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

function efcLoyaOpOpen(op) {
  const S = EFC_LOYA_OP;
  S.op = op || {}; S.freeInv = null; S.rebel = S.op.rebel || { id: 'r1', name: 'Rebel', level: 1 };
  S.look = efcLoyaLookFor(S.rebel); S.mode = 'menu'; S.t0 = performance.now();
  efcLoyaOpWear();
  if (UI.screen !== 'loyaop') uiGo('loyaop'); else efcLoyaOpRender();
  if (UI.screen === 'loyaop' && !S.op.quick) UI.stack.length = 0; // a campaign operation has no main menu behind it: Escape stays here (90e)
}
/* The rebel's look is the player's outfit: body, first-person sleeves, raid model */
function efcLoyaOpWear() {
  const S = EFC_LOYA_OP, id = efcLoyaSkinId(S.look);
  S.skin = id; S.drawn = '';
  if (Settings.skin === id) return;
  Settings.skin = id; saveSettings();
  if (VM_LOOK.hand) vmSetLook(id, 0);
  soldierLookAll();
}
/* Active rebel outfit id for Hideout and inventory previews: never falls back to the Riposte camo soldier */
function efcLoyaActiveSkin() {
  if (EFC_LOYA_OP.skin) return EFC_LOYA_OP.skin;
  if (typeof efcLoyaIsMil === 'function' && efcLoyaIsMil(Settings.skin)) return Settings.skin;
  if (typeof efcLoyaSkinId === 'function' && typeof efcLoyaLookFor === 'function') {
    const c = EFC.loya?.read ? EFC.loya.read(EFC.loya.keys.campaign) : null;
    const saved = typeof efcLoyaLookSaved === 'function' ? efcLoyaLookSaved() : {};
    const rebel = EFC_LOYA_OP.rebel
      || (c && Array.isArray(c.roster) && c.roster.find((x) => x && !x.wounded))
      || (saved.quick ? { id: 'quick' } : { id: Object.keys(saved)[0] || 'r1' });
    return efcLoyaSkinId(efcLoyaLookFor(rebel));
  }
  return skinMine();
}

function efcLoyaOpCardHtml() {
  const S = EFC_LOYA_OP, op = S.op, r = S.rebel;
  const rows = [['Region', op.place || efcLoyaWords(op.region)], ['Map', !op.quick && op.place && EFC_LOYA_MAPS[op.map] ? '' : EFC_LOYA_MAPS[op.map] || (typeof MAPS !== 'undefined' && (MAPS.find((m) => m.id === op.map) || {}).name) || efcLoyaWords(op.map)], ['Time', op.map ? EFC_NIGHT.times.find((t) => t[0] === efcNightTimeOf(op))[1] : ''],
    ['Rebel', `${r.name || 'Rebel'}, level ${+r.level || 1}`], ['With', Array.isArray(op.allies) ? op.allies.map((a) => a.name).join(', ') : ''],
    ['Volunteers', Array.isArray(op.volunteers) ? op.volunteers.map((a) => `${a.name} from ${a.from}`).join(', ') : ''], ['People', EFC_MOOD.words[op.mood] || ''], ['Loadout', op.free ? 'Free: ' + efcFreeKitWords() : op.beside ? 'The one here is yours, for whoever you play' : ''], ['Beside you', op.beside || ''], ...(EFC_SLICE ? efcSliceCardRows(r) : [])].filter(([, v]) => v);
  return `<h2 class="efc-lo-op">${esc(op.loadout ? 'Loadout and looks' : op.quick ? 'Quick raid' : op.defend ? 'Defend ' + op.defend : op.target && op.intent ? `${op.intent === 'capture' ? 'Free' : 'Raid'} ${op.target}` : op.level === 'roadblock' ? 'Roadblock' : efcLoyaWords(op.op) || 'Operation')}</h2><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
}
function efcLoyaOpActsHtml() {
  const S = EFC_LOYA_OP, btn = (act, label, extra = '') => `<button type="button" class="efc-lo-btn" data-lo="${act}"${extra}><b>${label}</b></button>`;
  if (S.mode === 'menu') return (S.op.loadout ? '' : btn('ready', 'Ready up')) + (S.op.free ? '' : btn('loadout', 'Edit loadout')) + btn('rebel', 'Edit rebel') + (EFC_SLICE ? btn('perks', 'Perks') : '') + (S.op.quick ? btn('island', 'Back') : btn('island', 'Back to the island'));
  if (S.mode === 'perks') return efcSlicePerksHtml(S.rebel) + btn('done', 'Done'); // public slice only (90d-efc-loya-slice.js)
  const C = EFC_LOYA_COSMETICS;
  return C.slots.map((s) => {
    const e = C[s][efcLoyaIndex(s, S.look[s])];
    return `<div class="efc-lo-row" role="group" aria-label="${C.names[s]}"><span>${C.names[s]}</span>`
      + `<button type="button" class="efc-lo-step" data-lo="prev" data-slot="${s}" aria-label="Previous ${C.names[s].toLowerCase()}">&lsaquo;</button>`
      + `<button type="button" class="efc-lo-btn efc-lo-val" data-lo="next" data-slot="${s}" aria-label="${C.names[s]}: ${esc(e.name)}. Next"><b>${esc(e.name)}</b></button>`
      + `<button type="button" class="efc-lo-step" data-lo="next" data-slot="${s}" aria-label="Next ${C.names[s].toLowerCase()}">&rsaquo;</button></div>`;
  }).join('') + btn('done', 'Done');
}
/* Hook 8 (docs/loya/YANTIS.md): one line of where the piece last stepped, hovered or focused came from (EFC_LOYA_COSMETICS item origin) */
function efcLoyaOpOriginText(slot) {
  const S = EFC_LOYA_OP, C = EFC_LOYA_COSMETICS, slots = slot ? [slot] : C.slots;
  for (const s of slots) { const e = C[s] && C[s][efcLoyaIndex(s, S.look[s])]; if (e && e.origin) return e.origin; }
  return '';
}
/* The line sits under the rebel in the middle column (no extra height in the slot list); empty outside Edit rebel */
function efcLoyaOpOrigin(slot) {
  const S = EFC_LOYA_OP, col = document.querySelector('#scr-loyaop .efc-lo-model'); if (!col) return;
  let el = $('efcLoOrigin');
  if (!el) { el = document.createElement('p'); el.id = 'efcLoOrigin'; el.className = 'efc-lo-origin'; el.setAttribute('aria-live', 'polite'); col.append(el); }
  if (slot) S.originSlot = slot;
  el.textContent = S.mode === 'rebel' ? efcLoyaOpOriginText(S.originSlot) : '';
}
function efcLoyaOpRender() {
  const root = $('scr-loyaop'); if (!root) return;
  const focus = document.activeElement && root.contains(document.activeElement) ? [document.activeElement.dataset.lo, document.activeElement.dataset.slot, document.activeElement.dataset.perk] : null;
  $('efcLoCard').innerHTML = efcLoyaOpCardHtml();
  $('efcLoActs').innerHTML = efcLoyaOpActsHtml();
  efcLoyaOpOrigin();
  $('efcLoKit').innerHTML = efcThumbInvHtml(efcLoyaOpInv());
  $('scr-loyaop').querySelector('.efc-lo-right h3').textContent = EFC_LOYA_OP.op.scout ? 'On you' : EFC_LOYA_OP.op.free ? 'Free loadout' : 'Loadout';
  const rows = $('efcLoKit').querySelectorAll(':scope > .efc-row');
  EFC_UI_SLOTS.forEach(([slot], i) => {
    const row = rows[i]; if (!row) return;
    row.dataset.loSlot = slot;
    const empty = row.querySelector('.efc-it.empty');
    if (empty && !EFC_LOYA_OP.op.free) { empty.tabIndex = 0; empty.setAttribute('role', 'button'); empty.style.cursor = 'pointer'; }
  });
  if (EFC_LOYA_OP.op.free) for (const b of $('efcLoKit').querySelectorAll('button')) b.tabIndex = -1; // to read only: nothing to press
  if (focus) (root.querySelector(`#efcLoActs [data-lo="${focus[0]}"]${focus[1] ? `[data-slot="${focus[1]}"]` : ''}${focus[2] ? `[data-perk="${focus[2]}"]` : ''}`) || root.querySelector('.efc-lo-btn'))?.focus({ preventScroll: true });
  efcLoyaOpDraw();
}

/* The kit shown and worn: a Quick raid's free loadout (op.free, Vincent 11 Dec; the raid takes the same kit), else the stash loadout */
function efcLoyaOpInv() {
  const S = EFC_LOYA_OP;
  if (S.op && S.op.free) return S.freeInv || (S.freeInv = efcCall('raid:freeKit') || null);
  return efcCall('stash:get')?.loadout || null;
}
/* Model: the loadout's gun (null, empty hands, when it has none: 99e), equipped pack and armour on the chest, idle loop while the screen is on */
function efcLoyaOpGun() {
  const lo = efcLoyaOpInv(), it = lo && (lo.slots.primary || lo.slots.sidearm);
  if (lo && !it) return null;
  const key = it && (efcCall('weaponmods:definition', it)?.key || efcUiDef(it.id).weapon?.wkey);
  return key && WEAPONS[gunSpec(key).model] ? key : skinPvGunKey(); // (a gun with parts on is 'sak21~red', which WEAPONS does not list: it became the class gun, an M4; U64)
}
function efcLoyaOpDraw() {
  const S = EFC_LOYA_OP;
  if (S.frame) return;
  S.frame = requestAnimationFrame((now) => {
    S.frame = 0;
    const cv = S.canvas;
    if (UI.screen !== 'loyaop' || !cv || !cv.getClientRects().length || !renderer || gpuLostNow() || document.hidden) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // the canvas runs under the side columns (B1: the rifle is never cut at a hard edge); one scale for both axes, at most ~2.4 Mpx
    const box = cv.getBoundingClientRect(), col = cv.parentElement.getBoundingClientRect();
    const k = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2.4e6 / Math.max(1, box.width * box.height)));
    const w = Math.min(2048, Math.round(box.width * k)), h = Math.min(2048, Math.round(box.height * k));
    const fit = Math.min(0.75, col.width / Math.max(1, col.height)); // framing as before: the rebel fits the middle column
    if (w > 1 && h > 1 && (w !== cv.width || h !== cv.height)) { cv.width = w; cv.height = h; S.drawn = ''; }
    const G = S.gearView || (S.gearView = {}); G.inv = efcLoyaOpInv(); G.skin = S.skin; const kit = efcOperatorGear(G);
    // turning and zoom ease towards their targets (a short cinematic lag; instant under reduced motion)
    const dt = Math.min(0.1, Math.max(0, (now - (S.eased || now)) / 1000)), ke = still ? 1 : 1 - Math.exp(-dt / EFC_LOYA_OP_EASE);
    S.eased = now;
    S.angle += (S.angleT - S.angle) * ke; S.zoom += (S.zoomT - S.zoom) * ke;
    if (Math.abs(S.angleT - S.angle) < 1e-3) S.angle = S.angleT;
    if (Math.abs(S.zoomT - S.zoom) < 1e-3) S.zoom = S.zoomT;
    const moving = S.angle !== S.angleT || S.zoom !== S.zoomT;
    const key = efcLoyaOpGun(), stamp = JSON.stringify([S.skin, key, S.gearView.gearKey, S.angle, S.zoom, cv.width, cv.height, fit]);
    if (S.drawn === stamp && (still || now - S.drawTime < efcFlowGap(S))) { if (!still || moving) efcLoyaOpDraw(); return; }
    try {
      const t = performance.now();
      efcLoyaOpDrawWaist(cv.getContext('2d'), cv.width, cv.height, S.skin, S.angle, key, kit, still ? 0 : (now - S.t0) / 1000, S.zoom, fit);
      efcFlowCost(S, performance.now() - t); S.drawn = stamp; S.drawTime = now;
    } catch (e) { gpuLog('loya operator: ' + e.message); return; }
    if (!still || moving) efcLoyaOpDraw();
  });
}
/* Camera input: drag or arrow keys turn, the wheel or + and - zoom (0 waist-up, 1 whole rebel) */
const EFC_LOYA_OP_EASE = 0.22; // seconds: time constant of the eased turn and zoom
function efcLoyaOpTurn(by) { EFC_LOYA_OP.angleT += by; efcLoyaOpDraw(); }
function efcLoyaOpZoom(by) { const S = EFC_LOYA_OP; S.zoomT = clamp(S.zoomT + by, 0, 1); efcLoyaOpDraw(); }

/* ---------- Actions ---------- */
function efcLoyaOpStep(slot, dir) {
  const S = EFC_LOYA_OP, list = EFC_LOYA_COSMETICS[slot].filter((e) => !e.hidden), i = Math.max(0, list.findIndex((e) => e.id === S.look[slot]));
  S.look[slot] = list[(i + dir + list.length) % list.length].id;
  S.look = efcLoyaLookSave(S.rebel.id, S.look); S.originSlot = slot;
  efcLoyaOpWear(); efcLoyaOpRender();
  efcLoyaOpSnd('tick');
}
function efcLoyaOpReady() {
  const S = EFC_LOYA_OP, payload = { op: S.op, rebel: S.rebel, look: S.look, skin: S.skin };
  efcEmit('loya:ready', payload);
  if (efcHas('loya:start')) efcCall('loya:start', payload);
  else efcUiRaidLaunch(); // until the raid lane's loya:start lands: Claudov's own launch
}
/* Into Edit rebel: the first slot. Back out: the Edit rebel line it was opened from (not Ready up, one Enter away from the raid) */
function efcLoyaOpModeFocus(was) { $('efcLoActs').querySelector(EFC_LOYA_OP.mode === 'menu' ? `[data-lo="${was}"]` : '.efc-lo-btn')?.focus(); }
function efcLoyaOpClick(e) {
  const S = EFC_LOYA_OP;
  const row = e.target.closest && e.target.closest('#efcLoKit .efc-row');
  if (row && S.op.free) return; // the free loadout is not edited
  if (row) { efcCall('hideout:filter', row.dataset.loSlot || null); uiGo('hideout'); return; } // a slot (empty or filled) or bag row: open the stash filtered
  const b = e.target.closest && e.target.closest('button'); if (!b || b.disabled) return;
  const act = b.dataset.lo;
  if (act === 'ready' && !S.op.loadout) efcLoyaOpReady();
  else if (act === 'loadout') { efcCall('hideout:filter', null); uiGo('hideout'); }
  else if (act === 'perk') { if (efcSlicePerkTake(S.rebel, b.dataset.perk)) { efcLoyaOpRender(); efcLoyaOpSnd('unlock'); } }
  else if (act === 'rebel' || act === 'perks' || act === 'done') { const was = S.mode; S.mode = act === 'done' ? 'menu' : act; efcLoyaOpRender(); efcLoyaOpModeFocus(was); }
  else if (act === 'prev' || act === 'next') efcLoyaOpStep(b.dataset.slot, act === 'prev' ? -1 : 1);
  else if (act === 'island' && S.op.quick) uiGo('main');
  else if (act === 'island') { if (EFC.loya?.toIsland) EFC.loya.toIsland('#map'); else efcGoTo('island.html'); }
}
function efcLoyaOpKey(e) {
  const S = EFC_LOYA_OP, b = document.activeElement;
  const row = b && b.closest && b.closest('#efcLoKit .efc-row');
  if (row && !S.op.free && b.tagName !== 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault(); e.stopPropagation(); efcLoyaOpSnd('open'); efcCall('hideout:filter', row.dataset.loSlot || null); uiGo('hideout'); return;
  }
  if (S.mode === 'rebel' && b?.dataset.slot && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    e.preventDefault(); e.stopPropagation(); efcLoyaOpStep(b.dataset.slot, e.key === 'ArrowLeft' ? -1 : 1);
  } else if (S.mode !== 'menu' && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); efcLoyaOpSnd('back'); const was = S.mode; S.mode = 'menu'; efcLoyaOpRender(); efcLoyaOpModeFocus(was); }
}

/* S28: the stash's UI sounds on this screen: the soft hover on lines, steps and loadout rows (and keyboard focus moves), the menus' click on press,
   the confirm on Ready up, back on the way out. Arrow steps in Edit rebel tick (efcLoyaOpStep). */
const EFC_LOYA_OP_HOVER = '.efc-lo-btn, .efc-lo-step, #efcLoKit .efc-row';
function efcLoyaOpSnd(kind) { if (typeof sfxUi === 'function') sfxUi(kind); }
function efcLoyaOpSounds(sec) {
  sec.addEventListener('pointerover', (e) => {
    const el = e.target.closest?.(EFC_LOYA_OP_HOVER);
    if (el && !el.disabled && !el.contains(e.relatedTarget) && !(el.matches('.efc-row') && EFC_LOYA_OP.op?.free)) efcLoyaOpSnd('hover');
  });
  sec.addEventListener('focusin', (e) => { if (document.body.classList.contains('kbnav') && e.target.closest?.(EFC_LOYA_OP_HOVER)) efcLoyaOpSnd('hover'); });
  const origin = (e) => { const row = e.target.closest?.('.efc-lo-row'); if (row && EFC_LOYA_OP.mode === 'rebel') efcLoyaOpOrigin(row.querySelector('[data-slot]')?.dataset.slot); };
  sec.addEventListener('pointerover', origin); sec.addEventListener('focusin', origin);
  sec.addEventListener('click', (e) => {
    const row = e.target.closest?.('#efcLoKit .efc-row');
    if (row) { if (!EFC_LOYA_OP.op?.free) efcLoyaOpSnd('open'); return; }
    const b = e.target.closest?.('button'); if (!b || b.disabled) return;
    const act = b.dataset.lo;
    if (act === 'ready') efcLoyaOpSnd('confirm');
    else if (act === 'island' || act === 'done') efcLoyaOpSnd('back');
  }, true); // any other button: the menus' own click (UI_CLICK in 09q); sfxUi keeps the strongest sound of one tick
}

/* ---------- Screen ---------- */
function efcLoyaOpMount() {
  if ($('scr-loyaop')) return;
  const sec = document.createElement('section');
  sec.className = 'scr'; sec.id = 'scr-loyaop'; sec.setAttribute('aria-label', 'Operator');
  sec.innerHTML = `<div class="efc-lo">
    <div class="efc-lo-left"><div id="efcLoCard" class="efc-lo-card"></div><div id="efcLoActs" class="efc-lo-acts"></div></div>
    <div class="efc-lo-model"><canvas tabindex="0" aria-label="The rebel. Turn them by dragging or with the left and right arrows; zoom with the mouse wheel or the up and down arrows"></canvas></div>
    <div class="efc-lo-right"><h3>Loadout</h3><div id="efcLoKit" class="efc-list" role="list" aria-label="Loadout and backpack"></div></div>
  </div>`;
  $('scr-hideout').after(sec);
  const cv = EFC_LOYA_OP.canvas = sec.querySelector('canvas');
  let drag = null;
  cv.addEventListener('pointerdown', (e) => { if (e.button === 0) { drag = { x: e.clientX, a: EFC_LOYA_OP.angleT }; cv.setPointerCapture(e.pointerId); } });
  cv.addEventListener('pointermove', (e) => { if (drag) { EFC_LOYA_OP.angleT = drag.a - (e.clientX - drag.x) * 0.008; efcLoyaOpDraw(); } });
  cv.addEventListener('lostpointercapture', () => { drag = null; });
  cv.addEventListener('keydown', (e) => {
    const turn = { ArrowLeft: 0.3, ArrowRight: -0.3 }[e.key], zoom = { '+': -0.25, '=': -0.25, '-': 0.25, ArrowUp: -0.25, ArrowDown: 0.25 }[e.key];
    if (turn === undefined && zoom === undefined) return;
    e.preventDefault(); e.stopPropagation();
    if (turn !== undefined) efcLoyaOpTurn(turn); else efcLoyaOpZoom(zoom);
  });
  sec.querySelector('.efc-lo-model').addEventListener('wheel', (e) => { e.preventDefault(); efcLoyaOpZoom(clamp(e.deltaY / 400, -0.35, 0.35)); }, { passive: false });
  sec.addEventListener('click', efcLoyaOpClick);
  efcLoyaOpSounds(sec);
  sec.addEventListener('keydown', efcLoyaOpKey, true);
}
efcOn('ui:init', efcLoyaOpMount);
efcOn('ui:screen', (name) => { if (name === 'loyaop') efcLoyaOpRender(); });
for (const ev of ['inv:changed', 'stash:changed']) efcOn(ev, () => { if (typeof UI !== 'undefined' && UI.screen === 'loyaop') efcLoyaOpRender(); });
addEventListener('resize', () => { EFC_LOYA_OP.drawn = ''; efcLoyaOpDraw(); });
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => { EFC_LOYA_OP.drawn = ''; efcLoyaOpDraw(); });
efcOn('loya:op', (op) => efcLoyaOpOpen(op));
