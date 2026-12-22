/* LoYa: a system is named the first time you meet it (GREATEST.md W105). Two short rows under the crosshair, where the first raid's lessons
   stand (97e), say what it was and which Handbook entry (88d) has the rest; that entry is open when the Handbook is. Never twice on this browser (localStorage
   'loya-met'), never in a fight or with an enemy in sight: what is met in a fight waits until EFC_MET.calm seconds after it, in a later raid
   if need be. At most EFC_MET.most a raid. None in the first raid's lessons, a walk unarmed, the range, the intro, the camp or online.
   A new system adds a row to EFC_MET_ROWS and calls efcMet(id) when the player meets it; `title` is its Handbook entry. */
const EFC_MET = { key: 'loya-met', calm: 10, first: 20, gap: 60, secs: 8, most: 2, sight: 60, on: false, wait: [], n: 0, nextAt: 0, hideAt: 0, checkT: 0, shotT: -99, log: null };
const EFC_MET_ROWS = {
  patrol: { title: 'The Orion patrol', text: 'The patrol walks this road, up one way and down the other.' },
  cache: { title: 'Supply raids', text: 'This is a supply raid: you win it by carrying out their cache.' },
  mines: { title: 'Minefields', text: 'Red and white tape means mines. Every field has a way round it.' },
  dusk: { title: 'Night, fog and rain', text: 'In this low light they see a little less far.' },
  extras: { title: 'Extras', text: 'Goals marked optional pay experience. They never decide the raid.' },
  operator: { title: 'The radio operator', text: 'The soldier with the tall antenna calls headquarters for help.' },
  runner: { title: 'The runner', text: 'The man in the pale smock runs to the next post for help.' },
  thunder: { title: 'Night, fog and rain', text: 'That thunder covered every shot and step for three seconds.' },
  leaves: { title: 'Trees and leaves', text: 'Leaves you cannot see through hide you from them just as well.' },
};
const EFC_MET_ORDER = Object.keys(EFC_MET_ROWS); // what is still to be used in this raid goes first

/* What this browser has been told ('told'), and what was met and still waits for a quiet moment ('met') */
function efcMetRead() { const o = efcLoyaRead(EFC_MET.key), L = (a) => (Array.isArray(a) ? a.filter((id) => Object.hasOwn(EFC_MET_ROWS, id)) : []); return { told: L(o && o.told), met: L(o && o.met) }; }
function efcMet(id) {
  const S = EFC_MET; if (!S.on || S.wait.includes(id) || !EFC_MET_ROWS[id]) return;
  const s = efcMetRead(); if (s.told.includes(id) || (EFC_SLICE && (EFC_HANDBOOK.find((h) => h.title === EFC_MET_ROWS[id].title) || {}).campaign)) return;
  S.wait.push(id); if (!s.met.includes(id)) efcLoyaWrite(EFC_MET.key, { told: s.told, met: [...s.met, id] });
}
/* Told: written before it shows, so that a page closed on it does not say it again. Without storage it is told once a page. */
const EFC_MET_PAGE = new Set();
function efcMetTell(id) {
  const S = EFC_MET, R = EFC_MET_ROWS[id], s = efcMetRead(); S.wait = S.wait.filter((x) => x !== id); if (EFC_MET_PAGE.has(id) || s.told.includes(id)) return;
  EFC_MET_PAGE.add(id); efcLoyaWrite(S.key, { told: [...s.told, id], met: s.met.filter((x) => x !== id) });
  S.n++; S.hideAt = MATCH.time + S.secs; S.nextAt = S.hideAt + S.gap; efcHbOpen = R.title;
  efcFirstRaidSay('', `${R.text}\nMore in Settings, Handbook: ${R.title}`); if (S.log) S.log.push(id);
}
function efcMetHide() { if (EFC_MET.hideAt) { EFC_MET.hideAt = 0; efcFirstRaidSay('', ''); } }
function efcMetOff() { efcMetHide(); EFC_MET.on = false; EFC_MET.wait = []; }

/* No shot near the player for a while, nobody of theirs on guard near him or in his sight, and nothing else on the screen to read */
function efcMetCalm(now) {
  const me = PL.ent, S = EFC_MET;
  for (const e of entities) {
    if (e.off) continue;
    const d = e.pos.distanceTo(me.pos); if (e.lastShotT <= now && e.lastShotT > S.shotT && d < 90) S.shotT = e.lastShotT;
    if (e.alive && !allied(e, me) && d < S.sight && efcLostAlerted(e, now)) S.shotT = now;
  }
  if (me.lastHitT <= now && me.lastHitT > S.shotT) S.shotT = me.lastHitT;
  return now - S.shotT > S.calm && efcBanterCalm() && !EFC_UIR.panel && EFC_RAID.state === 'live' && !EFC_RAID.holdId;
}
function efcMetSeen(b, m) { return !!b && !!PL.ent.alive && b.pos.distanceTo(PL.ent.pos) < m && lineClear(entEye(PL.ent, new V3()), entChest(b, new V3())) && !smokeBlocks(entEye(PL.ent, new V3()), entChest(b, new V3())); }
/* An enemy who would be in plain sight but for the leaves between you */
function efcMetLeaves() {
  if (!EFC_LEAF.d) return false; const eye = entEye(PL.ent, new V3());
  return entities.some((b) => { if (!b.alive || b.off || allied(b, PL.ent) || b.pos.distanceTo(PL.ent.pos) > 45) return false; const c = entChest(b, new V3()); return lineClear(eye, c) && efcLeafDepth(eye, c, EFC_LEAF.stop) >= EFC_LEAF.stop; });
}

efcOn('raid:begin', () => {
  const S = EFC_MET, op = EFC_LOYA_RAID.op; efcMetOff();
  if (!op || op.scout || op.loadout || EFC_FR.on || MATCH.online || efcCall('intro:active')) return;
  Object.assign(S, { on: true, n: 0, nextAt: MATCH.time + S.first, checkT: 0, shotT: -99 });
  S.wait = efcMetRead().met; // from a fight that never went quiet
  if (op.patrol && EFC_PAT.on) efcMet('patrol');
  if (EFC_CACHE.on) efcMet('cache');
  if (['dawn', 'dusk'].includes(efcNightNow())) efcMet('dusk');
  if (EFC_XTR.on && efcXtrList().length) efcMet('extras');
});
for (const e of ['raid:over', 'match:left']) efcOn(e, efcMetOff);
efcOn('raid:thunder', () => efcMet('thunder'));
efcOn('operator:call', (b) => { if (efcMetSeen(b, EFC_MET.sight)) efcMet('operator'); });
efcOn('operator:dead', () => efcMet('operator'));
efcOn('runner:left', (b) => { if (efcMetSeen(b, EFC_MET.sight)) efcMet('runner'); });
efcOn('tick', () => {
  const S = EFC_MET, now = MATCH.time; if (!S.on || MATCH.state !== 'playing' || now < S.checkT) return;
  S.checkT = now + (S.hideAt ? 0.2 : 1);
  if (S.hideAt) { if (now >= S.hideAt || !efcMetCalm(now)) efcMetHide(); return; }
  if (S.n >= S.most || now < S.nextAt || !efcMetCalm(now)) return;
  if (EFC_MF.fields.some((F) => F.told)) efcMet('mines'); // its own warning has been on the screen (97n)
  if (efcMetLeaves()) efcMet('leaves');
  const id = EFC_MET_ORDER.find((x) => S.wait.includes(x)); if (id) efcMetTell(id);
});
if (typeof document !== 'undefined') {
  const st = document.createElement('style'); // (two rows: one would be wider than a small window)
  st.textContent = '#efcFirstRaid { width: max-content; max-width: 88vw; text-align: center; } #efcFirstRaid span { white-space: pre-line; text-wrap: balance; }'; document.head.appendChild(st);
}
