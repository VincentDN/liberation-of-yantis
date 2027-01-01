/* LoYa inventory improvements, the hideout side (card S3): the quick buttons with hover tooltips (STASH LOOT, EQUIP BASIC LOADOUT,
   EQUIP AMMO above the loadout, Vincent 11 Dec; SORT STASH above the stash), the right-click menu of items (Equip ammo on a worn weapon, Workbench
   on any gun that takes parts, worn or in the stash, Inspect on any item; also the context-menu key or Shift+F10), and the ammo highlight while pointing at or focusing an
   item. Claudov's hideout markup is left as it is: the buttons are added once beside its panels. */
const EFC_LOYA_INV_BTNS = {
  loot: ['Stash loot', 'Move everything in your backpack to the stash. The stash sorts itself afterwards.'],
  basic: ['Equip basic loadout', 'Wear the cheapest armour you own and top your backpack up to two healing items.'],
  ammo: ['Equip ammo', 'Load your equipped weapons to four magazines each from matching rounds in the stash, then the backpack.'],
  sort: ['Sort stash', 'Ammo first, then medical, then small items, then the rest by size. Stacks are merged.'],
  bench: ['Workbench', 'Fit sights, barrels, grips and magazines. Pick one of your guns here, or right-click it.'],
};
function efcLoyaInvBtn(k) {
  const [label, tip] = EFC_LOYA_INV_BTNS[k];
  return `<button type="button" class="efc-act efc-lo-tipbtn" data-lo-inv="${k}"><b>${label}</b><span class="efc-lo-tip">${tip}</span></button>`;
}
/* Runs one quick button; returns [changed, note for the footer] */
function efcLoyaInvRun(act) {
  if (act === 'loot') { const n = efcCall('loya:stashLoot'); return [!!n, n ? `Stashed ${n} item${n > 1 ? 's' : ''}. The stash is sorted.` : 'The backpack is already empty.']; }
  if (act === 'ammo') { const n = efcCall('loya:equipAmmoAll'); return [!!n, n ? `Loaded ${n} rounds.` : 'No matching ammo in the stash or backpack, or the weapons are already full.']; }
  if (act === 'sort') { const ok = efcCall('loya:sortStash'); return [!!ok, ok ? 'Stash sorted.' : '']; }
  const r = efcCall('loya:basicLoadout');
  if (!r) return [false, 'Nothing to equip: no cheaper armour or healing items in the stash, or the backpack is full.'];
  const parts = [];
  if (r.armor) parts.push('wearing the ' + efcUiDef(r.armor).name);
  if (r.meds) parts.push(`${r.meds} healing item${r.meds > 1 ? 's' : ''} packed`);
  return [true, 'Basic loadout: ' + parts.join(', ') + '.'];
}
function efcLoyaInvMount() {
  const ho = $('scr-hideout'); if (!ho || ho.querySelector('.efc-lo-invacts')) return;
  const bar = (keys) => { const d = document.createElement('div'); d.className = 'efc-lo-invacts'; d.innerHTML = keys.map(efcLoyaInvBtn).join(''); return d; };
  $('efcOpStash')?.before(bar(['sort', 'bench']));
  $('efcOpHideoutGrids')?.before(bar(['loot', 'basic', 'ammo']));
  ho.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-lo-inv]');
    if (b) {
      e.stopPropagation();
      if (b.dataset.loInv === 'bench') { efcLoyaBenchMenu(b); return; }
      const act = b.dataset.loInv, [ok, note] = efcLoyaInvRun(act);
      EFC_HO.note = note; efcHoRender();
      const foley = ok && typeof efcInvFoleyRummage === 'function' && efcInvFoleyRummage(act === 'sort' || act === 'loot' ? 'sort' : act);
      if (!foley && typeof sfxUi === 'function') sfxUi(ok ? 'move' : 'back');
      return;
    }
    const anyBtn = e.target.closest && e.target.closest('button:not(:disabled)');
    if (anyBtn && typeof sfxUi === 'function') {
      if (anyBtn.matches('[data-back]')) sfxUi('back');
      else if (anyBtn.matches('[data-op-bench], [data-op-stash-bench], [data-act], #efcHoGo, .efc-op-slot, .efc-op-item')) sfxUi('click');
    }
  }, true);
  for (const root of [ho, $('scr-loyaop')].filter(Boolean)) {
    root.addEventListener('pointerover', (e) => efcLoyaAmmoMark(e.target));
    root.addEventListener('focusin', (e) => efcLoyaAmmoMark(e.target));
    root.addEventListener('pointerleave', () => efcLoyaAmmoMark(document.activeElement));
  }
  ho.addEventListener('contextmenu', efcLoyaCtxOpen);
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest?.('.efc-lo-ctx')) efcLoyaCtxClose(); }, true);
}
efcOn('ui:init', efcLoyaInvMount);
/* Vincent 16 Dec: on the Quick raid screen, clicking the weapon or any slot or item of the Free loadout panel opens your loadout (the
   Hideout: stash and loadout); Back returns to the raid screen */
efcOn('ui:init', () => {
  const stage = $('efcRaidStage'); if (!stage) return;
  stage.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('.efc-stage .efc-it');
    if (!b || !stage.contains(b)) return;
    e.stopPropagation();
    if (typeof sfxUi === 'function') sfxUi('click');
    uiGo('hideout');
  });
});
efcOn('ui:screen', () => efcLoyaCtxClose());

/* ---------- Right-click menu ---------- */
/* The worn weapon slot an element stands for (an operator slot button or a loadout row), or null */
function efcLoyaCtxSlot(el) {
  const s = el.dataset.opKey || el.dataset.slot;
  return (s === 'primary' || s === 'sidearm') && efcCall('stash:get')?.loadout.slots[s] ? s : null;
}
/* The guns that take parts: worn first, then the stash. [slot or stash index, label] */
function efcLoyaBenchGuns() {
  const st = efcCall('stash:get'), out = [];
  if (!st || !efcHas('weaponmods:open')) return out;
  const takes = (it) => it && efcCall('weaponmods:slots', it)?.length;
  for (const s of ['primary', 'sidearm']) if (takes(st.loadout.slots[s])) out.push([s, efcUiDef(st.loadout.slots[s].id).name + ', carried']);
  st.items.forEach((it, i) => { if (takes(it)) out.push([i, efcUiDef(it.id).name + ', in the stash']); });
  return out;
}
/* U62: the Workbench button above the stash lists every gun that can be worked on */
function efcLoyaBenchMenu(b) {
  const guns = efcLoyaBenchGuns();
  if (!guns.length) { EFC_HO.note = 'None of your guns takes parts.'; efcHoRender(); return; }
  const r = b.getBoundingClientRect();
  efcLoyaCtxShow(b, r.left, r.bottom + 4, guns.map(([, name], i) => [i, esc(name)]), (k) => efcCall('weaponmods:open', guns[k][0]));
}
function efcLoyaCtxOpen(e) {
  const el = e.target.closest && e.target.closest('[data-efc-id], [data-op-key], [data-slot]');
  if (!el || !el.closest('#scr-hideout')) return;
  e.preventDefault();
  const slot = efcLoyaCtxSlot(el), where = slot || (el.dataset.opSource === 'stash' ? +el.dataset.opKey : null), acts = [];
  if (slot) acts.push(['ammo', 'Equip ammo']);
  if (where !== null && efcLoyaBenchGuns().some(([w]) => w === where)) acts.push(['bench', 'Workbench']);
  if (el.dataset.efcId) acts.push(['inspect', 'Inspect']);
  if (!acts.length) return;
  const r = el.getBoundingClientRect(), key = el.dataset.opKey, src = el.dataset.opSource;
  efcLoyaCtxShow(el, e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2, acts, (k, back) => {
    if (k === 'ammo') { const n = efcCall('loya:equipAmmo', slot); EFC_HO.note = n ? `Loaded ${n} rounds.` : 'No matching ammo in the stash or bag, or already full.'; efcHoRender(); back(); }
    else if (k === 'bench') efcCall('weaponmods:open', where);
    else if (k === 'inspect') el.focus({ preventScroll: true });
  }, () => document.querySelector(`#scr-hideout [data-op-key="${key}"]${src ? `[data-op-source="${src}"]` : ''}`));
}
/* The menu itself, at x, y: acts [key, label]; run(key, back) on a pick. el gets the focus back, or what again() finds once the screen was redrawn */
function efcLoyaCtxShow(el, x, y, acts, run, again) {
  efcLoyaCtxClose();
  if (typeof sfxUi === 'function') sfxUi('click');
  const m = document.createElement('div');
  m.className = 'efc-lo-ctx'; m.setAttribute('role', 'menu');
  m.innerHTML = acts.map(([k, t]) => `<button type="button" role="menuitem" class="efc-lo-btn" data-ctx="${k}"><b>${t}</b></button>`).join('');
  document.body.appendChild(m);
  m.style.left = Math.min(x, innerWidth - m.offsetWidth - 8) + 'px';
  m.style.top = Math.max(8, Math.min(y, innerHeight - m.offsetHeight - 8)) + 'px';
  m.addEventListener('click', (ev) => {
    const k = ev.target.closest('[data-ctx]')?.dataset.ctx; if (!k) return;
    efcLoyaCtxClose();
    const back = () => { if (!ev.detail) (el.isConnected ? el : again && again())?.focus({ preventScroll: true }); };
    back(); // picked with the keyboard: the focus returns to the item (and again after the redraw)
    if (typeof sfxUi === 'function') sfxUi('click');
    run(k, back);
  });
  m.addEventListener('keydown', (ev) => {
    const items = [...m.querySelectorAll('button')], i = items.indexOf(document.activeElement);
    if (ev.key === 'Escape' || ev.key === 'Tab') { ev.preventDefault(); ev.stopPropagation(); efcLoyaCtxClose(); el.focus({ preventScroll: true }); }
    else if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); ev.stopPropagation(); items[(i + (ev.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus(); }
  });
  efcLoyaCtxOpen.from = el;
  m.querySelector('button').focus();
}
function efcLoyaCtxClose() { for (const m of document.querySelectorAll('.efc-lo-ctx')) m.remove(); }

(function efcLoyaInvCss() {
  if (typeof document === 'undefined' || document.getElementById('efcLoyaInvCss')) return;
  const st = document.createElement('style'); st.id = 'efcLoyaInvCss';
  st.textContent = `
#efcRaidStage .efc-stage .efc-it { cursor: pointer; }
#efcRaidStage .efc-stage .efc-it:hover { background: rgba(246,196,69,.12); }
.efc-lo-invacts { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 10px; }
.efc-lo-invacts .efc-act { min-height: 30px; }
/* S3 quick buttons: the tooltip in the main-menu look (dark panel, hairline border, grey condensed text, no coloured edge), under the button */
.efc-lo-tipbtn { position: relative; }
.efc-lo-tipbtn b { font-weight: inherit; }
.efc-lo-tip { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.efc-lo-tipbtn:hover .efc-lo-tip, .kbnav .efc-lo-tipbtn:focus .efc-lo-tip, .padnav .efc-lo-tipbtn:focus .efc-lo-tip { left: 0; top: calc(100% + 6px); width: max-content; max-width: min(300px, 30vw); height: auto;
  overflow: visible; clip: auto; white-space: normal; padding: 9px 13px; background: rgba(8,9,8,.94); border: 1px solid rgba(242,238,227,.14);
  font: 400 15px/1.35 "Barlow Condensed", "Roboto Condensed", "Arial Narrow", sans-serif; letter-spacing: .03em; text-transform: none;
  color: rgba(242,238,227,.78); text-align: left; pointer-events: none; z-index: 20; animation: efcTip .18s ease both; }
.efc-lo-invacts .efc-lo-tipbtn:last-child:not(:first-child, [data-lo-inv="bench"]) .efc-lo-tip { left: auto; right: 0; }
body:has(.efc-lo-ctx) .efc-lo-tipbtn .efc-lo-tip { display: none; }
@media (prefers-reduced-motion: reduce) { .efc-lo-tip { animation: none !important; } }
.efc-lo-ammo { outline: 2px solid #1a6b5e; outline-offset: -2px; }
.efc-lo-ctx { position: fixed; z-index: 60; min-width: 180px; max-height: calc(100vh - 16px); overflow-y: auto; padding: 6px 0; background: rgba(12,14,12,.96); box-shadow: 0 8px 28px rgba(0,0,0,.55); }
.efc-lo-ctx .efc-lo-btn { padding: 7px 18px 7px 24px; }
.efc-lo-ctx .efc-lo-btn b { font-size: 15px; }
/* F18 (Vincent 10 Dec): grid icons fill their box (the 'cell' pictures are framed tight); the name sits small along the bottom edge */
.efc-op-item > .efc-th.slot, .efc-op-ghost > .efc-th.slot { position: absolute; inset: 0; width: 100%; height: 100%; container-type: size; }
.efc-op-item > .efc-th.slot img { position: absolute; left: 50%; top: 50%; width: 100cqw; height: 100cqh; transform: translate(-50%, -50%); }
.efc-op-item > span:last-child { position: absolute; left: 0; right: 0; bottom: 0; padding: 1px 4px; font-size: 10px; background: #080a0899; }
/* F16: a rotated item (placed, or turned with R while dragging) turns its picture with its box, muzzle up */
.efc-op-item[data-op-rotated="1"] > .efc-th.slot img, .efc-op-ghost[data-op-rotated="1"] > .efc-th.slot img {
  width: 100cqh; height: 100cqw; transform: translate(-50%, -50%) rotate(-90deg); }
/* F17: the long and short rifle slots (and the backpack beside them) are three times as tall as the top row, empty or full, so
   equipping a rifle shifts nothing; every slot has a fixed height and its picture fills what is left under the label */
.efc-op-slots { grid-auto-rows: clamp(15px, 2.1vh, 30px); }
.efc-op-slots > .efc-op-slot { grid-row: span 2; min-height: 0; height: 100%; grid-template-rows: auto minmax(0, 1fr) auto; align-content: stretch; }
.efc-op-slots > .efc-op-slot:is([data-op-key="pack"], [data-op-key="primary"], [data-op-key="sidearm"]) { grid-row: span 6; }
.efc-op-slots > .efc-op-slot .efc-th.slot { width: 100%; height: 100%; min-height: 0; }
.efc-op-slots > .efc-op-slot .efc-th.slot img { object-fit: contain; }
.efc-op-slots > .efc-op-slot:is([data-op-key="head"], [data-op-key="face"], [data-op-key="armor"]) {
  grid-template-columns: minmax(0, 1fr) minmax(0, 40%); grid-template-rows: auto minmax(0, 1fr); column-gap: 4px; }
.efc-op-slots > .efc-op-slot:is([data-op-key="head"], [data-op-key="face"], [data-op-key="armor"]) > .efc-th.slot { grid-column: 2; grid-row: 1 / span 2; }
.efc-op-slots > .efc-op-slot:is([data-op-key="head"], [data-op-key="face"], [data-op-key="armor"]) > b { grid-column: 1; grid-row: 2; align-self: end; }
#scr-hideout .efc-op-section:has(> [data-op-bench]) { flex: none; }
#scr-hideout [data-op-bench] { min-height: 30px; padding: 0 14px; }
/* Resolution sweep (16 Dec): in the Hideout the right column fills the card's height and the backpack grid takes what is left under the
   equipment, sized to fit whole (was a fixed 48vh box that cut the grid at 1024x640 and 1280x720); text grows on tall screens */
#scr-hideout .efc-op-layout > .efc-col { display: flex; flex-direction: column; }
#scr-hideout #efcOpHideoutGrids { flex: 1 1 0; max-height: none; min-height: 0; display: flex; flex-direction: column; }
#scr-hideout #efcOpHideoutGrids > .efc-op-section:last-child { flex: 1 1 0; min-height: 90px; container-type: size; }
#scr-hideout #efcOpHideoutGrids > .efc-op-section:last-child > .efc-op-grid {
  width: max(min(100%, calc((100cqh - 2.6em) * var(--cols) / var(--rows))), min(100%, calc(var(--cols) * 26px))); }
#scr-hideout .efc-op-item > span:last-child { font-size: clamp(10px, 1vh, 14px); }
#scr-hideout .efc-op-slot { font-size: clamp(11px, 1.05vh, 15px); }
@media (max-height: 760px) { #scr-hideout .efc-lo-invacts { gap: 6px; margin-bottom: 6px; } #scr-hideout .efc-lo-invacts .efc-act { min-height: 26px; padding: 0 7px; font-size: 12px; letter-spacing: .05em; }
  #scr-hideout .sfoot { padding-top: 12px; } #scr-hideout .deploy { font-size: 24px; padding: 8px 28px 6px; }
  #scr-hideout #efcOpHideoutGrids > .efc-op-section:last-child > .efc-op-grid {
    width: max(min(100%, calc((100cqh - 2.6em) * var(--cols) / var(--rows))), min(100%, calc(var(--cols) * 21px))); }
  #scr-hideout .lbl { margin-bottom: 6px; }
  #scr-hideout .efc-op-slots > .efc-op-slot:is([data-op-key="pack"], [data-op-key="primary"], [data-op-key="sidearm"]) { grid-row: span 4; } }
@media (min-height: 1200px) { #scr-hideout { --fs-xs: 17px; --fs-s: 19px; } #scr-hideout .efc-lo-invacts .efc-act { min-height: 38px; padding: 0 14px; } }
/* G11: raid inventory (#efcInv, #efcLoot) scaled at 2560x1440 and 3440x1440 using real CSS dimensions (no zoom/transform so
   55-efc-operator.js pointer drag coordinates and body-appended .efc-op-ghost match getBoundingClientRect() without drift) */
@media (min-height: 1200px) and (min-width: 1800px) {
  :is(#efcInv, #efcLoot) { --fs-xs: 17px; --fs-s: 19px; --fs-m: 22px; --fs-l: 25px; }
  :is(#efcInv, #efcLoot) :is(.efc-bh, .efc-op-layout, .efc-op-bottom) { max-width: 2300px; width: 100%; margin-inline: auto; }
  :is(#efcInv, #efcLoot) .efc-bh h2 { font-size: 44px; }
  :is(#efcInv, #efcLoot) .efc-op-item, :is(#efcInv, #efcLoot) .efc-op-slot, .efc-op-ghost { font-size: 15px; padding: 5px; }
  :is(#efcInv, #efcLoot) .efc-op-item > span:last-child, .efc-op-ghost > span:last-child { font-size: 13px; padding: 2px 5px; }
  :is(#efcInv, #efcLoot) .efc-op-slots { grid-auto-rows: clamp(24px, 2.5vh, 38px); gap: 6px; }
  :is(#efcInv, #efcLoot) .efc-op-grids { max-height: 62vh; }
  #efcLoot #efcOpLootGrid .efc-op-grid { max-width: 520px; }
  :is(#efcInv, #efcLoot) .efc-op-quick button { font-size: 14px; padding: 7px 8px; }
  :is(#efcInv, #efcLoot) .efc-op-ground { font-size: 16px; padding: 14px; }
  :is(#efcInv, #efcLoot) .efc-op-attachments .efc-op-slot { min-height: 38px; }
  :is(#efcInv, #efcLoot) .efc-op-bottom { padding: 12px 16px; gap: 16px; }
  :is(#efcInv, #efcLoot) .btns .btn { font-size: 18px; padding: 10px 20px; }
}`;
  document.head.appendChild(st);
})();
