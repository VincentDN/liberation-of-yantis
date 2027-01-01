/* LoYa: the pause menu stops the raid, and leaving a raid is a choice with a price (break-testing report of 23 Dec 2026).
   1. The engine let a match go on behind its pause menu (made for online play). Solo, everything now stands still while the pause menu is open,
      while "Click to play" waits for the mouse, and while the window is not the one in use: the clock, the soldiers, the way out, the fuse in
      the hand. The picture is still drawn. To undo it: EFC_PAUSE.on = false, and the raid runs on behind the menu as before.
   2. Quit asks first, and says who comes home wounded and who is left to die.
   3. A raid that is quit, reloaded or closed costs what walking out costs: whoever lies there is left behind. From raid:begin the key
      'loya-left' holds what that would be, for the island to use when no result comes (takeResult in island/loya/bridge.js; docs/loya/BRIDGE.md). */
const EFC_PAUSE = { on: true, quiet: false, first: 0.6 };

/* Asked by frame() (09-game.js) before every step of a match */
function efcPauseHold() {
  const P = EFC_PAUSE, solo = P.on && !MATCH.online, menu = solo && MATCH.state === 'paused';
  if (menu !== P.quiet) { P.quiet = menu; if (AU.ready && (menu || MATCH.state === 'playing')) efcPauseHush(menu); }
  const hold = menu || (solo && MATCH.state === 'playing' && (efcFirstCardOn() || EFC_LOYA_FOCUS.away || $('lockPrompt').classList.contains('show')));
  // The first moments of a match always run (P.first, s): they put the eye in the player's head, the soldiers on their feet and the gun up.
  // Held before that, the picture behind "Click to play" was drawn from the middle of the map, on the ground. (Escape at once: one step.)
  if (hold && (menu ? !MATCH.time : MATCH.time < P.first)) return false;
  return hold;
}
/* The raid's own sounds, as sfxGate (05-audio.js) closes them for the menus; the menu's clicks and the music go past these */
function efcPauseHush(off) {
  const t = AU.ctx.currentTime;
  for (const p of [AU.world.gain, AU.wpnG.gain, AU.hud.gain]) { p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(off ? 0 : 1, t + 0.06); }
}

/* ---------- Leaving ---------- */
/* What leaving now does to the operation's people; null when nothing is at stake (range, camp, intro, a Quick raid) */
function efcLeaveCost() {
  const op = EFC_LOYA_RAID.op;
  if (!op || op.quick || op.loadout || op.scout || EFC_SLICE || MATCH.online || efcCall('intro:active')) return null;
  const own = EFC_ALLY.on.filter((b) => b.efcAlly.id && !b.efcAlly.from), me = PL.ent, dead = efcLossFallenAt({ result: me.alive && !me.efcDowned ? 'left' : 'dead' }); // (down yourself: no better than dying there)
  const lost = new Set(dead.map((f) => f.id));
  return { op, own, dead, home: [(op.rebel && op.rebel.name) || 'You', ...own.filter((b) => !lost.has(b.efcAlly.id)).map((b) => b.efcAlly.name)] };
}
const EFC_LEFT_KEY = 'loya-left', EFC_LEFT = { t: 0, text: '' };
function efcLeftKeep(result) {
  const C = result ? null : efcLeaveCost(); if (!result && !C) return;
  const r = result || { opId: C.op.id, outcome: 'timeout', left: true, kills: 0, xp: 0, items: [],
    allies: Object.fromEntries(C.own.map((b) => [b.efcAlly.id, { down: !b.alive, kills: 0 }])), ...(C.dead.length ? { fallen: C.dead } : {}) };
  const text = JSON.stringify(r); if (text === EFC_LEFT.text) return;
  EFC_LEFT.text = text; try { localStorage.setItem(EFC_LEFT_KEY, text); } catch (e) { /* storage blocked: the island takes it as withdrawn */ }
}
function efcLeftDrop() { EFC_LEFT.text = ''; try { localStorage.removeItem(EFC_LEFT_KEY); } catch (e) { /* storage blocked */ } }
efcOn('raid:begin', () => { EFC_LEFT.text = ''; EFC_LEFT.t = 0; efcLeftKeep(); });
efcOn('tick', (dt) => { if ((EFC_LEFT.t += dt) >= 0.5) { EFC_LEFT.t = 0; if (EFC_RAID.state === 'live' && !EFC_LOYA_RAID.result) efcLeftKeep(); } });
efcOn('died', (v) => { if (v && v.efcAlly && efcRaidLive()) efcLeftKeep(); });
efcOn('raid:over', () => { const L = EFC_LOYA_RAID, op = L.op; if (L.result && op && !op.quick && !op.scout) efcLeftKeep(L.result); }); // the page closed on the summary: the raid still counts
efcOn('loya:result', (r) => { if (r && !r.quick) efcLeftDrop(); }); // 'loya-result' has it now
canvas.addEventListener('webglcontextlost', () => { if (!EFC_LOYA_RAID.result) efcLeftDrop(); }); // not the player's doing: the operation starts over (90e)

/* ---------- The question ---------- */
function efcQuitWord() {
  if (typeof EFC_HOME !== 'undefined' && EFC_HOME.on) return 'Leave the camp';
  return EFC_RANGE.active ? 'Leave the range' : efcRaidMode() && !MATCH.online ? 'Leave the raid' : '';
}
function efcQuitText() {
  const op = EFC_LOYA_RAID.op, C = efcLeaveCost();
  if (!C) return [op && op.scout ? 'What was seen so far is lost.' : 'Everything found in this raid is lost.'];
  const out = [op.defend ? 'The fight ends here, without you.' : 'The raid ends here, and what you found is lost.', `${efcLossNames(C.home)} ${C.home.length > 1 ? 'come' : 'comes'} home wounded.`];
  const D = C.dead.filter((f) => f.how !== 'battle').map((f) => f.name); if (D.length) out.push(`${efcLossNames(D)} ${D.length > 1 ? 'die' : 'dies'} here.`);
  return out;
}
const efcPmView0 = pmView;
pmView = function (name) { efcPmView0(name); const q = $('efcQuitAsk'); if (q) q.classList.toggle('on', name === 'quit'); }; // eslint-disable-line no-func-assign
function efcQuitAsk() {
  $('efcQuitWhy').innerHTML = efcQuitText().map((t) => `<p>${esc(t)}</p>`).join('');
  pmView('quit'); $('efcQuitStay').focus({ preventScroll: true });
}
const efcPmOpen0 = pmOpen;
pmOpen = function () { const w = efcQuitWord(); if (w) $('quitBtn').firstElementChild.textContent = w; efcPmOpen0(); }; // eslint-disable-line no-func-assign
efcOn('ui:init', () => {
  const st = document.createElement('style'); st.textContent = `
body:has(#pause.show) #hud { opacity: 0; } /* nothing moves behind the menu: its captions would only stand there */
#efcQuitAsk { max-width: 620px; }
#efcQuitAsk p { margin: 0 0 10px; font-size: 20px; line-height: 1.4; color: var(--paper, #eee); }
#efcQuitAsk .btns { display: flex; gap: 14px; margin-top: 26px; }
@media (min-height: 1200px) and (min-width: 1800px) { #efcQuitAsk, #pause .pm-rail > * { zoom: 1.333; } }
@media (min-height: 2000px) and (min-width: 3000px) { #efcQuitAsk, #pause .pm-rail > * { zoom: 2; } }
@media (prefers-reduced-motion: reduce) { #pause .pm-rail .mbtn::after, #pause .pm-rail .mbtn b { transition: none; } }`; document.head.appendChild(st);
  const v = document.createElement('div'); v.className = 'pm-view'; v.id = 'efcQuitAsk';
  v.innerHTML = '<h3 class="pm-h">Leave the raid?</h3><div id="efcQuitWhy"></div><div class="btns"><button id="efcQuitStay" class="btn primary" type="button">Stay</button><button id="efcQuitGo" class="btn" type="button">Leave</button></div>';
  $('pause').querySelector('.pm-panel').appendChild(v);
  $('efcQuitStay').addEventListener('click', () => resumeGame());
  $('efcQuitGo').addEventListener('click', () => { efcLeftKeep(); toMenu(); });
  // before the engine's own click (09e-menus.js), which leaves at once: right for the camp, the range and a match without a raid
  $('pause').addEventListener('click', (e) => {
    if (!e.target.closest || !e.target.closest('#quitBtn') || efcQuitWord() !== 'Leave the raid' || !EFC_LOYA_RAID.op || efcCall('intro:active')) return;
    e.preventDefault(); e.stopImmediatePropagation(); efcQuitAsk();
  }, true);
});
