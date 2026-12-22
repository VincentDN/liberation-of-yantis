/* The public slice (title in shell.html's efc-slice meta): Quick raids on the Yantov districts and Simoun as a game of their own,
   with the island campaign hidden. A mode of the same build, never a fork: EFC_SLICE (90-efc-loya-bridge.js) is the switch, null in the
   normal game, and every difference is here or reads it. The slice keeps one rebel in 'loya-slice-v1', in the campaign save's shape
   (band.fighters), so the level-up screen, the carry squares and the operator screen work as they do on the campaign's band; a raid's XP
   is booked there at once, as no island page is there to take 'loya-result'. */
const EFC_SLICE_REBEL = 'rebel'; // shown as "Rebel" (efcLoyaFighter), level 1 at the start
const EFC_SLICE_TEXT = {
  raid: 'Play a quick solo raid with a free loadout. Any items you extract go to your stash, and every raid earns your rebel experience',
  kit: 'Everything you extract goes to your stash, and every raid earns your rebel experience.',
  range: 'Learn the ropes, try out all guns in the firing range, and talk to the developer, Kaiser Cat!',
};

/* Words of the campaign: a changelog entry with one of them is left out, whatever area it was filed under */
const EFC_SLICE_HIDE = new RegExp('campaign|island|\\bband\\b|\\bcamps?\\b|convoy|village|region|\\btowns?\\b|garrison|promot|recruit|volunteer|settlement|counter-attack|operation|roadblock'
  + '|\\boutpost|checkpoint|\\bscout|\\bwar\\b|\\bending\\b|\\bopening\\b|\\bintro\\b|this is yantis|\\ballies|allied|\\bally\\b|fallen|die for good|defen[cs]e|standard issue|\\bmood'
  + '|\\bfighters?\\b|Oros|Khorava|Marezha|Myrtia|Vrisi|Lykos|Elatos|Kastri|Fort Orion|river', 'i');

/* Maps of the slice: the Yantov districts (yantov: true on the MAPS entry, or a name that starts with Yantov) and Simoun */
function efcSliceMap(m) { return !!m && (m.id === 'simoun' || m.yantov === true || /^Yantov\b/.test(m.name || '')); }

/* The slice's save, repaired when missing or damaged. perks: the ranks bought. Version 1 (21 Dec 2026, a day without a perk screen) listed the
   free slow-mo rank as a bought one: dropped, so its points come back. */
function efcSliceSave() {
  const s = efcLoyaRead(EFC_SLICE.save), f = s && s.band && s.band.fighters && s.band.fighters[EFC_SLICE_REBEL];
  if (f && typeof f === 'object' && Number.isFinite(f.career)) {
    if (s.version !== 1) return s;
    s.version = 2; f.perks = []; efcLoyaWrite(EFC_SLICE.save, s);
    return s;
  }
  const fresh = { version: 2, band: { fighters: { [EFC_SLICE_REBEL]: { career: 0, perks: [], wounded: false } } } };
  efcLoyaWrite(EFC_SLICE.save, fresh);
  return fresh;
}
function efcSliceBook(id, xp) {
  if (id !== EFC_SLICE_REBEL || !(xp > 0)) return;
  const s = efcSliceSave(), f = s.band.fighters[id];
  f.career = Math.max(0, f.career) + xp;
  efcLoyaWrite(EFC_SLICE.save, s);
}

/* ---------- Perks: the island's rules (island/loya/perks.js, EFC_PERKS by build.py), spent on the operator screen ---------- */
/* What one rank does in the raid, from the raid's own numbers (91-efc-loya-raid.js, 25-efc-grid.js) */
const EFC_SLICE_PERK_TEXT = {
  steady: () => `${Math.round(EFC_LOYA_PERKS.recoil * 100)}% less recoil, ${Math.round(EFC_LOYA_PERKS.steady * 100)}% less sway.`,
  mule: () => `${EFC_CARRY.mule} more squares in the backpack.`,
  tough: () => `${100 + EFC_LOYA_PERKS.health} health instead of 100, and ${EFC_LOYA_PERKS.bleed} seconds more before you bleed out.`,
};
function efcSliceFighter() { return efcSliceSave().band.fighters[EFC_SLICE_REBEL]; }
/* Rows added to the operator screen's card */
function efcSliceCardRows() {
  const f = efcSliceFighter();
  return [['Experience', EFC_PERKS.xpLine(f)], ['Perk points', String(EFC_PERKS.perkPoints(f))]];
}
function efcSlicePerksHtml() {
  const f = efcSliceFighter();
  return Object.entries(EFC_PERKS.PERKS).map(([p, d]) => {
    const rank = EFC_PERKS.perkRank(f, p), full = rank >= d.ranks, can = EFC_PERKS.canTakePerk(f, p);
    const have = d.ranks > 1 ? `Rank ${rank} of ${d.ranks}` : full ? 'Taken' : '', cost = full ? '' : `${d.cost} point${d.cost > 1 ? 's' : ''}`;
    return `<button type="button" class="efc-lo-btn efc-lo-perk" data-lo="perk" data-perk="${p}" aria-disabled="${!can}"><b>${esc(d.name)}</b>`
      + `<span>${esc([have, cost].filter(Boolean).join(', '))}</span><small>${esc(EFC_SLICE_PERK_TEXT[p] ? EFC_SLICE_PERK_TEXT[p]() : d.text)}</small></button>`;
  }).join('');
}
/* Buys a rank and hands the new ranks to the rebel on the operator screen, so the next raid has them. False when it cannot be bought. */
function efcSlicePerkTake(rebel, p) {
  const s = efcSliceSave(), f = s.band.fighters[EFC_SLICE_REBEL];
  if (!EFC_PERKS.choosePerk(f, p)) return false;
  efcLoyaWrite(EFC_SLICE.save, s);
  if (rebel) rebel.perks = efcLoyaFighter(EFC_SLICE_REBEL, f).perks;
  return true;
}

if (EFC_SLICE) {
  efcSliceSave();
  EFC.cfg.raidMap = (MAPS.find((m) => m.ok && efcSliceMap(m)) || { id: 'simoun' }).id; // the first one offered
  EFC_LOYA_PLACES.range.line = EFC_SLICE_TEXT.range;
  for (const t of EFC_FOX_TALK.topics) t.a = t.a.map((l) => l.replace(/\bLoYa\b/g, EFC_SLICE.title)); // Kaiser Cat names the game the player sees
  // the changelog's campaign entries would give the campaign away
  for (const d of EFC_LOYA_CHANGELOG) d.items = d.items.filter((it) => it.area !== 'Campaign' && !EFC_SLICE_HIDE.test(it.title + ' ' + (it.detail || '')));
  for (let i = EFC_LOYA_CHANGELOG.length - 1; i >= 0; i--) if (!EFC_LOYA_CHANGELOG[i].items.length) EFC_LOYA_CHANGELOG.splice(i, 1); // no empty days
  const st = document.createElement('style');
  st.textContent = '#efcRdbgChip { display: none; }' // the range's animation debug button is ours, not the player's
    + '.efc-slice .efc-lo-perk { display: grid; grid-template-columns: 1fr auto; align-items: baseline; gap: 3px 14px; }'
    + '.efc-lo-perk span, .efc-lo-perk small { font: 500 clamp(13px, 1.65vh, 17px)/1.35 var(--display); color: rgba(242,238,227,.6); } .efc-lo-perk small { grid-column: 1 / -1; }'
    + '.efc-lo-perk[aria-disabled="true"] { cursor: default; } .efc-lo-perk[aria-disabled="true"] b { color: rgba(242,238,227,.32); }';
  document.head.appendChild(st);
  efcOn('ui:init', () => {
    document.title = EFC_SLICE.title;
    const c = $('efcMmCampaign'); c.classList.add('hidden'); c.tabIndex = -1;
    $('efcMmRaid').querySelector('span').lastChild.textContent = ' 20min) ' + EFC_SLICE_TEXT.raid;
    const g = document.querySelector('#efcMmRange span'); if (g) g.textContent = EFC_SLICE_TEXT.range;
  });
}
