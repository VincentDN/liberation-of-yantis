/* Liberation of Yantis extract result and level-up (ROADMAP S30). The raid summary of a LoYa raid (campaign operation or Quick raid)
   gains the raid's stats (enemies killed, headshots, accuracy, XP earned); leaving it opens the level-up screen first: the rebel's XP
   rows fill one by one (enemies killed, getting out, loot), then the level bar fills from the XP before the raid, with a rising whoosh,
   and every level crossed pops the badge. Continue (or Escape) goes on to the island or the menu as the summary would have. Ported from
   the Riposte end-of-match XP block (endXpHtml, 09-game.js: hex badge, +XP, bar filling from the XP before); levels are the island's
   (EFC_LOYA_LEVEL_XP, 90-efc-loya-bridge.js), XP rules are the raid lane's (EFC_LOYA_XP, 91-efc-loya-raid.js). The island still books
   the XP from 'loya-result' as before: this screen only shows what it will book. */
const EFC_LVL = { plan: null, open: false, to: null, pass: false, t: 0, raf: 0, last: 0, shown: 0, rowsSeen: 0, barOn: false, force: false };
const EFC_LVL_T = { lead: 0.35, row: 0.5, gap: 0.12, barMin: 0.9, perLevel: 0.6, barMax: 3.2 }; // seconds
const EFC_LVL_RM = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

/* Level, XP into it and XP it needs, as the island counts them (level 1 to 10) */
function efcLvlAt(xp) {
  const T = EFC_LOYA_LEVEL_XP, top = T.length - 1;
  let l = 1;
  while (l < top && xp >= T[l + 1]) l++;
  return l < top ? { level: l, into: xp - T[l], need: T[l + 1] - T[l] } : { level: l, into: 0, need: 0 };
}

/* What the screen will show for this raid, or null (no LoYa raid, no campaign rebel to give the XP to, nothing earned) */
function efcLvlPlan() {
  const L = EFC_LOYA_RAID, r = L.result, op = L.op, id = op && op.rebel && op.rebel.id;
  if (!r || !id || !(r.xp > 0)) return null;
  const c = efcLoyaRead(EFC_LOYA_KEYS.campaign), f = c && c.band && c.band.fighters && c.band.fighters[id];
  if (!f && (c || id !== 'player')) return null; // nobody of this campaign: the XP goes nowhere. No campaign yet: it waits for its Lead rebel
  let before = Math.max(0, Number(f && f.career) || 0);
  before += efcLoyaWaitingXp(id); // earlier raids the island has not booked yet
  const X = EFC_LOYA_XP, out = r.outcome === 'extracted', kx = r.kills * X.kill, ox = out ? X.extracted : 0, ex = efcXtrXp(r);
  const bare = r.kills === 0 && !out; // only the least a Quick raid pays (EFC_LOYA_XP.quickMin)
  const rows = [
    { label: 'Enemies killed', n: String(r.kills), xp: kx },
    { label: 'Extracted', n: '', xp: ox },
    { label: 'Extras', n: String((r.extras || []).filter((x) => x.done).length), xp: ex }, // W86 (99h)
    { label: bare ? 'Went in' : 'Taken back', n: bare ? '' : efcUiVal(r.carriedValue), xp: Math.max(0, r.xp - kx - ox - ex) },
  ].filter((w) => w.xp > 0);
  return { name: op.rebel.name || 'Rebel', before, gain: r.xp, after: before + r.xp, rows };
}

/* ---------- Summary: the raid's stats ---------- */
function efcLvlStats(S) {
  const L = EFC_LOYA_RAID, r = L.result, box = typeof $ === 'function' && $('efcSumStats');
  if (!r || !box) return;
  for (const s of box.querySelectorAll('.st span')) if (s.textContent === 'Kills') s.textContent = 'Enemies killed';
  const shots = typeof PL !== 'undefined' ? PL.shots | 0 : 0, hits = typeof PL !== 'undefined' ? Math.min(PL.hits | 0, shots) : 0;
  const hs = typeof PL !== 'undefined' ? Math.min(PL.hsKills | 0, (S && S.kills) | 0) : 0;
  const st = (label, v) => `<div class="st"><span>${label}</span><b>${esc(v)}</b></div>`;
  box.insertAdjacentHTML('beforeend', st('Headshots', hs) + st('Accuracy', shots ? Math.round((hits / shots) * 100) + ' %' : '-') + st('XP earned', '+' + r.xp));
}

/* Who went (docs/loya/YANTIS.md hook 3): "Ana, of Vrisi. Two seasons with the band." The operation carries home and days (docs/loya/BRIDGE.md);
   a Quick raid never saw the island, so its rebel is looked up in the campaign save. No campaign rebel: no line. */
const EFC_LVL_SEASON = 30; // days, as the island's calendar has them (SEASON, island/loya/people.js)
const EFC_LVL_NUM = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
function efcLvlSince(days) {
  if (!Number.isFinite(days) || days < 0) return '';
  if (days < 1) return 'First day with the band.';
  const seasons = Math.floor(days / EFC_LVL_SEASON), n = seasons || Math.floor(days);
  return `${EFC_LVL_NUM[n] || n} ${seasons ? 'season' : 'day'}${n === 1 ? '' : 's'} with the band.`;
}
function efcLvlWho() {
  const r = EFC_LOYA_RAID.op && EFC_LOYA_RAID.op.rebel, c = r && efcLoyaRead(EFC_LOYA_KEYS.campaign), f = c && c.band && c.band.fighters && c.band.fighters[r.id];
  if (!r || (!f && r.days == null)) return '';
  const home = r.home || (f && f.homeName) || '', name = (f && f.name) || r.name || 'Rebel';
  const days = r.days != null ? r.days : f && Number.isFinite(f.joined) && c.world && c.world.clock ? c.world.clock.day - f.joined : NaN;
  const since = efcLvlSince(days);
  return home || since ? `${name}${home ? `, of ${home}` : ''}.${since ? ' ' + since : ''}` : '';
}
function efcLvlWhoLine() {
  const box = $('efcSumStats'); if (!box) return;
  const text = EFC_LOYA_RAID.result ? efcLvlWho() : '';
  let p = $('efcSumWho');
  if (!p) { p = document.createElement('p'); p.id = 'efcSumWho'; p.style.cssText = 'margin: 0; font-size: 18px; line-height: 1.4;'; box.before(p); }
  p.textContent = text; p.hidden = !text;
}

/* Taken back, not looted (docs/loya/YANTIS.md hook 11): "3 rifles and 2 packs taken back for the band." Counts the raid's result, so the
   kit the rebel went in with is left out. The slice has no band: there it is taken back for Yantis. */
function efcLvlTakenLine(S) {
  const r = EFC_LOYA_RAID.result, had = !!(S && S.items && S.items.length);
  if (!r || r.outcome !== 'extracted' || !had) return ''; // came out with nothing: the summary's own line says it
  const n = { gun: 0, long: 0, armor: 0, pack: 0, ammo: 0, med: 0, other: 0 };
  for (const id of r.items) {
    const d = efcUiDef(id);
    if (d.weapon) { n.gun++; if (d.weapon.slot === 'primary') n.long++; }
    else n[d.kind in n ? d.kind : 'other']++;
  }
  const count = (k, one, many) => (k ? `${k} ${k === 1 ? one : many}` : '');
  const parts = [n.long === n.gun ? count(n.gun, 'rifle', 'rifles') : count(n.gun, 'gun', 'guns'), count(n.armor, 'armour vest', 'armour vests'), count(n.pack, 'pack', 'packs'),
    n.ammo ? 'ammunition' : '', n.med ? 'medicine' : ''].filter(Boolean);
  if (n.other) parts.push(parts.length ? count(n.other, 'other thing', 'other things') : count(n.other, 'thing', 'things'));
  if (!parts.length) return 'Nothing taken back this time.';
  const last = parts.pop(), text = (parts.length ? parts.join(', ') + ' and ' : '') + last;
  return `${text[0].toUpperCase()}${text.slice(1)} taken back for ${EFC_SLICE ? 'Yantis' : 'the band'}.`;
}
function efcLvlTaken(S) {
  const box = $('efcSumItems'); if (!box) return;
  const text = efcLvlTakenLine(S);
  let p = $('efcSumTaken');
  if (!p) { p = document.createElement('p'); p.id = 'efcSumTaken'; p.style.cssText = 'margin: 14px 0 0; font-size: 18px; line-height: 1.4;'; box.before(p); }
  p.textContent = text; p.hidden = !text;
}

efcOn('raid:over', (S) => {
  EFC_LVL.plan = null; EFC_LVL.pass = false;
  efcLvlWhoLine(); efcLvlTaken(S);
  if (!EFC_LOYA_RAID.result) return;
  efcLvlStats(S);
  if (!EFC_LOYA_RAID.test || EFC_LVL.force) EFC_LVL.plan = efcLvlPlan(); // the lane tests leave the summary straight away
});

/* ---------- Leaving the summary goes through the level-up screen ---------- */
efcProvide('sum:leave', (to) => {
  const V = EFC_LVL;
  if (V.open) { if (efcLvlBusy()) efcLvlSkip(); else efcLvlDone(); return true; } // Escape on the level-up screen
  if (V.pass || !V.plan || !EFC_LOYA_RAID.result) return false;
  V.to = to; efcLvlShow();
  return true;
});

function efcLvlShow() {
  const V = EFC_LVL, P = V.plan, el = $('efcLvl');
  $('efcSum').classList.add('hidden');
  $('efcLvlName').textContent = P.name;
  $('efcLvlRows').innerHTML = P.rows.map((w) => `<div class="efc-lvl-row"><span>${esc(w.label)}</span><em>${esc(w.n)}</em><i><i></i></i><b>+0</b></div>`).join('');
  V.open = true; V.t = 0; V.shown = efcLvlAt(P.before).level; V.rowsSeen = 0; V.barOn = false; V.last = performance.now();
  efcLvlRender(P.before, 0);
  el.classList.remove('hidden');
  requestAnimationFrame(() => $('efcLvlGo').focus({ preventScroll: true }));
  if (EFC_LVL_RM && EFC_LVL_RM.matches) { efcLvlSkip(); return; }
  V.raf = requestAnimationFrame(efcLvlFrame);
}

/* Timeline: rows one after another, then the level bar */
function efcLvlTimes() {
  const P = EFC_LVL.plan, T = EFC_LVL_T, crossed = efcLvlAt(P.after).level - efcLvlAt(P.before).level;
  const barAt = T.lead + P.rows.length * (T.row + T.gap), barDur = Math.min(T.barMax, T.barMin + crossed * T.perLevel);
  return { barAt, barDur, end: barAt + barDur };
}
function efcLvlBusy() { return EFC_LVL.open && EFC_LVL.t < efcLvlTimes().end; }
function efcLvlEase(p) { return 1 - Math.pow(1 - p, 3); }

function efcLvlFrame(now) {
  const V = EFC_LVL;
  if (!V.open) return;
  V.t += Math.min(0.1, (now - V.last) / 1000); V.last = now;
  efcLvlStep();
  if (efcLvlBusy()) V.raf = requestAnimationFrame(efcLvlFrame);
}
function efcLvlStep() {
  const V = EFC_LVL, P = V.plan, T = EFC_LVL_T, tm = efcLvlTimes(), rows = $('efcLvlRows').children;
  let poured = 0;
  P.rows.forEach((w, i) => {
    const t0 = T.lead + i * (T.row + T.gap), p = Math.max(0, Math.min(1, (V.t - t0) / T.row)), el = rows[i];
    if (p > 0 && i >= V.rowsSeen) { V.rowsSeen = i + 1; efcLvlSnd('row', i); }
    if (!el) return;
    el.classList.toggle('on', p > 0);
    el.querySelector('i > i').style.transform = `scaleX(${(efcLvlEase(p) * w.xp / P.gain).toFixed(3)})`;
    el.querySelector('b').textContent = '+' + Math.round(w.xp * efcLvlEase(p));
  });
  const bp = Math.max(0, Math.min(1, (V.t - tm.barAt) / tm.barDur));
  if (bp > 0 && !V.barOn) { V.barOn = true; efcLvlSnd('bar', tm.barDur); }
  poured = P.gain * efcLvlEase(bp);
  efcLvlRender(P.before + poured, poured);
}
function efcLvlRender(xp, poured) {
  const V = EFC_LVL, P = V.plan, a = efcLvlAt(Math.round(xp));
  $('efcLvlBadge').textContent = a.level;
  $('efcLvlBar').style.transform = `scaleX(${(a.need ? a.into / a.need : 1).toFixed(3)})`;
  $('efcLvlGain').textContent = `+${Math.round(poured)} XP`;
  $('efcLvlNext').textContent = a.need ? `${a.into} / ${a.need} XP to level ${a.level + 1}` : 'Top level';
  if (a.level > V.shown) { // a level crossed: the badge pops
    V.shown = a.level;
    $('efcLvlUp').textContent = `Level ${a.level}` + (EFC_SLICE ? ', a perk point to spend' : '');
    const b = $('efcLvl').querySelector('.ex-badge');
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    efcLvlSnd('up');
  }
  $('efcLvl').dataset.up = a.level > efcLvlAt(P.before).level ? '1' : '';
}
/* Click, Enter or Escape while it fills: straight to the end */
function efcLvlSkip() {
  const V = EFC_LVL;
  cancelAnimationFrame(V.raf);
  V.rowsSeen = V.plan.rows.length; V.barOn = true; V.t = efcLvlTimes().end;
  efcLvlStep();
}
function efcLvlDone() {
  const V = EFC_LVL;
  cancelAnimationFrame(V.raf);
  V.open = false; V.plan = null; V.pass = true;
  $('efcLvl').classList.add('hidden');
  efcSumLeave(V.to || 'hideout');
  V.pass = false;
}

/* Sounds, synthesized: a short rising whoosh per row, a long one under the level bar, a low hit and the unlock chime per level */
function efcLvlSnd(kind, arg) {
  if (typeof AU === 'undefined' || !AU.ready) return;
  const t = AU.ctx.currentTime + 0.01, o = uiOut(0.9);
  if (kind === 'row') { const k = 1 + (arg | 0) * 0.18; nz(o, t, 0.38, 'bandpass', 380 * k, 1900 * k, 1.6, 0.18, 0.3); }
  else if (kind === 'bar') { const d = Math.max(0.6, arg); nz(o, t, d, 'bandpass', 240, 3400, 1.4, 0.26, d * 0.85); tn(o, t, d, 90, 360, 'sine', 0.08, d * 0.85); }
  else if (kind === 'up') { tn(o, t, 0.7, 80, 34, 'sine', 0.9, 0.003); nz(o, t, 0.3, 'lowpass', 2400, 220, 0.7, 0.5, 0.002); sfxUi('unlock'); }
}

efcOn('ui:init', () => {
  const go = $('efcLvlGo');
  if (!go) return;
  go.addEventListener('click', () => { if (efcLvlBusy()) efcLvlSkip(); else efcLvlDone(); });
  $('efcLvl').addEventListener('pointerdown', (e) => { if (e.target !== go && efcLvlBusy()) efcLvlSkip(); });
});
/* Tab stays in the window on top, the summary or the level-up screen */
for (const type of ['keydown', 'keyup']) addEventListener(type, (e) => {
  if (e.code !== 'Tab' || !EFC_SUM.s) return;
  e.stopImmediatePropagation(); efcLoyaTabWrap($(EFC_LVL.open ? 'efcLvl' : 'efcSum'), e);
}, true);
efcProvide('loya:levelup', () => ({ open: EFC_LVL.open, plan: EFC_LVL.plan, busy: efcLvlBusy() }));

/* Ultrawide and 1440p (wave 4, 16 Dec): the summary and level-up boxes are fixed-pixel Claudov boxes, small at 1440 high. Scale both boxes
   with the screen height (1080 = 1, 1440 = 4/3, 2160 = 2), as 92c does for the operator list; vh inside a zoomed box counts zoomed, so the
   loot list's 34vh cap is divided back. Shell CSS (core) stays untouched. */
(function efcLvlScaleCss() {
  if (typeof document === 'undefined' || document.getElementById('efcLvlScaleCss')) return;
  const st = document.createElement('style'); st.id = 'efcLvlScaleCss';
  const z = (k) => `.efc-sum .efc-box, .efc-lvl .efc-box { zoom: ${k}; } .efc-sum .efc-list { max-height: calc(34vh / ${k}); }`;
  st.textContent = `@media (min-height: 1200px) and (min-width: 1800px) { ${z(1.333)} }\n@media (min-height: 2000px) and (min-width: 3000px) { ${z(2)} }
@media (prefers-reduced-motion: reduce) { .efc-lvl .ex-badge.pop { animation: none; } .efc-lvl-row { transition: none; } }`;
  document.head.appendChild(st);
})();
