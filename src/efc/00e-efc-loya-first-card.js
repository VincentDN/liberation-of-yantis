/* LoYa: the card the first mission of a campaign opens with (Vincent, 1 Jan 2027): who you are, how to win, and the few keys that matter, as the player has
   set them. The raid waits behind it (efcPauseHold, 99k). Space, Enter, a click or a gamepad button begins; no other key does anything meanwhile.
   Opened by 97e, in every try until the campaign has won a raid. Its own early file: a window's capture listeners run in the order they were added,
   and this one has to come before every other. */
const EFC_FC = { el: null, css: null, at: 0, wait: 600, pad: true }; // wait: ms in which the press that started the raid does not close it
function efcFirstCardOn() {
  if (!EFC_FC.el) return false;
  const P = navigator.getGamepads ? [...navigator.getGamepads()].some((g) => g && g.buttons.some((b) => b.pressed)) : false; // asked every frame (99k)
  if (P && !EFC_FC.pad && efcFirstCardReady()) { efcFirstCardClose(true); return false; }
  EFC_FC.pad = P; return true;
}
function efcFirstCardReady() { return performance.now() - EFC_FC.at > EFC_FC.wait; }
/* [how, keys, what it does]; the first two stand large */
function efcFirstCardKeys() {
  const k = (a) => keyLabel(bindOf(a));
  return [['Tap', ['T'], 'Slow motion'], ['Hold', [k('w1')], 'Listen'],
    ['Hold', ['Alt'], 'Free look'], ['Hold', [k('sprint')], 'Focus and zoom, while aiming'], ['Tap', [k('leanL'), k('leanR')], 'Lean left, right'],
    ['Tap', [k('crouchT')], 'Crouch (hold: prone)'], ['Tap', [k('knife')], 'Silent takedown, from behind'], ['Tap', ['Tab'], 'Inventory']];
}
function efcFirstCardOpen() {
  efcFirstCardClose(false);
  if (!EFC_FC.css) {
    EFC_FC.css = document.createElement('style'); EFC_FC.css.textContent = `
body:has(#efcFirstCard) #hud { opacity: 0; } /* nothing moves behind the card */
#efcFirstCard { position: fixed; inset: 0; z-index: 60; display: grid; place-items: center; overflow: auto; background: rgba(5,6,4,.82); color: var(--paper); font-family: var(--hud); cursor: default; }
#efcFirstCard .fc { width: min(860px, 92vw); padding: 24px 0; }
#efcFirstCard h2 { margin: 0 0 14px; font: 700 52px/1 var(--hud); text-transform: uppercase; letter-spacing: .02em; }
#efcFirstCard p { margin: 0 0 10px; font-size: 23px; line-height: 1.35; max-width: 62ch; }
#efcFirstCard .free { margin: 18px 0 24px; font-weight: 700; font-size: 32px; line-height: 1; text-transform: uppercase; }
#efcFirstCard dl { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 36px; margin: 0; padding: 20px 0; border-top: 1px solid var(--line-2); border-bottom: 1px solid var(--line-2); }
#efcFirstCard dl div { display: flex; align-items: center; gap: 12px; font-size: 20px; line-height: 1.2; }
#efcFirstCard dt { flex: none; min-width: 128px; color: var(--dim); } #efcFirstCard dd { margin: 0; }
#efcFirstCard kbd { display: inline-block; min-width: 1.7em; margin-left: 5px; padding: 2px .4em; border: 1px solid var(--line-2); color: var(--paper); font: inherit; font-weight: 700; text-align: center; white-space: nowrap; }
#efcFirstCard .big { font-size: 30px; font-weight: 700; text-transform: uppercase; }
#efcFirstCard .big dt { font-weight: 600; }
#efcFirstCard footer { display: flex; align-items: center; justify-content: space-between; gap: 24px; margin-top: 18px; color: var(--dim); font-size: 18px; }
#efcFirstCard button { flex: none; padding: 10px 0 10px 20px; position: relative; background: none; border: 0; color: var(--paper); font: 700 26px/1 var(--hud); text-transform: uppercase; cursor: pointer; }
#efcFirstCard button::before { content: ''; position: absolute; left: 0; top: 50%; width: 9px; height: 9px; margin-top: -5px; border-radius: 50%; background: var(--ally); }
#efcFirstCard button:focus, .kbnav #efcFirstCard button:focus, .padnav #efcFirstCard button:focus { outline: none; box-shadow: none; }
@media (max-height: 680px) { #efcFirstCard .fc { zoom: .86; } }
@media (min-height: 1200px) and (min-width: 1800px) { #efcFirstCard .fc { zoom: 1.333; } }
@media (min-height: 2000px) and (min-width: 3000px) { #efcFirstCard .fc { zoom: 2; } }`; document.head.appendChild(EFC_FC.css);
  }
  const el = EFC_FC.el = document.createElement('div'); el.id = 'efcFirstCard'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'efcFirstCardT');
  // (the hidden .efc-ov says a dialog is open: the mouse may come free without that being a pause, 50-efc-ui-raid.js)
  el.innerHTML = `<div class="efc-ov" style="display:none"></div><div class="fc"><h2 id="efcFirstCardT">You are the Resistance.</h2>
<p>They have taken your land. You are outmanned and outgunned.</p>
<p>Use ${esc(keyLabel(bindOf('w1')))} (listen) to sneak up on enemies, prepare ambushes, and extract with their weapons.</p>
<p class="free">Free Yantis!</p>
<dl>${efcFirstCardKeys().map(([how, keys, what], i) => `<div${i < 2 ? ' class="big"' : ''}><dt>${how}${keys.map((k) => ` <kbd>${esc(k)}</kbd>`).join('')}</dt><dd>${what}</dd></div>`).join('')}</dl>
<footer><span>All keyboard bindings are in the menu: Esc, then Settings, Controls.</span><button type="button">Space or click to begin</button></footer></div>`;
  document.body.appendChild(el); el.querySelector('button').focus({ preventScroll: true });
  EFC_FC.at = performance.now(); EFC_FC.pad = true;
}
/* go: by the player's hand, so the mouse can be taken with the same press */
function efcFirstCardClose(go) {
  if (!EFC_FC.el) return;
  EFC_FC.el.remove(); EFC_FC.el = null; if (!go) return;
  for (const k in KEYS) KEYS[k] = false;
  PL.noFireT = performance.now() + 300; LOCK.inputT = performance.now();
  if (MATCH.state === 'playing' && !pointerActive()) requestLock(true);
}
function efcFirstCardGate(e) {
  if (!EFC_FC.el || /^F\d+$/.test(e.code || '')) return;
  e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault();
  if ((e.type === 'mousedown' || ((e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat)) && efcFirstCardReady()) efcFirstCardClose(true);
}
addEventListener('keydown', efcFirstCardGate, true); addEventListener('mousedown', efcFirstCardGate, true);
for (const ev of ['match:left', 'raid:over']) efcOn(ev, () => efcFirstCardClose(false));
