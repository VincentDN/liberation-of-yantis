/* LoYa operator screen (P0-4): before each LoYa raid the rebel stands waist-up in the centre in one idle pose (92b-efc-loya-operator-pose.js),
   in their militia look (93-efc-loya-cosmetics.js). Left: the operation card and the actions (Ready up, Edit loadout, Edit rebel, Back
   to the island). Right: the loadout slots and the backpack, from Claudov's stash (stash:get, efcThumbInvHtml); clicking one opens the
   hideout (Edit loadout). Edit rebel swaps the actions for the four cosmetic slots; each change is worn at once and saved to
   loya-rebel-look. Claudov's main-menu look: grey capital lines, white with the green dot on hover or focus, no eyebrow text, no
   coloured edge stripes. Opens on the bridge's loya:op event (90-efc-loya-bridge.js, core); Ready up calls the loya:start service
   (raid lane) and emits loya:ready, or falls back to Claudov's raid launch. */
const EFC_LOYA_OP = { op: null, rebel: null, look: null, skin: '', mode: 'menu', angle: 0.35, t0: 0, frame: 0, drawn: '', canvas: null };
const EFC_LOYA_MAPS = { claudov: 'Claudov', sable: 'Khamsin', simoun: 'Simoun' };
const efcLoyaWords = (s) => String(s || '').replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

function efcLoyaOpOpen(op) {
  const S = EFC_LOYA_OP;
  S.op = op || {}; S.rebel = S.op.rebel || { id: 'r1', name: 'Rebel', level: 1 };
  S.look = efcLoyaLookFor(S.rebel); S.mode = 'menu'; S.t0 = performance.now();
  efcLoyaOpWear();
  if (UI.screen !== 'loyaop') uiGo('loyaop'); else efcLoyaOpRender();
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

function efcLoyaOpCardHtml() {
  const S = EFC_LOYA_OP, op = S.op, r = S.rebel;
  const rows = [['Region', efcLoyaWords(op.region)], ['Map', EFC_LOYA_MAPS[op.map] || efcLoyaWords(op.map)], ['Time', op.map ? (op.night ? 'Night' : 'Day') : ''],
    ['Rebel', `${r.name || 'Rebel'}, level ${+r.level || 1}`]].filter(([, v]) => v);
  return `<h2 class="efc-lo-op">${esc(op.loadout ? 'Loadout and looks' : op.quick ? 'Quick raid' : efcLoyaWords(op.op) || 'Operation')}</h2><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
}
function efcLoyaOpActsHtml() {
  const S = EFC_LOYA_OP, btn = (act, label, extra = '') => `<button type="button" class="efc-lo-btn" data-lo="${act}"${extra}><b>${label}</b></button>`;
  if (S.mode === 'menu') return (S.op.loadout ? '' : btn('ready', 'Ready up')) + btn('loadout', 'Edit loadout') + btn('rebel', 'Edit rebel') + (S.op.quick ? btn('island', 'Back') : btn('island', 'Back to the island'));
  const C = EFC_LOYA_COSMETICS;
  return C.slots.map((s) => {
    const e = C[s][efcLoyaIndex(s, S.look[s])];
    return `<div class="efc-lo-row" role="group" aria-label="${C.names[s]}"><span>${C.names[s]}</span>`
      + `<button type="button" class="efc-lo-step" data-lo="prev" data-slot="${s}" aria-label="Previous ${C.names[s].toLowerCase()}">&lsaquo;</button>`
      + `<button type="button" class="efc-lo-btn efc-lo-val" data-lo="next" data-slot="${s}" aria-label="${C.names[s]}: ${esc(e.name)}. Next"><b>${esc(e.name)}</b></button>`
      + `<button type="button" class="efc-lo-step" data-lo="next" data-slot="${s}" aria-label="Next ${C.names[s].toLowerCase()}">&rsaquo;</button></div>`;
  }).join('') + btn('done', 'Done');
}
function efcLoyaOpRender() {
  const root = $('scr-loyaop'); if (!root) return;
  const focus = document.activeElement && root.contains(document.activeElement) ? [document.activeElement.dataset.lo, document.activeElement.dataset.slot] : null;
  $('efcLoCard').innerHTML = efcLoyaOpCardHtml();
  $('efcLoActs').innerHTML = efcLoyaOpActsHtml();
  const st = efcCall('stash:get');
  $('efcLoKit').innerHTML = efcThumbInvHtml(st ? st.loadout : null);
  if (focus) (root.querySelector(`#efcLoActs [data-lo="${focus[0]}"]${focus[1] ? `[data-slot="${focus[1]}"]` : ''}`) || root.querySelector('.efc-lo-btn'))?.focus({ preventScroll: true });
  efcLoyaOpDraw();
}

/* Model: the loadout's long rifle (or the menu's gun), equipped pack and armour on the chest, idle loop while the screen is on */
function efcLoyaOpGun() {
  const lo = efcCall('stash:get')?.loadout, it = lo && (lo.slots.primary || lo.slots.sidearm);
  const key = it && (efcCall('weaponmods:definition', it)?.key || efcUiDef(it.id).weapon?.wkey);
  return key && WEAPONS[key] ? key : skinPvGunKey();
}
function efcLoyaOpDraw() {
  const S = EFC_LOYA_OP;
  if (S.frame) return;
  S.frame = requestAnimationFrame((now) => {
    S.frame = 0;
    const cv = S.canvas;
    if (UI.screen !== 'loyaop' || !cv || !cv.getClientRects().length || !renderer || gpuLostNow() || document.hidden) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const k = Math.min(devicePixelRatio || 1, 1.5), box = cv.getBoundingClientRect();
    const w = Math.min(1100, Math.round(box.width * k)), h = Math.min(1300, Math.round(box.height * k));
    if (w > 1 && h > 1 && (w !== cv.width || h !== cv.height)) { cv.width = w; cv.height = h; S.drawn = ''; }
    const G = S.gearView || (S.gearView = {}); G.inv = efcCall('stash:get')?.loadout; const kit = efcOperatorGear(G);
    const key = efcLoyaOpGun(), stamp = JSON.stringify([S.skin, key, S.gearView.gearKey, S.angle, cv.width, cv.height]);
    if (S.drawn === stamp && (still || now - S.drawTime < 40)) { if (!still) efcLoyaOpDraw(); return; }
    try {
      efcLoyaOpDrawWaist(cv.getContext('2d'), cv.width, cv.height, S.skin, S.angle, key, kit, still ? 0 : (now - S.t0) / 1000);
      S.drawn = stamp; S.drawTime = now;
    } catch (e) { gpuLog('loya operator: ' + e.message); return; }
    if (!still) efcLoyaOpDraw();
  });
}

/* ---------- Actions ---------- */
function efcLoyaOpStep(slot, dir) {
  const S = EFC_LOYA_OP, list = EFC_LOYA_COSMETICS[slot], i = efcLoyaIndex(slot, S.look[slot]);
  S.look[slot] = list[(i + dir + list.length) % list.length].id;
  S.look = efcLoyaLookSave(S.rebel.id, S.look);
  efcLoyaOpWear(); efcLoyaOpRender();
  if (typeof sfxUi === 'function') sfxUi('move');
}
function efcLoyaOpReady() {
  const S = EFC_LOYA_OP, payload = { op: S.op, rebel: S.rebel, look: S.look, skin: S.skin };
  efcEmit('loya:ready', payload);
  if (efcHas('loya:start')) efcCall('loya:start', payload);
  else efcUiRaidLaunch(); // until the raid lane's loya:start lands: Claudov's own launch
}
function efcLoyaOpClick(e) {
  const S = EFC_LOYA_OP, b = e.target.closest && e.target.closest('button'); if (!b || b.disabled) return;
  if (b.closest('#efcLoKit')) { uiGo('hideout'); return; } // a slot or bag row: change it in the hideout
  const act = b.dataset.lo;
  if (act === 'ready' && !S.op.loadout) efcLoyaOpReady();
  else if (act === 'loadout') uiGo('hideout');
  else if (act === 'rebel' || act === 'done') { S.mode = act === 'rebel' ? 'rebel' : 'menu'; efcLoyaOpRender(); $('efcLoActs').querySelector('.efc-lo-btn')?.focus(); }
  else if (act === 'prev' || act === 'next') efcLoyaOpStep(b.dataset.slot, act === 'prev' ? -1 : 1);
  else if (act === 'island' && S.op.quick) uiGo('main');
  else if (act === 'island') { if (EFC.loya?.toIsland) EFC.loya.toIsland('#map'); else location.href = 'island.html'; }
}
function efcLoyaOpKey(e) {
  const S = EFC_LOYA_OP, b = document.activeElement;
  if (S.mode === 'rebel' && b?.dataset.slot && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    e.preventDefault(); e.stopPropagation(); efcLoyaOpStep(b.dataset.slot, e.key === 'ArrowLeft' ? -1 : 1);
  } else if (S.mode === 'rebel' && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); S.mode = 'menu'; efcLoyaOpRender(); $('efcLoActs').querySelector('.efc-lo-btn')?.focus(); }
}

/* ---------- Screen ---------- */
function efcLoyaOpMount() {
  if ($('scr-loyaop')) return;
  const sec = document.createElement('section');
  sec.className = 'scr'; sec.id = 'scr-loyaop'; sec.setAttribute('aria-label', 'Operator');
  sec.innerHTML = `<div class="efc-lo">
    <div class="efc-lo-left"><div id="efcLoCard" class="efc-lo-card"></div><div id="efcLoActs" class="efc-lo-acts"></div></div>
    <div class="efc-lo-model"><canvas tabindex="0" aria-label="The rebel. Turn them with the arrow keys or by dragging"></canvas></div>
    <div class="efc-lo-right"><h3>Loadout</h3><div id="efcLoKit" class="efc-list" role="list" aria-label="Loadout and backpack"></div></div>
  </div>`;
  $('scr-hideout').after(sec);
  const cv = EFC_LOYA_OP.canvas = sec.querySelector('canvas');
  let drag = null;
  cv.addEventListener('pointerdown', (e) => { if (e.button === 0) { drag = { x: e.clientX, a: EFC_LOYA_OP.angle }; cv.setPointerCapture(e.pointerId); } });
  cv.addEventListener('pointermove', (e) => { if (drag) { EFC_LOYA_OP.angle = drag.a - (e.clientX - drag.x) * 0.008; efcLoyaOpDraw(); } });
  cv.addEventListener('lostpointercapture', () => { drag = null; });
  cv.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault(); e.stopPropagation(); EFC_LOYA_OP.angle += e.key === 'ArrowLeft' ? 0.13 : -0.13; efcLoyaOpDraw();
  });
  sec.addEventListener('click', efcLoyaOpClick);
  sec.addEventListener('keydown', efcLoyaOpKey, true);
}
efcOn('ui:init', efcLoyaOpMount);
efcOn('ui:screen', (name) => { if (name === 'loyaop') efcLoyaOpRender(); });
for (const ev of ['inv:changed', 'stash:changed']) efcOn(ev, () => { if (typeof UI !== 'undefined' && UI.screen === 'loyaop') efcLoyaOpRender(); });
addEventListener('resize', () => { EFC_LOYA_OP.drawn = ''; efcLoyaOpDraw(); });
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => { EFC_LOYA_OP.drawn = ''; efcLoyaOpDraw(); });
efcOn('loya:op', (op) => efcLoyaOpOpen(op));
