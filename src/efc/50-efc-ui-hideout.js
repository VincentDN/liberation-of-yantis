/* Escape From Claudov UI: the Hideout screen. Left, the stash grouped by kind; right, the loadout (four slots, the bag, carried weight
   against the limit, total value). Every move goes through the ITEMS services (stash:toLoadout, stash:toStash, inv:equip) and the screen
   is drawn again from stash:get after each one. */
const EFC_HO = { note: '', filter: null };

function efcHoFilterMatch(id) {
  return !EFC_HO.filter || typeof efcSlotAccepts !== 'function' || efcSlotAccepts(EFC_HO.filter, id);
}
function efcHoFilterBar() {
  if (!EFC_HO.filter) return '';
  const entry = EFC_UI_SLOTS.find(([s]) => s === EFC_HO.filter);
  const label = entry ? entry[1] : EFC_HO.filter;
  return `<div class="efc-row efc-ho-filter" role="status"><span>Filtered: ${esc(label)}</span><button class="efc-act" type="button" data-act="clear-filter">Show all</button></div>`;
}
efcProvide('hideout:filter', (slot) => {
  EFC_HO.filter = slot && EFC_UI_SLOTS.some(([s]) => s === slot) ? slot : null;
  if (typeof UI !== 'undefined' && UI.screen === 'hideout') efcHoRender();
  return EFC_HO.filter;
});

function efcHoRender() {
  const root = $('scr-hideout'); if (!root) return;
  const mark = efcUiFocusMark(root), st = efcCall('stash:get');
  if (!st) {
    $('efcHoStash').innerHTML = '<p class="efc-none">The stash is not available.</p>';
    $('efcHoLoad').innerHTML = efcThumbInvHtml(null); $('efcHoTot').innerHTML = efcUiTotHtml(null);
  } else {
    // stash: grouped by kind, each row keeps its index in the stash list
    const items = (st.items || []).map((it, i) => ({ it, i, d: efcUiDef(it.id) })).filter((x) => efcHoFilterMatch(x.it.id));
    let h = efcHoFilterBar();
    for (const [kind, label] of EFC_UI_KINDS) {
      const g = items.filter((x) => (EFC_UI_KINDS.some((k) => k[0] === x.d.kind) ? x.d.kind : 'loot') === kind);
      if (!g.length) continue;
      g.sort((a, b) => String(a.d.name).localeCompare(String(b.d.name)));
      h += `<p class="efc-gh">${label}</p>` + g.map(({ it, i }) => efcThumbRow(it, {
        key: 'st-' + it.id + '-' + i, data: { stash: i }, acts: efcHoModActs(it),
        title: it.n > 1 ? 'Move to the loadout (Ctrl+click moves half)' : 'Move to the loadout',
      })).join('');
    }
    const emptyMsg = EFC_HO.filter ? '<p class="efc-none">No matching items in the stash.</p>' : '<p class="efc-none">The stash is empty.</p>';
    $('efcHoStash').innerHTML = items.length ? h : (efcHoFilterBar() + emptyMsg);
    const lo = st.loadout;
    $('efcHoLoad').innerHTML = efcThumbInvHtml(lo, {
      slotActs: (slot, it) => efcHoModActs(it),
      bagActs: (i, it) => (EFC_UI_EQUIP[efcUiDef(it.id).kind] ? [['equip', 'Equip']] : []),
    });
    $('efcHoTot').innerHTML = efcUiTotHtml(lo);
  }
  const equipped = st?.loadout.slots.primary || st?.loadout.slots.sidearm;
  const definition = equipped && (efcCall('weaponmods:definition', equipped) || WEAPONS[efcUiDef(equipped.id).weapon?.wkey]);
  efcOperatorPanel('efcOpHideout', definition, st?.loadout);
  efcOperatorStash();
  if (EFC_HO.filter) {
    const opStash = $('efcOpStash');
    if (opStash) {
      opStash.insertAdjacentHTML('afterbegin', efcHoFilterBar());
      for (const el of opStash.querySelectorAll('.efc-op-item')) el.hidden = !efcHoFilterMatch(el.dataset.efcId);
    }
  }
  efcOperatorEquipment('efcOpHideoutGrids', st?.loadout);
  $('efcHoNote').textContent = EFC_HO.note;
  $('efcHoGo').textContent = efcHoOp()?.loadout ? 'Done' : 'Start raid';
  const first = root.querySelector('[data-lo-inv="sort"]') || root.querySelector('#efcHoGo') || root.querySelector('[data-back]');
  if (first) first.dataset.focus = ''; // where uiGo puts the focus on arrival (src/09e-menus.js)
  efcUiFocusBack(root, mark);
}
function efcHoModActs(item) {
  return efcCall('weaponmods:slots', item)?.length ? [['bench', 'Workbench']] : [];
}
function efcHoMove(fn) {
  const ok = fn();
  EFC_HO.note = ok === false ? 'That did not fit. Check the carry limit or free the slot first.' : '';
  efcHoRender();
  return ok !== false;
}
function efcHoClick(e) {
  const b = e.target.closest && e.target.closest('button'); if (!b || b.disabled) return;
  const ds = b.dataset;
  if (ds.act === 'clear-filter') {
    EFC_HO.filter = null;
    efcHoRender();
  } else if (ds.act === 'bench') {
    efcCall('weaponmods:open', ds.stash !== undefined ? +ds.stash : ds.slot);
  } else if (ds.act === 'equip') {
    const i = +ds.bag;
    efcHoMove(() => {
      if (efcHas('stash:equip')) return efcCall('stash:equip', i);
      const st = efcCall('stash:get'); if (!st) return false;
      const r = efcCall('inv:equip', st.loadout, i);
      if (efcHas('stash:save')) efcCall('stash:save');
      return r;
    });
  } else if (ds.slot !== undefined) efcHoMove(() => efcCall('stash:toStash', ds.slot));
  else if (ds.stash !== undefined || ds.bag !== undefined) {
    const fromStash = ds.stash !== undefined, i = +(ds.stash ?? ds.bag);
    const state = e.ctrlKey ? efcCall('stash:get') : null;
    const item = fromStash ? state?.items[i] : state?.loadout.bag[i];
    const count = e.ctrlKey ? Math.floor((item?.n || 0) / 2) : undefined;
    efcHoMove(() => efcCall(fromStash ? 'stash:toLoadout' : 'stash:toStash', i, count));
  }
}

efcOn('ui:screen', (name, fresh) => {
  if (name === 'hideout') { if (fresh) EFC_HO.note = ''; efcHoRender(); }
  else if (EFC_HO.filter) EFC_HO.filter = null;
});
/* Opened from a campaign operation (Edit loadout on the operator screen), the button at the bottom goes on with that operation: it never opens
   the Quick raid screen (U61, Vincent 30 Dec 2026). Looks and loadout only (op.loadout): back to the operator screen, there is no raid to start. */
const efcHoOp = () => (typeof efcLoyaCampaignOp === 'function' ? efcLoyaCampaignOp() : null);
function efcHoGo() {
  const op = efcHoOp();
  if (!op) uiGo('raid');
  else if (op.loadout || typeof efcLoyaOpReady !== 'function' || EFC_LOYA_OP.op !== op) uiGo('loyaop');
  else efcLoyaOpReady();
}
efcOn('ui:init', () => {
  $('scr-hideout').addEventListener('click', efcHoClick);
  $('efcHoGo').addEventListener('click', efcHoGo);
});
for (const ev of ['inv:changed', 'stash:changed']) efcOn(ev, () => { if (typeof UI !== 'undefined' && UI.screen === 'hideout' && MATCH.state === 'menu') efcHoRender(); });
