/* LoYa inventory improvements, the hideout side (card S3): the Stash loot + basic loadout and Sort stash buttons, the right-click menu of
   items (Equip ammo and Workbench on a worn weapon, Inspect on any item; also the context-menu key or Shift+F10), and the ammo highlight
   while pointing at or focusing an item. Claudov's hideout markup is left as it is: the buttons are added once beside its panels. */
function efcLoyaInvMount() {
  const ho = $('scr-hideout'); if (!ho || ho.querySelector('.efc-lo-invacts')) return;
  const bar = (html) => { const d = document.createElement('div'); d.className = 'efc-lo-invacts'; d.innerHTML = html; return d; };
  $('efcOpStash')?.before(bar('<button type="button" class="efc-act" data-lo-inv="sort">Sort stash</button>'));
  $('efcOpHideoutGrids')?.before(bar('<button type="button" class="efc-act" data-lo-inv="basic">Stash loot + basic loadout</button>'));
  ho.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-lo-inv]');
    if (b) {
      e.stopPropagation();
      const act = b.dataset.loInv, ok = efcCall(act === 'sort' ? 'loya:sortStash' : 'loya:basicLoadout');
      const foley = ok && typeof efcInvFoleyRummage === 'function' && efcInvFoleyRummage(act);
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
efcOn('ui:screen', () => efcLoyaCtxClose());

/* ---------- Right-click menu ---------- */
/* The worn weapon slot an element stands for (an operator slot button or a loadout row), or null */
function efcLoyaCtxSlot(el) {
  const s = el.dataset.opKey || el.dataset.slot;
  return (s === 'primary' || s === 'sidearm') && efcCall('stash:get')?.loadout.slots[s] ? s : null;
}
function efcLoyaCtxOpen(e) {
  const el = e.target.closest && e.target.closest('[data-efc-id], [data-op-key], [data-slot]');
  if (!el || !el.closest('#scr-hideout')) return;
  e.preventDefault();
  const slot = efcLoyaCtxSlot(el), acts = [];
  if (slot) {
    acts.push(['ammo', 'Equip ammo']);
    if (efcHas('weaponmods:open') && efcCall('weaponmods:slots', efcCall('stash:get').loadout.slots[slot])?.length) acts.push(['bench', 'Workbench']);
  }
  if (el.dataset.efcId) acts.push(['inspect', 'Inspect']);
  if (!acts.length) return;
  efcLoyaCtxClose();
  if (typeof sfxUi === 'function') sfxUi('click');
  const m = document.createElement('div');
  m.className = 'efc-lo-ctx'; m.setAttribute('role', 'menu');
  m.innerHTML = acts.map(([k, t]) => `<button type="button" role="menuitem" class="efc-lo-btn" data-ctx="${k}"><b>${t}</b></button>`).join('');
  document.body.appendChild(m);
  const r = el.getBoundingClientRect(), x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
  m.style.left = Math.min(x, innerWidth - m.offsetWidth - 8) + 'px';
  m.style.top = Math.min(y, innerHeight - m.offsetHeight - 8) + 'px';
  m.addEventListener('click', (ev) => {
    const k = ev.target.closest('[data-ctx]')?.dataset.ctx; if (!k) return;
    efcLoyaCtxClose();
    if (typeof sfxUi === 'function') sfxUi('click');
    if (k === 'ammo') { const n = efcCall('loya:equipAmmo', slot); EFC_HO.note = n ? `Loaded ${n} rounds.` : 'No matching ammo in the stash or bag, or already full.'; efcHoRender(); }
    else if (k === 'bench') efcCall('weaponmods:open', slot);
    else if (k === 'inspect') el.focus({ preventScroll: true });
  });
  m.addEventListener('keydown', (ev) => {
    const items = [...m.querySelectorAll('button')], i = items.indexOf(document.activeElement);
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); efcLoyaCtxClose(); el.focus({ preventScroll: true }); }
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
.efc-lo-invacts { display: flex; gap: 8px; margin: 0 0 10px; }
.efc-lo-invacts .efc-act { min-height: 30px; }
.efc-lo-ammo { outline: 2px solid #1a6b5e; outline-offset: -2px; }
.efc-lo-ctx { position: fixed; z-index: 60; min-width: 180px; padding: 6px 0; background: rgba(12,14,12,.96); box-shadow: 0 8px 28px rgba(0,0,0,.55); }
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
.efc-op-slots > .efc-op-slot:is([data-op-key="head"], [data-op-key="face"], [data-op-key="armor"]) > b { grid-column: 1; grid-row: 2; align-self: end; }`;
  document.head.appendChild(st);
})();
