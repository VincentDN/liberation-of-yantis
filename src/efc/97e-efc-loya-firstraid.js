/* The first raid teaches itself (docs/loya/GREATEST.md W25; the island's half is island/loya/first-hour.js). In a campaign that has not won
   yet, one short line at a time under the crosshair: stay low, search him, take his gun, the way out. Each goes when it is done, or by
   itself. Until the band has a stolen gun, the lines about the gun and the way out come back in the next raids too.
   While the operation's own objective is open ('loya:objective', { done }) the way out is not shown: leaving early wins nothing.
   And one certainty: until the band has promoted somebody, the first Warden to fall at the Oros roadblock wears a vest, which the first
   promotion needs (EFC_FR.VEST_AT = '' turns it off). And since most of them carry a plain AKMS (40j, 1 Jan 2027), until then the leader of the
   post the raid is about has a Railed AKMS in every raid, which that promotion asks for too.
   Never in Quick raids, a defence, a walk unarmed (99d: staying low is what gives a scout away), the opening or a campaign that is well under way. */
const EFC_FR = { on: false, first: false, step: '', t: 0, el: null, guns: null, vest: false, exit: '', side: '', sideAt: 0, VEST_AT: 'oros-roadblock' };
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
/* Whether this operation owes the band its first vest: at the roadblock, with none in the stash and everyone still what they started as */
function efcFirstRaidVest(c) { return !!c && !!c.deployment && c.deployment.source === EFC_FR.VEST_AT && !(c.stash && c.stash.vest > 0) && efcFirstRaidNobody(c); }
/* Nobody has been promoted yet */
function efcFirstRaidNobody(c) {
  const start = { mila: 'marksman', dragan: 'machinegunner' }; // as in island/convoy/roster.js DEFAULT_SQUAD; the others start as insurgents
  return Object.entries((c.band && c.band.fighters) || {}).every(([id, f]) => !f || !f.class || f.class === (start[id] || 'insurgent') || f.class === 'volunteer');
}
/* The leader's gun, while nobody has been promoted and the band has none like it. He keeps what makes him a grenadier, gunner or marksman */
function efcFirstRaidLeader(c) {
  if (!c || (c.stash && c.stash.ak74m > 0) || !efcFirstRaidNobody(c)) return null;
  const b = EFC_OBJ.foes.find((q) => q.alive && !q.efcGunner && !q.efcLauncher && !q.efcMarksman && !q.efcShwMade && !q.efcAlly) || null;
  if (b) efcArmGive(b, efcArmDef('railed'));
  return b || null;
}
const EFC_FR_ROLL = EFC.services['loot:roll'];
efcProvide('loot:roll', (table, ...a) => {
  const out = EFC_FR_ROLL(table, ...a);
  if (!EFC_FR.vest || !Array.isArray(out) || (table !== 'warden' && table !== 'warden_elite')) return out;
  EFC_FR.vest = false;
  if (!out.some((i) => i && i.id === 'armor_t1')) out.splice(1, 0, efcItemNorm({ id: 'armor_t1', n: 1 })); // beside his gun
  return out;
});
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
    const css = document.createElement('style'); css.textContent = 'body #hud.efc-raid.efc-hud-bodycam > #efcFirstRaid { visibility: visible; } @media (min-height: 1200px) and (min-width: 1800px) { #efcFirstRaid > span { zoom: 1.333; } } @media (min-height: 2000px) and (min-width: 3000px) { #efcFirstRaid > span { zoom: 2; } }'; document.head.appendChild(css);
  }
  const t = text ? `<span>${key ? `<b>${esc(key)}</b>` : ''}${esc(text)}</span>` : '';
  if (el.dataset.t !== t) { el.dataset.t = t; if (t) el.innerHTML = t; }
  el.classList.toggle('show', !!t);
}
function efcFirstRaidStep(step) { EFC_FR.step = step; EFC_FR.t = 0; }
/* The nearest way out that is open (else the first to open), and where it lies from where the player looks */
function efcFirstRaidExit() {
  const L = efcRaidExtracts(), open = L.filter((x) => x.open), F = EFC_FR; let x = (open.length ? open : L).sort((a, b) => (open.length ? a.d - b.d : a.openAt - b.openAt))[0];
  if (!x) return '';
  // U44: turning round, or walking halfway between two ways out, changed this line up to three times a second. It keeps to one way out until another
  // is 15 m nearer, and the side it names for two seconds
  const was = F.exit && (open.length ? open : L).find((e) => e.id === F.exit); if (was && was.open === x.open && was.d < x.d + 15) x = was;
  const p = PL.ent.pos, d = angDiff(PL.yaw, Math.atan2(-(x.x - p.x), -(x.z - p.z))), a = Math.abs(d), side = a < 0.5 ? 'ahead' : a > 2.4 ? 'behind you' : d > 0 ? 'to your left' : 'to your right';
  if (F.exit !== x.id || side === F.side || MATCH.time - F.sideAt > 2) { F.side = side; F.sideAt = MATCH.time; F.exit = x.id; }
  const where = F.side;
  return `${x.name}, ${Math.round(x.d / 10) * 10} m ${where}${x.open ? '' : `, opens in ${fmtTime(x.openAt - efcRaidTime())}`}`;
}

efcOn('raid:begin', () => {
  const F = EFC_FR, op = EFC_LOYA_RAID.op; F.on = F.vest = false; F.lead = 0; efcFirstRaidSay('', '');
  if (!op || op.quick || op.defend || op.scout || EFC_SLICE || efcCall('intro:active') || MATCH.online) return;
  const c = efcLoyaRead(EFC_LOYA_KEYS.campaign), need = efcFirstRaidNeed(c); F.vest = efcFirstRaidVest(c); F.lead = 1; if (!need) return;
  F.on = true; F.first = need === 'raid'; F.guns = efcFirstRaidGuns(); F.killed = false; F.exit = ''; efcFirstRaidStep(F.first ? 'brief' : 'fight');
  if (F.first) efcFirstCardOpen(); // what this is about, and the keys (00e)
});
efcOn('match:left', () => { EFC_FR.on = EFC_FR.vest = false; efcFirstRaidSay('', ''); });
efcOn('raid:over', () => { EFC_FR.on = EFC_FR.vest = false; efcFirstRaidSay('', ''); });
efcOn('died', (v) => { if (EFC_FR.on && v && !v.isPlayer && PL.ent && v.team !== PL.ent.team) EFC_FR.killed = true; });
efcOn('ui:panel', (on, kind, id) => {
  if (!EFC_FR.on || !on || kind !== 'loot') return;
  const c = (efcCall('world:list') || []).find((x) => x.id === id);
  if (c && c.kind === 'body' && EFC_FR.step !== 'out') efcFirstRaidStep('gun');
});
efcOn('tick', (dt) => {
  const F = EFC_FR; if (F.lead && MATCH.state === 'playing' && ++F.lead > 3) { F.lead = 0; efcFirstRaidLeader(efcLoyaRead(EFC_LOYA_KEYS.campaign)); } // once everybody has his part (99b)
  if (!F.on || MATCH.state !== 'playing') return;
  F.t += dt;
  if (F.step !== 'brief' && F.step !== 'out' && efcFirstRaidHasGun()) efcFirstRaidStep('out');
  if (F.killed && (F.step === 'brief' || F.step === 'low')) efcFirstRaidStep('fight');
  let key = '', text = '';
  if (F.step === 'brief') { if (F.t > 6) efcFirstRaidStep('low'); } // the operation's own line speaks first
  else if (F.step === 'low') {
    key = keyLabel(bindOf('crouchT')); text = 'Stay low. They have not seen you yet.';
    if (PL.ent.crouch || F.t > 12) efcFirstRaidStep('fight');
  } else if (F.step === 'gun') { text = 'Take his gun home. The band needs it.'; if (F.t > 25) text = ''; }
  else if (F.step === 'out' && (efcCall('loya:objective') || { done: true }).done) { const x = efcFirstRaidExit(); if (x) text = `The gun is yours when you get out: ${x}`; }
  const quiet = !PL.ent.alive || PL.ent.efcDowned || EFC_UIR.panel || EFC_RAID.state !== 'live' || EFC_RAID.holdId;
  efcFirstRaidSay(quiet ? '' : key, quiet ? '' : text);
});
