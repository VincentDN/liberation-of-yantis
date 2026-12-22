/* The first raid teaches itself (docs/loya/GREATEST.md W25; the island's half is island/loya/first-hour.js). In a campaign that has not won
   yet, one short line at a time under the crosshair: stay low, search him, take his gun, the way out. Each goes when it is done, or by
   itself. Until the band has a stolen gun, the lines about the gun and the way out come back in the next raids too.
   While the operation's own objective is open ('loya:objective', { done }) the way out is not shown: leaving early wins nothing.
   Never in Quick raids, a defence, the opening or a campaign that is well under way. */
const EFC_FR = { on: false, first: false, step: '', t: 0, el: null, guns: null };
/* Partisan's weapon ids (island/band/troops.js GEAR), to know a gun in the campaign's ledger */
const EFC_FR_GUNS = new Set(['ak74', 'ak74m', 'ak15k', 'rpk', 'pkm', 'hunting', 'svd', 'mk14', 'smg', 'shotgun', 'rpg', 'atgm']);

/* What this campaign still has to learn: 'raid' (nothing won yet), 'gun' (no stolen gun yet), or '' */
function efcFirstRaidNeed(c) {
  if (!c || !c.record) return '';
  const won = Object.values(c.record).reduce((n, r) => n + ((r && r.won) | 0), 0);
  if (!won) return 'raid';
  const gun = (Array.isArray(c.ledger) ? c.ledger : []).some((e) => e && EFC_FR_GUNS.has(e.gear) && !/barter$|^the trader$/.test(e.from || ''));
  return won < 3 && !gun ? 'gun' : '';
}
function efcFirstRaidGuns() {
  const n = {};
  for (const it of (EFC.inv && efcCall('inv:all', EFC.inv)) || []) { const d = it && efcItemDef(it.id); if (d && d.kind === 'weapon') n[it.id] = (n[it.id] || 0) + 1; }
  return n;
}
function efcFirstRaidHasGun() { const now = efcFirstRaidGuns(), was = EFC_FR.guns || {}; return Object.keys(now).some((id) => now[id] > (was[id] || 0)); }
function efcFirstRaidSay(key, text) {
  let el = EFC_FR.el;
  if (!el) {
    if (!text || !$('hud')) return;
    el = EFC_FR.el = document.createElement('div'); el.id = 'efcFirstRaid'; el.className = 'efc-prompt'; el.setAttribute('aria-live', 'polite'); el.style.top = '74%'; $('hud').appendChild(el);
    const css = document.createElement('style'); css.textContent = 'body #hud.efc-raid.efc-hud-bodycam > #efcFirstRaid { visibility: visible; }'; document.head.appendChild(css);
  }
  const t = text ? `<span>${key ? `<b>${esc(key)}</b>` : ''}${esc(text)}</span>` : '';
  if (el.dataset.t !== t) { el.dataset.t = t; if (t) el.innerHTML = t; }
  el.classList.toggle('show', !!t);
}
function efcFirstRaidStep(step) { EFC_FR.step = step; EFC_FR.t = 0; }
/* The nearest way out that is open (else the first to open), and where it lies from where the player looks */
function efcFirstRaidExit() {
  const L = efcRaidExtracts(), open = L.filter((x) => x.open), x = (open.length ? open : L).sort((a, b) => (open.length ? a.d - b.d : a.openAt - b.openAt))[0];
  if (!x) return '';
  const p = PL.ent.pos, a = Math.abs(angDiff(PL.yaw, Math.atan2(-(x.x - p.x), -(x.z - p.z)))), left = angDiff(PL.yaw, Math.atan2(-(x.x - p.x), -(x.z - p.z))) > 0;
  const where = a < 0.5 ? 'ahead' : a > 2.4 ? 'behind you' : left ? 'to your left' : 'to your right';
  return `${x.name}, ${Math.round(x.d / 10) * 10} m ${where}${x.open ? '' : `, opens in ${fmtTime(x.openAt - efcRaidTime())}`}`;
}

efcOn('raid:begin', () => {
  const F = EFC_FR, op = EFC_LOYA_RAID.op; F.on = false; efcFirstRaidSay('', '');
  if (!op || op.quick || op.defend || EFC_SLICE || efcCall('intro:active') || MATCH.online) return;
  const need = efcFirstRaidNeed(efcLoyaRead(EFC_LOYA_KEYS.campaign)); if (!need) return;
  F.on = true; F.first = need === 'raid'; F.guns = efcFirstRaidGuns(); F.killed = false; efcFirstRaidStep(F.first ? 'brief' : 'fight');
});
efcOn('match:left', () => { EFC_FR.on = false; efcFirstRaidSay('', ''); });
efcOn('raid:over', () => { EFC_FR.on = false; efcFirstRaidSay('', ''); });
efcOn('died', (v) => { if (EFC_FR.on && v && !v.isPlayer && PL.ent && v.team !== PL.ent.team) EFC_FR.killed = true; });
efcOn('ui:panel', (on, kind, id) => {
  if (!EFC_FR.on || !on || kind !== 'loot') return;
  const c = (efcCall('world:list') || []).find((x) => x.id === id);
  if (c && c.kind === 'body' && EFC_FR.step === 'search') efcFirstRaidStep('gun');
});
efcOn('tick', (dt) => {
  const F = EFC_FR; if (!F.on || MATCH.state !== 'playing') return;
  F.t += dt;
  if (F.step !== 'brief' && F.step !== 'out' && efcFirstRaidHasGun()) efcFirstRaidStep('out');
  if (F.killed && (F.step === 'brief' || F.step === 'low' || F.step === 'fight')) efcFirstRaidStep('search');
  let key = '', text = '';
  if (F.step === 'brief') { if (F.t > 6) efcFirstRaidStep('low'); } // the operation's own line speaks first
  else if (F.step === 'low') {
    key = keyLabel(bindOf('crouchT')); text = 'Stay low. They have not seen you yet.';
    if (PL.ent.crouch || F.t > 12) efcFirstRaidStep('fight');
  } else if (F.step === 'search') { key = 'Hold ' + keyLabel(bindOf('knife')); text = 'Search the one who fell'; }
  else if (F.step === 'gun') { text = 'Take his gun home. The band needs it.'; if (F.t > 25) text = ''; }
  else if (F.step === 'out' && (efcCall('loya:objective') || { done: true }).done) { const x = efcFirstRaidExit(); if (x) text = `The gun is yours when you get out: ${x}`; }
  const quiet = !PL.ent.alive || PL.ent.efcDowned || EFC_UIR.panel || EFC_RAID.state !== 'live' || EFC_RAID.holdId;
  efcFirstRaidSay(quiet ? '' : key, quiet ? '' : text);
});
