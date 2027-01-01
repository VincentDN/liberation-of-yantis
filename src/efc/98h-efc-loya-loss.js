/* LoYa: a fighter can die for good (GREATEST.md W14; Vincent's yes 22 Dec 2026, "Both, lasting death first"). Only in an operation launched
   from the island; Quick raids, the slice, the intro and online play lose nobody.
   - An ally who goes down can be saved: hold F beside them (the revive of 23a-efc-downed.js, its reach and time), or a surgeon does it (98e).
     Saved, they fight on and come home wounded. The second time they go down is final. Their gun can then be taken from them (hold F) and
     comes home if you do.
   - You get out: whoever still lies there is left behind and dies. Held at an exit with somebody down, the HUD says so.
   - You quit from the pause menu, reload or close the page: as leaving through an exit, and nothing is brought home (result 'left', 99k).
   - You are killed or run out of time: an ally still on their feet carries everybody home wounded, you too. With nobody left standing the
     raid takes EFC_LOSS.wipe of you for good, whoever went down first (the fighter you played went down last); the others get away wounded.
     Somebody who already died in that raid counts. The hard version is wipe: 99: everybody who is down, and the one you played, except never.
   - A town or camp that held (98d, 98f) looks after its own: only the second time down is final there.
   - A large battle of the campaign (op.large, 99ze): a volunteer who falls is gone at once, how: 'battle'. The four who came with you go by the rules above.
   A recovery raid (40d) goes on with the same raid, so the end is worked out again. The result gains fallen: [{ id, name, from, how, gun }],
   how: 'left' | 'twice' | 'all' | 'lead' | 'battle'; island/loya/fallen.js does the rest. All the numbers are here. */
const EFC_LOSS = {
  downs: 2,          // going down this many times is death, whoever comes
  wipe: 1,           // how many a lost raid with nobody left standing takes
  health: 25,        // what a saved ally gets up with
  gunTime: 1.5,      // seconds to take a dead friend's gun
  never: ['player'], // fighters who are always carried home: the Lead rebel is the player's own
  gunMark: 15,       // m from which the HUD shows a dead friend's gun
  marks: [], held: '',
  men: [],           // the volunteers a large battle has cost so far, as in the result
};
function efcLossOn() { const o = EFC_LOYA_RAID.op; return !!o && !o.quick && !o.loadout && !EFC_SLICE && !MATCH.online && !efcCall('intro:active'); }
function efcLossOf(b) { return b.efcAlly.loss || (b.efcAlly.loss = { n: 0, t: 0, gone: false, gun: false }); } // (efcAlly is new every raid)
const efcLossFallen0 = efcAcFallen;
function efcLossDown(b) { return !!b.efcAlly.id && efcLossFallen0(b) && !efcLossOf(b).gone; }
function efcLossGun(b) { return !!b.efcAlly.id && !b.efcAlly.from && efcLossOf(b).gone && !efcLossOf(b).gun; } // (a volunteer's gun is his town's)
efcAcFallen = function (e) { return efcLossFallen0(e) && !(efcLossOn() && e.efcAlly && e.efcAlly.id && efcLossOf(e).gone); }; // a surgeon cannot help the dead
function efcLossVol(b) { const op = EFC_LOYA_RAID.op; return !!(op && op.large && b.efcAlly.from); }
function efcLossOwn(S) { return efcLossFallenAt(S).filter((f) => f.how !== 'battle'); } // without the volunteers of a large battle: those the exits, the songs and the white screen speak of
efcOn('raid:begin', () => { EFC_LOSS.men = []; });
function efcLossNames(L) { return L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${L[L.length - 1]}` : L[0] || ''; }

efcOn('died', (v) => {
  if (!v || !v.efcAlly || !v.efcAlly.id || !efcRaidLive() || !efcLossOn()) return;
  const L = efcLossOf(v), name = v.efcAlly.name;
  if (efcLossVol(v)) { if (!L.gone) { L.gone = true; L.n = EFC_LOSS.downs; EFC_LOSS.men.push({ id: v.efcAlly.id, name, from: v.efcAlly.from, how: 'battle', gun: false }); efcAllyLog('gone', { who: name }); } return; }
  if (!L.n++) L.t = MATCH.time;
  if (L.n >= EFC_LOSS.downs) { L.gone = true; hudMsg(`${name} is gone`, 'enemy', 6); } else hudMsg(PL.ent.efcDowned ? `${name} is down too` : `${name} is down. Get to them before you leave`, 'enemy', 5); // (nobody on the ground himself is told to help)
  efcAllyLog(L.gone ? 'gone' : 'down', { who: name });
});

/* ---------- Saving them, by hand: the squadmate's revive, on allies ---------- */
const efcLossTarget0 = efcReviveTarget;
efcReviveTarget = function () {
  const T = efcLossTarget0(), me = PL.ent; if (T || !efcRaidLive() || !me.alive || me.efcDowned || !efcLossOn()) return T;
  const near = (b) => hyp(b.pos.x - me.pos.x, b.pos.z - me.pos.z), L = EFC_ALLY.on.filter((b) => near(b) <= EFC.cfg.reviveR && Math.abs(b.pos.y - me.pos.y) < 1.5).sort((a, b) => near(a) - near(b));
  return L.find(efcLossDown) || L.find(efcLossGun) || null; // the living first, guns after
};
const efcLossTick0 = efcReviveTick;
efcReviveTick = function (dt) {
  const R = EFC_DN.rv; if (!R || !R.ent.efcAlly) { efcLossTick0(dt); return; }
  const me = PL.ent, b = R.ent, down = efcLossDown(b);
  if (!me.alive || me.efcDowned || !(down || efcLossGun(b)) || hyp(me.pos.x - R.x, me.pos.z - R.z) > 0.25 || PL.lastDmgT !== R.hurt) { EFC_DN.rv = null; return; }
  if ((R.t += dt) < (down ? EFC.cfg.reviveTime : EFC_LOSS.gunTime)) return;
  EFC_DN.rv = null;
  if (down) efcAcRise(b, EFC_LOSS.health);
  else { efcLossOf(b).gun = true; hudMsg(`You have ${b.efcAlly.name}'s gun. Get it home`, 'ally', 4); efcAllyLog('gun', { who: b.efcAlly.name }); }
};
const efcLossState0 = EFC.services['downed:state'];
efcProvide('downed:state', () => {
  const s = efcLossState0(), R = EFC_DN.rv, b = R ? R.ent : s.near && efcReviveTarget();
  if (b && b.efcAlly && efcLossGun(b)) { s.gun = b.efcAlly.name; if (s.rv) s.rv.p = Math.min(1, R.t / EFC_LOSS.gunTime); } // the prompt's words (50-efc-ui-downed.js)
  return s;
});

/* ---------- HUD: where they lie, and a word at the exit ---------- */
efcOn('ui:init', () => {
  const st = document.createElement('style'); st.textContent = `
#efcLossMarks { position: absolute; inset: 0; pointer-events: none; }
#efcLossMarks div { position: absolute; left: 0; top: 0; white-space: nowrap; font: 600 calc(13 * var(--hu, 1px))/1.2 var(--hud, sans-serif); color: var(--paper, #eee); text-shadow: 0 1px 2px rgba(0,0,0,.85); text-align: center; }
#efcLossMarks div::before { content: ''; display: block; width: .6em; height: .6em; margin: 0 auto .25em; border-radius: 50%; background: #e0584a; }
#efcLossMarks div.gun::before { background: var(--paper, #eee); }
body #hud.efc-raid.efc-hud-bodycam > #efcLossMarks { visibility: visible; }`; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'efcLossMarks'; $('hud').appendChild(el); EFC_LOSS.el = el;
});
const _lossP = new V3();
function efcLossMarks() {
  const S = EFC_LOSS, me = PL.ent; if (!S.el) return;
  let k = 0;
  if (efcRaidLive() && efcLossOn() && me.alive && !me.efcDowned && !S.held) for (const b of EFC_ALLY.on) {
    const down = efcLossDown(b), d = hyp(b.pos.x - me.pos.x, b.pos.z - me.pos.z);
    if (!(down || (efcLossGun(b) && d < S.gunMark)) || d < EFC.cfg.reviveR) continue; // beside them the prompt says it
    _lossP.set(b.pos.x, b.pos.y + 0.9, b.pos.z).project(camera); if (_lossP.z >= 1 || Math.abs(_lossP.x) > 0.97 || Math.abs(_lossP.y) > 0.95) continue;
    const el = S.marks[k] || (S.marks[k] = S.el.appendChild(document.createElement('div'))); k++;
    const text = down ? `${b.efcAlly.name} is down ${Math.round(d)} m` : `${b.efcAlly.name}'s gun`; if (el.textContent !== text) el.textContent = text;
    el.className = down ? '' : 'gun'; el.style.display = 'block';
    el.style.transform = `translate(calc(${((_lossP.x + 1) * 50).toFixed(2)}vw - 50%), calc(${((1 - _lossP.y) * 50).toFixed(2)}vh - 50%))`;
  }
  for (; k < S.marks.length; k++) S.marks[k].style.display = 'none';
}
efcOn('tick', () => {
  efcLossMarks();
  const S = EFC_LOSS, id = efcLossOn() ? (efcCall('raid:state') || {}).holdId || '' : '';
  if (id && id !== S.held && !efcLossHeld()) {
    const L = EFC_ALLY.on.filter(efcLossDown).map((b) => b.efcAlly.name), more = EFC_OBJ.on && !EFC_OBJ.warned && EFC_OBJ.rule !== 'supplies' && !efcObjWon();
    if (L.length) hudMsg(`${efcLossNames(L)} ${L.length > 1 ? 'are' : 'is'} still down. Leave now and they die here${more ? '. The target still stands' : ''}`, 'enemy', 6);
    if (L.length && more) EFC_OBJ.warned = true;
  }
  S.held = id;
});
for (const ev of ['raid:over', 'match:left']) efcOn(ev, () => { for (const m of EFC_LOSS.marks) m.style.display = 'none'; EFC_LOSS.held = ''; });

efcProvide('loss:lying', () => efcLossOn() && !efcLossHeld() && EFC_ALLY.on.some(efcLossDown));

/* ---------- The end: who does not come home ---------- */
function efcLossHeld() { return EFC_DEF.on && efcDefHad() && EFC_DEF.phase === 'held'; }
function efcLossFallenAt(S) {
  if (!efcLossOn()) return [];
  const res = S && S.result, quit = res === 'left', out = res === 'extracted' || res === 'out' || quit, dead = !out && res !== 'mia', all = EFC_ALLY.on.filter((b) => b.efcAlly.id), L = all.filter((b) => !efcLossVol(b));
  const carried = efcLossHeld() || (!out && all.some((b) => b.alive && !b.off)), list = [];
  const add = (b, how) => list.push({ id: b.efcAlly.id, name: b.efcAlly.name, from: b.efcAlly.from || null, how, gun: out && !quit && efcLossOf(b).gun });
  for (const b of L) if (efcLossOf(b).gone) add(b, 'twice');
  if (carried) return list.concat(EFC_LOSS.men);
  for (const b of L.filter(efcLossDown).sort((a, b) => efcLossOf(a).t - efcLossOf(b).t)) if (out || list.length < EFC_LOSS.wipe) add(b, out ? 'left' : 'all');
  const r = EFC_LOYA_RAID.op.rebel;
  if (dead && list.length < EFC_LOSS.wipe && r && r.id && !EFC_LOSS.never.includes(r.id)) list.push({ id: r.id, name: r.name || 'Rebel', from: null, how: 'lead', gun: false });
  return list.concat(EFC_LOSS.men);
}
/* The songs lose a voice when somebody did not come home (46b-efc-loya-missing-voice.js); null: not a raid that can cost a life */
efcProvide('loss:any', (S) => (efcLossOn() ? efcLossOwn(S).length > 0 : null));
/* You went down, and you are not among the dead: the summary does not call it killed in action, and the white screen does not mourn you (45e).
   Those who did die are named there. With a recovery raid still open nothing is decided yet */
function efcLossLead(S) { return !!S && S.result !== 'extracted' && S.result !== 'out' && S.result !== 'mia' && !efcLossFallenAt(S).some((f) => f.how === 'lead'); }
efcProvide('sum:title', (S) => {
  if (!efcLossOn() || !S || S.result !== 'dead') return '';
  if (EFC_LOYA_RAID.op.scout) return 'Caught';
  if (efcHas('raid:recoverable') && efcCall('raid:recoverable')) return 'You went down';
  return efcLossLead(S) ? 'Carried home wounded' : '';
});
efcProvide('loss:mourned', () => (efcLossOn() ? efcLossOwn({ result: 'dead' }).map((f) => f.name) : null)); // null: not a raid that can cost a life
const efcLossResult0 = efcLoyaResultOf;
efcLoyaResultOf = function (S) {
  const r = efcLossResult0(S); if (!efcLossOn()) return r;
  for (const b of EFC_ALLY.on) if (r.allies && r.allies[b.efcAlly.id] && efcLossOf(b).n) r.allies[b.efcAlly.id].down = true; // saved: home, but wounded
  const F = efcLossFallenAt(S); if (F.length) r.fallen = F;
  return r;
};
/* The summary says it in one line */
function efcLossLine(all) {
  const F = all.filter((f) => f.how !== 'battle'), V = all.length - F.length, vol = V ? `${V} ${V > 1 ? 'volunteers' : 'volunteer'} fell.` : ''; if (!F.length) return vol;
  if (efcHas('raid:recoverable') && efcCall('raid:recoverable')) return `${efcLossNames(F.map((f) => f.name))} ${F.length > 1 ? 'are' : 'is'} still out there. A recovery raid is the last chance to bring them home.`;
  const guns = F.filter((f) => f.gun).map((f) => `${f.name}'s gun`);
  const away = F.length === 1 && F[0].how === 'all' && EFC_ALLY.on.some((b) => b.efcAlly.id && b.efcAlly.id !== F[0].id) ? ' The others got away wounded.' : '';
  return `${efcLossNames(F.map((f) => f.name))} did not come home.${away}${guns.length ? ` You brought back ${efcLossNames(guns)}.` : ''}${vol && ' ' + vol}`;
}
efcOn('raid:over', () => {
  const r = EFC_LOYA_RAID.result, F = (r && r.fallen) || [], box = typeof $ === 'function' && $('efcSumStats'); if (!box) return;
  let p = $('efcSumLost');
  if (!p) { p = document.createElement('p'); p.id = 'efcSumLost'; p.style.cssText = 'margin: 0; font-size: 18px; line-height: 1.4;'; box.before(p); }
  p.textContent = efcLossLine(F); p.hidden = !F.length;
  if (F.some((f) => f.how === 'lead')) EFC_LVL.plan = null; // nobody left to level up
});
