/* Hideout workbench. The iframe renders a draft; the game alone settles the stash transaction. */
const EFC_BENCH = { dialog: null, session: null, live: false };
function efcBenchOption(value, label) {
  const opt = document.createElement('option');
  opt.value = value;
  opt.textContent = label;
  return opt;
}
/* The gun's numbers in words, one for everything a part can change (test-loya-bench-numbers.mjs holds them against real shots) */
function efcBenchLine(def) {
  const ten = (v) => Math.round(v * 10000) / 10;
  return [
    def.mag + ' rounds', 'Damage ' + Math.round(def.dmg[0]), 'Full damage to ' + Math.round(def.range[0]) + ' m', Math.round(def.rpm / 10) * 10 + ' rpm', 'Aim ' + Math.round(def.adsTime * 1000) + ' ms',
    def.reload ? 'Reload ' + def.reload.toFixed(2) + ' s' : '', 'Spread ' + Math.round(def.spread[1] * 1e5) / 100 + ' aimed, ' + ten(def.spread[0]) + ' from the hip',
    'Recoil ' + ten(def.recoil.v) + ' up, ' + ten(def.recoil.h) + ' sideways', def.bipod ? 'Bipod: half the recoil crouched and still' : '', 'Moving speed ' + Math.round(def.move * 100) + ' %',
    def.silent ? 'Suppressed sound' : 'Standard sound',
  ].filter(Boolean).join(' · ');
}
/* slot: the one that just changed, so its part glides into place on the 3D bench */
function efcBenchPreview(slot) {
  const { dialog, session } = EFC_BENCH;
  if (!session) return;
  const def = efcCall('weaponmods:definition', { ...session.item, mods: efcBenchMods(session) });
  dialog.querySelector('.efc-bench-stats').textContent = def ? efcBenchLine(def) : '';
  const parts = Object.fromEntries(session.parts.map(id => {
    const d = efcUiDef(id);
    const slot = d.part.bench === 'peq15' || d.part.bench === 'peq2' ? 'laser' :
      d.part.bench === 'scout' ? 'light' : efcCall('weaponmods:fit', session.item, id);
    return [slot, d.part.bench];
  }));
  const frame = dialog.querySelector('iframe');
  if (frame && location.protocol !== 'file:') {
    frame.contentWindow?.postMessage({ type: 'efc:bench-preview', parts, finish: session.finish }, location.origin);
  } else if (def && EFC_BENCH.live) efcCall('bench3d:show', def.key, slot); // the 3D bench (50b-efc-loya-bench3d.js)
  else if (def && (EFC_EXT_WEAPON_MODELS.has(def.id) || def.id === 'stg44' || EFC_LOYA_MOD_GUNS.includes(def.id))) {
    const image = dialog.querySelector('.efc-bench-stage img');
    const url = efcCall('thumb:weaponVariant', session.item.id, def.key);
    if (image && url) image.src = url;
  }
}
function efcBenchMods(session) { return { parts: session.parts, finish: session.finish, pos: session.pos, paint: session.paint }; }
function efcBenchPart(slot) {
  const { session } = EFC_BENCH;
  return session.parts.find(id => efcCall('weaponmods:fit', session.item, id) === slot);
}
/* The colors of guns with furniture to paint (18gb): a swatch and a name each. The factory one follows the barrel in the build. */
function efcBenchPaints() {
  const { dialog, session } = EFC_BENCH, paints = efcCall('weaponmods:paintOptions', session.item, session.parts, true);
  dialog.querySelector('.efc-bench-paint-row').hidden = !paints;
  dialog.querySelector('.efc-bench-paint').replaceChildren(...Object.entries(paints || {}).map(([id, [label, color]]) => {
    const row = document.createElement('label'), radio = document.createElement('input'), swatch = document.createElement('span');
    Object.assign(radio, { type: 'radio', name: 'efcBenchPaint', value: id, checked: id === session.paint });
    swatch.className = 'efc-bench-swatch'; swatch.style.background = color;
    row.append(radio, swatch, label);
    return row;
  }));
}
/* One row per slot: its parts, and for a part on a rail the -10 / +10 slider (Partisan's stepper; positions: 18h-efc-loya-rails.js) */
function efcBenchOptions() {
  const { dialog, session } = EFC_BENCH;
  let bare = false; // a slot with nothing to fit: the line under the list says where parts come from
  dialog.querySelector('.efc-bench-slots').replaceChildren(...(efcCall('weaponmods:slots', session.item) || []).map(({ slot, label }) => {
    const row = document.createElement('div');
    row.className = 'efc-bench-slot';
    row.dataset.benchSlot = slot;
    const name = document.createElement('label');
    name.textContent = label;
    name.htmlFor = 'efcBenchSlot-' + slot;
    const select = document.createElement('select');
    select.id = name.htmlFor;
    select.dataset.partSlot = slot;
    const fits = [...session.available].filter(id => efcCall('weaponmods:fit', session.item, id) === slot);
    select.append(efcBenchOption('', fits.length ? 'As it came' : 'As it came (no other part in your stash)'));
    for (const id of fits) select.append(efcBenchOption(id, efcUiDef(id).name));
    bare = bare || !fits.length;
    select.value = efcBenchPart(slot) || '';
    select.addEventListener('focus', () => efcBenchLook(slot));
    select.addEventListener('change', () => efcBenchFit(slot, select));
    row.append(name, select);
    const rail = efcBenchRail(slot, label);
    if (rail) row.append(rail);
    return row;
  }));
  dialog.querySelector('.efc-bench-find').hidden = !bare;
  efcBenchPaints();
}
/* The camera goes to a slot once, not again on every focus of the same row */
function efcBenchLook(slot) {
  if (EFC_BENCH.live && EFC_B3.slot !== slot) efcCall('bench3d:focus', slot);
}
function efcBenchSay(text) { EFC_BENCH.dialog.querySelector('[role=status]').textContent = text; }
function efcBenchFit(slot, select) {
  const { dialog, session } = EFC_BENCH, old = efcBenchPart(slot);
  const draft = session.parts.filter(id => id !== old);
  if (select.value) draft.push(select.value);
  const normalized = efcCall('weaponmods:normalize', session.item, { parts: draft, finish: session.finish, pos: session.pos });
  if ((normalized?.parts.length || 0) !== draft.length) {
    select.value = old || '';
    efcBenchSay('This build has reached its attachment limit.');
    return;
  }
  session.parts = draft;
  session.pos = { ...normalized?.pos }; // a shorter rail or a bigger magazine may bring a part back in
  if (select.value !== (old || '')) efcEmit('ui:inventory-gesture', select.value ? 'mount' : 'unmount', session.item);
  efcBenchSay('');
  efcBenchLook(slot);
  efcBenchPreview(slot);
  efcBenchOptions();
  dialog.querySelector('[data-part-slot="' + slot + '"]').focus();
}
function efcBenchTravel(slot) {
  const { session } = EFC_BENCH;
  return session ? efcCall('weaponmods:travel', session.item, slot, session.parts) : null;
}
function efcBenchRail(slot, label) {
  const travel = efcBenchTravel(slot);
  if (!travel) return null;
  const [min, max] = travel, box = document.createElement('div');
  box.className = 'efc-bench-rail';
  const button = (text, way, delta) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'efc-bench-step'; b.textContent = text; b.dataset.railStep = delta;
    b.setAttribute('aria-label', 'Move ' + label.toLowerCase() + ' 10 mm ' + way);
    b.addEventListener('click', () => efcBenchSlide(slot, (EFC_BENCH.session.pos[slot] || 0) + delta));
    return b;
  };
  const range = document.createElement('input');
  Object.assign(range, { type: 'range', min, max, step: EFC_RAIL_STEP });
  range.dataset.railSlot = slot;
  range.setAttribute('aria-label', label + ' position on the rail, millimetres towards the muzzle');
  range.addEventListener('input', () => efcBenchSlide(slot, +range.value));
  const out = document.createElement('output');
  box.append(button('\u221210', 'back', -EFC_RAIL_STEP), range, button('+10', 'forward', EFC_RAIL_STEP), out);
  efcBenchRailShow(box, EFC_BENCH.session.pos[slot] || 0);
  return box;
}
function efcBenchRailShow(box, mm) {
  const range = box.querySelector('input'), [back, forward] = box.querySelectorAll('button');
  range.value = mm;
  const text = (mm > 0 ? '+' : mm < 0 ? '\u2212' : '') + Math.abs(mm) + ' mm';
  range.setAttribute('aria-valuetext', text);
  box.querySelector('output').textContent = text;
  back.setAttribute('aria-disabled', mm <= +range.min); forward.setAttribute('aria-disabled', mm >= +range.max); // not disabled: the focus stays
}
/* A part along its rail, from the slider, its buttons or a drag on the gun */
function efcBenchSlide(slot, mm) {
  const { dialog, session } = EFC_BENCH, travel = efcBenchTravel(slot);
  if (!travel) return;
  mm = clamp(mm, travel[0], travel[1]);
  if (mm === (session.pos[slot] || 0)) return;
  session.pos = { ...session.pos, [slot]: mm };
  if (!mm) delete session.pos[slot];
  efcBenchLook(slot);
  efcEmit('workbench:turn-foley', 'click', 0.8);
  efcBenchRailShow(dialog.querySelector('[data-bench-slot="' + slot + '"] .efc-bench-rail'), mm);
  efcBenchPreview(slot);
}
/* A part clicked on the 3D bench: its slot's row takes the focus, briefly marked */
function efcBenchPick(slot) {
  const select = EFC_BENCH.dialog?.querySelector('[data-part-slot="' + slot + '"]');
  if (!select) return;
  select.focus();
  const row = select.closest('.efc-bench-slot');
  row.classList.remove('efc-bench-picked'); void row.offsetWidth; row.classList.add('efc-bench-picked');
}
/* Closing with changes that are not saved: said once, the second time closes. True while it holds the bench open. */
const efcBenchDraft = (s) => JSON.stringify([s.parts.slice().sort(), s.finish, Object.entries(s.pos).sort(), s.paint]);
function efcBenchAsk() {
  const { session, dialog } = EFC_BENCH;
  if (!session || session.asked === efcBenchDraft(session) || session.start === efcBenchDraft(session)) return false;
  session.asked = efcBenchDraft(session);
  efcBenchSay('This build is not saved. Save it, or close again to leave the gun as it was.');
  dialog.querySelector('.efc-bench-save').focus();
  return true;
}
function efcBenchDialog() {
  if (EFC_BENCH.dialog) return EFC_BENCH.dialog;
  const dialog = document.createElement('dialog');
  dialog.className = 'efc-bench';
  dialog.setAttribute('aria-labelledby', 'efcBenchTitle');
  dialog.innerHTML = '<header><h2 id="efcBenchTitle">Workbench</h2><button type="button" class="btn efc-bench-close">Close</button></header>' +
    '<div class="efc-bench-content"><div class="efc-bench-stage"></div><section class="efc-bench-controls"><div class="efc-bench-options"><div class="efc-bench-slots"></div>' +
    '<label>Finish<select class="efc-bench-finish"></select></label><fieldset class="efc-bench-paint-row"><legend>Color</legend><div class="efc-bench-paint"></div></fieldset>' +
    '<p class="efc-bench-find" hidden>You find parts in raids, in crates and on the enemy. Carry them out and they show up here.</p></div>' +
    '<p class="efc-bench-stats" aria-live="polite"></p><p role="status"></p><button type="button" class="btn primary efc-bench-save">Save build</button></section></div>';
  const style = document.createElement('style');
  style.textContent = `
.efc-bench { position:fixed;inset:0;margin:0;width:100%;height:100%;max-width:none;max-height:none;overflow:hidden;
  color:var(--paper);background:linear-gradient(var(--panel-2),var(--panel-2)) #0d0f0a;border:0;padding:clamp(12px,1.8vw,36px); }
.efc-bench[open] { display:grid;grid-template-rows:auto minmax(0,1fr);gap:clamp(10px,1.2vw,24px); }
.efc-bench::backdrop { background:rgba(5,7,5,.88); }
.efc-bench header { display:flex;align-items:center;justify-content:space-between;gap:12px; }
.efc-bench h2 { margin:0;font-family:var(--display);font-size:clamp(24px,2.3vw,44px);font-weight:600; }
.efc-bench-content { display:grid;grid-template-columns:minmax(0,1fr) clamp(230px,28vw,480px);gap:clamp(10px,1.2vw,24px);min-height:0; }
.efc-bench-stage { position:relative;min-width:0;min-height:0;background:linear-gradient(#1d232b 0%,#0c0f13 40%,#06080b 54%,#06080b 100%); }
.efc-bench-stage:focus-visible { outline:2px solid var(--acc);outline-offset:-2px; }
.efc-bench-stage .efc-b3-canvas { position:absolute;inset:0;display:block;width:100%;height:100%;touch-action:none;cursor:grab; }
.efc-b3-cap { position:absolute;left:clamp(10px,1.2vw,22px);bottom:clamp(8px,1vw,18px);margin:0;pointer-events:none;
  font-family:var(--display);font-size:clamp(14px,1.1vw,22px);letter-spacing:.08em;text-transform:uppercase;color:rgba(237,240,245,.72); }
.efc-b3-whole { position:absolute;right:clamp(10px,1.2vw,22px);bottom:clamp(8px,1vw,18px); }
.efc-b3-whole[hidden] { display:none; }
.efc-bench-slot { display:grid;gap:4px;margin:0 0 10px; }
.efc-bench-slot label { margin:0; }
.efc-bench-rail { display:grid;grid-template-columns:auto minmax(0,1fr) auto 4.4em;align-items:center;gap:8px; }
.efc-bench-step { min-width:3em;padding:5px 8px;color:var(--paper);background:var(--panel);border:1px solid var(--line-2);font:inherit;cursor:pointer; }
.efc-bench-step:hover,.efc-bench-step:focus-visible { border-color:var(--paper); }
.efc-bench-step[aria-disabled=true] { opacity:.4;cursor:default;border-color:var(--line-2); }
.efc-bench-rail input { width:100%;min-width:0;margin:0;accent-color:var(--paper); }
.efc-bench-rail output { text-align:right;font-variant-numeric:tabular-nums; }
.efc-bench .efc-bench-picked { animation:efcBenchPicked 1.1s ease-out; }
@keyframes efcBenchPicked { from { background:rgba(255,255,255,.10); } to { background:transparent; } }
@media (prefers-reduced-motion: reduce) { .efc-bench .efc-bench-picked { animation:none;background:rgba(255,255,255,.06); } }
.efc-bench-stage :is(iframe,img) { position:absolute;inset:0;display:block;width:100%;height:100%;border:0; }
.efc-bench-stage img { object-fit:contain; }
.efc-bench-controls { display:flex;flex-direction:column;align-items:flex-start;gap:10px;min-height:0; }
.efc-bench-options { width:100%;flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain; }
.efc-bench label { display:grid;gap:4px;margin:0 0 10px; }
.efc-bench label[hidden] { display:none; }
.efc-bench select { min-width:0;padding:8px;color:var(--paper);background:var(--panel);border:1px solid var(--line-2);font:inherit; }
.efc-bench-paint-row { min-width:0;margin:0 0 10px;padding:0;border:0; } .efc-bench-paint-row[hidden] { display:none; }
.efc-bench-paint-row legend { margin:0 0 4px;padding:0; }
.efc-bench-paint { display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,10.5em),1fr));gap:4px; }
.efc-bench .efc-bench-paint label { position:relative;display:flex;align-items:center;gap:8px;min-width:0;margin:0;padding:6px 8px;background:var(--panel);border:1px solid var(--line-2);cursor:pointer; }
.efc-bench .efc-bench-paint label:hover,.efc-bench .efc-bench-paint label:has(:checked) { border-color:var(--paper); }
.efc-bench .efc-bench-paint label:has(:focus-visible) { outline:2px solid var(--acc);outline-offset:1px; }
.efc-bench-paint input { position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer; }
.efc-bench-swatch { flex:none;width:1.35em;height:1.35em;border:1px solid rgba(242,238,227,.5); }
.efc-bench-find { margin:0 0 10px;color:rgba(242,238,227,.62); } .efc-bench-find[hidden] { display:none; }
.efc-bench [role=status] { color:var(--acc);margin:0; }
.efc-bench [role=status]:empty { display:none; }
@media (max-width: 700px) {
  .efc-bench-content { grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(125px,1fr) minmax(0,1fr); }
}
`;
  document.head.append(style);
  document.body.append(dialog);
  EFC_BENCH.dialog = dialog;
  dialog.querySelector('.efc-bench-close').addEventListener('click', () => { if (!efcBenchAsk()) dialog.close(); });
  dialog.addEventListener('cancel', (e) => { if (efcBenchAsk()) e.preventDefault(); }); // Escape
  for (const type of ['keydown', 'keyup']) dialog.addEventListener(type, (e) => { if (EFC_BENCH.session?.range) e.stopPropagation(); }); // not to the game
  dialog.querySelector('.efc-bench-save').addEventListener('click', () => {
    const session = EFC_BENCH.session;
    if (session.save(session.parts, session.finish, session.pos, session.paint)) dialog.close();
    else dialog.querySelector('[role=status]').textContent = 'The build could not be saved. Close and reopen the workbench to refresh your stash.';
  });
  dialog.querySelector('.efc-bench-finish').addEventListener('change', event => {
    EFC_BENCH.session.finish = event.target.value;
    efcBenchPreview();
  });
  dialog.querySelector('.efc-bench-paint').addEventListener('change', event => {
    EFC_BENCH.session.paint = event.target.value;
    efcBenchPreview();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    const range = EFC_BENCH.session?.range;
    EFC_BENCH.session = null;
    if (range) efcBenchRangeClosed();
    if (EFC_BENCH.live) efcCall('bench3d:stop');
    EFC_BENCH.live = false;
    dialog.querySelector('.efc-bench-stage').replaceChildren();
  });
  window.addEventListener('message', event => {
    if (!dialog.open || event.origin !== location.origin || event.data?.type !== 'efc:bench-foley') return;
    const frame = dialog.querySelector('.efc-bench-stage iframe');
    if (frame?.contentWindow !== event.source) return;
    const { cue, intensity } = event.data;
    if ((cue === 'handle' || cue === 'hit') && Number.isFinite(intensity)) efcEmit('workbench:turn-foley', cue, clamp(intensity, 0, 1));
  });
  return dialog;
}
function efcBenchOpen(where) {
  if (typeof MATCH === 'undefined' || MATCH.state !== 'menu' || UI.screen !== 'hideout') return false;
  const stash = efcCall('stash:get');
  const item = Number.isInteger(where) ? stash?.items[where] : stash?.loadout.slots[where];
  if (!efcCall('weaponmods:slots', item)?.length) return false;
  const dialog = efcBenchDialog();
  if (dialog.open) return false;
  const mods = item.mods || { parts: [], finish: 'stock' }, expected = JSON.stringify(item);
  const available = new Set([...mods.parts, ...stash.items.filter(it => !it.free && efcCall('weaponmods:fit', item, it.id)).map(it => it.id)]);
  EFC_BENCH.session = { where, expected, item, parts: mods.parts.slice(), finish: mods.finish, pos: { ...mods.pos }, paint: mods.paint || '', available,
    save: (parts, finish, pos, paint) => efcCall('weaponmods:save', where, expected, parts, finish, pos, paint) };
  efcBenchShow(dialog, item);
  return true;
}
/* The dialog for the session's weapon: title, finishes, the stage, one row per slot, the numbers */
function efcBenchShow(dialog, item) {
  const def = efcUiDef(item.id), session = EFC_BENCH.session, available = session.available;
  session.start = efcBenchDraft(session);
  dialog.querySelector('h2').innerHTML = efcItemTitleHtml(item) + ' workbench';
  dialog.querySelector('[role=status]').textContent = '';
  const finish = dialog.querySelector('.efc-bench-finish');
  finish.replaceChildren(...Object.entries(efcCall('weaponmods:finishOptions')).map(([id, label]) => efcBenchOption(id, label)));
  finish.value = session.finish;
  const stage = dialog.querySelector('.efc-bench-stage');
  EFC_BENCH.live = false;
  const useRaidPreview = !EFC_EXT.benchPreview || def.weapon.wkey === 'stg44' || EFC_LOYA_MOD_GUNS.includes(def.weapon.wkey) || EFC_EXT_WEAPON_MODELS.has(def.weapon.wkey) || [...available].some(id => ATT[efcUiDef(id).part.key]?.extPart);
  if (location.protocol !== 'file:' && !useRaidPreview) {
    const frame = document.createElement('iframe');
    frame.title = efcItemTitle(item) + ' workbench preview';
    frame.addEventListener('load', () => efcBenchPreview());
    frame.src = EFC_EXT.benchPreview + '?model=' + def.weapon.wkey;
    stage.replaceChildren(frame);
  } else if (efcCall('bench3d:mount', stage, { slots: () => (efcCall('weaponmods:slots', session.item) || []).map(r => r.slot), pick: efcBenchPick,
    label: slot => (efcCall('weaponmods:slots', session.item) || []).find(r => r.slot === slot)?.label || '',
    travel: efcBenchTravel, pos: slot => session.pos[slot] || 0, slide: efcBenchSlide })) EFC_BENCH.live = true;
  else stage.innerHTML = efcThumbImg(efcThumbId(item), def.kind, 'big');
  efcBenchOptions();
  efcBenchPreview();
  dialog.showModal();
  efcEmit('workbench:open');
}
efcProvide('weaponmods:open', efcBenchOpen);

/* The range workbench (66-efc-range-workbench.js, owner 8 Dec 2026): the same screen for the moddable gun in hand (pistols, SMGs and
   shotguns too; a fresh AK off the table if there is none), every part that fits it to hand, saved straight onto the weapon with a full magazine. The match keeps running
   behind it: the cursor is freed without a pause, and movement keys are held off while it is open. */
function efcBenchRangeGun(item) { // LoYa: the workbench guns (18i); wkey or null
  const wkey = item ? item.id.replace(/^w_/, '') : null;
  return EFC_LOYA_MOD_GUNS.includes(wkey) && !item.free ? wkey : null;
}
/* The slot whose gun is worked on: the one in hand, else the first with a moddable gun (a rifle before a pistol); null if there is none */
function efcBenchRangeSlot() {
  const slots = EFC.inv?.slots || {}, held = PL.ent.arms ? curW()?.def.id : null;
  const open = ['primary', 'sidearm'].filter((s) => efcBenchRangeGun(slots[s]));
  return open.find((s) => slots[s].id === 'w_' + held) || open[0] || null;
}
function efcBenchOpenRange() {
  if (typeof EFC_RANGE === 'undefined' || !EFC_RANGE.active || !EFC.inv || MATCH.state !== 'playing') return false;
  if (!efcBenchRangeSlot() && !efcRangeTake('ak47')) return false;
  const dialog = efcBenchDialog();
  if (dialog.open) return false;
  const slot = efcBenchRangeSlot(), item = EFC.inv.slots[slot], mods = item.mods || { parts: [], finish: 'stock' };
  EFC_BENCH.session = { item, parts: mods.parts.slice(), finish: mods.finish, pos: { ...mods.pos }, paint: mods.paint || '', range: true, slot,
    available: new Set((efcCall('weaponmods:parts') || []).map(d => d.id)), save: efcBenchRangeSave };
  for (const k in KEYS) KEYS[k] = false;
  PL.held = false; PL.queued = false; PL.adsWant = false;
  // an open overlay, so losing the pointer lock is not a pause (50-efc-ui-raid.js); a hidden marker, as the .efc-ov look would squash the dialog
  if (!EFC_BENCH.mark) { EFC_BENCH.mark = document.createElement('div'); EFC_BENCH.mark.className = 'efc-ov efc-bench-mark'; EFC_BENCH.mark.style.display = 'none'; }
  document.body.append(EFC_BENCH.mark);
  if (document.pointerLockElement) document.exitPointerLock();
  efcBenchShow(dialog, item);
  return true;
}
function efcBenchRangeSave(parts, finish, pos, paint) {
  const inv = EFC.inv, slot = EFC_BENCH.session?.slot || efcBenchRangeSlot(), weapon = inv?.slots[slot];
  const wkey = efcBenchRangeGun(weapon);
  if (!wkey) return false;
  const changed = efcModApply(weapon, parts, finish, pos, paint);
  if (!changed) return false;
  changed.mag = efcModDef(changed).mag;
  inv.slots[slot] = changed;
  efcEmit('inv:changed');
  const i = PL.ent.arms.slots.findIndex((s) => s.def.id === wkey);
  if (i >= 0 && PL.ent.arms.cur !== i) switchWeapon(i);
  efcRangeAmmo();
  efcRBenchShow(efcModDef(changed).key);
  return true;
}
function efcBenchRangeClosed() {
  EFC_BENCH.mark?.remove();
  for (const k in KEYS) KEYS[k] = false;
  if (MATCH.state === 'playing' && PL.ent.alive) requestLock();
}
efcProvide('weaponmods:openRange', efcBenchOpenRange);
/* keys typed in the range bench stay in it: the game's own key handlers (movement, Escape to the pause menu) never see them */
for (const type of ['keydown', 'keyup']) addEventListener(type, (e) => {
  if (EFC_BENCH.session?.range && EFC_BENCH.dialog?.open && e.code !== 'Escape') { for (const k in KEYS) KEYS[k] = false; }
}, false);
