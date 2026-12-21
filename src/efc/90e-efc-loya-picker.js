/* The Quick raid district picker: the Raid screen's Map page as cards, one per map on offer, with a still of the map, its name, a line on what
   it is and the raid's length. Only the look and the order are here: which maps are offered is efcUiRaidable's (50-efc-ui-menu.js; the slice's
   rule is efcSliceMap, 90d), names and lines are the MAPS entries'. A new map shows up by itself, after the ones listed in EFC_PICKER_ORDER. */
const EFC_PICKER_ORDER = ['embruns', 'meltem', 'floreal', 'givre', 'lotissement', 'tephra', 'simoun', 'sable', 'claudov']; // the Yantov districts first
/* Small stills, assets/loya/maps (tools/dev/loya/map-stills.mjs); a map without one shows its full menu picture */
const EFC_PICKER_STILLS = /*__LOYA_STILLS__*/ {};

function efcPickerRank(id) { const i = EFC_PICKER_ORDER.indexOf(id); return i < 0 ? EFC_PICKER_ORDER.length : i; }
function efcPickerRows() {
  const pick = (id) => { EFC_UI.map = id; sfxUi('click'); lmPop(EFC_UI.raidL); };
  return mapCards(efcUiRaidMap().id, pick).filter((r) => efcUiRaidable(r.key)).sort((a, b) => efcPickerRank(a.key) - efcPickerRank(b.key)).map((r) => {
    const m = mapById(r.key), card = lmCard(null, Object.assign(r, { art: EFC_PICKER_STILLS[r.key] || r.art, tag: m.tag, badge: '' }));
    const t = document.createElement('span'); t.className = 'efc-pk-t'; t.textContent = `${EFC.cfg.raidMinutes} min raid`;
    card.querySelector('.mtx').appendChild(t);
    return Object.assign({}, r, { k: 'node', node: card }); // key and label stay on the row, the card itself keeps its own for clicks and focus
  });
}
EFC_RAID_PAGES.map = () => ({ head: 'Choose where to raid', grid: true, cls: 'efc-picker', rows: efcPickerRows() });

{
  const st = document.createElement('style');
  st.textContent = `
#efcRaidPanel { border-left: 1px solid var(--line); }
#efcRaidPanel .lp-head .lbl { font-size: 20px; letter-spacing: .01em; text-transform: none; color: var(--paper); }
.efc-picker.lp-body.maps { grid-template-columns: repeat(auto-fill, minmax(min(200px, 100%), 1fr)); gap: 14px; }
.efc-picker .mapcard { background: rgba(255,255,255,.035); border-color: transparent; }
.efc-picker .mapcard::before, .efc-picker .mapcard::after { display: none; }
.efc-picker .mapcard .mapart { position: static; height: auto; aspect-ratio: 16 / 9; }
.efc-picker .mapcard .mtx { position: relative; display: block; padding: 9px 12px 11px; }
.efc-picker .mapcard .mt, .efc-picker .mapcard .mg { padding: 0; text-shadow: none; }
.efc-picker .mapcard .mt { white-space: normal; font-size: 18px; letter-spacing: .01em; }
.efc-picker .mapcard .mg { margin-top: 3px; font-size: 15px; }
.efc-pk-t { display: block; font-size: 15px; line-height: 1.25; color: var(--dim); }
.efc-picker .mapcard .mtx::after { content: ""; position: absolute; right: 12px; bottom: 16px; width: 8px; height: 8px; border-radius: 50%; background: #1a6b5e; opacity: 0; }
.efc-picker .mapcard.on .mtx::after { opacity: 1; }
.efc-picker .mapcard.on { border-color: var(--line-2); box-shadow: none; background: rgba(255,255,255,.09); }
.efc-picker .mapcard:focus, .efc-picker .mapcard.on:focus { border-color: var(--paper); box-shadow: 0 0 0 1px var(--paper); }
@media (min-width: 1700px) and (min-height: 900px) { .efc-picker.lp-body.maps { grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); } .efc-picker .mapcard .mt { font-size: 21px; } .efc-picker .mapcard .mg, .efc-pk-t { font-size: 17px; } }
@media (min-width: 2200px) and (min-height: 1200px) { .efc-picker.lp-body.maps { grid-template-columns: repeat(auto-fill, minmax(clamp(340px, 17vw, 600px), 1fr)); gap: 20px; } .efc-picker .mapcard .mt { font-size: 26px; } .efc-picker .mapcard .mg, .efc-pk-t { font-size: 20px; } }`;
  document.head.appendChild(st);
}
