/* LoYa: one press of the use key (F, 'knife' in 08a-binds.js) belongs to one action (GREATEST.md W40). A takedown, a stab, a fallen friend,
   a crate, the enemy radio, a rocket crate, the range's tables, orders and the knife all sit on it. This file decides which one a press
   gets, before any of them hears it, and only that one shows its prompt.
   - A new action: efcUseAdd(id, order, ready). Its key listener acts only when efcUseIs(id), its prompt shows only when efcUseShow(id).
     Lower order wins. ready() says the action is possible now. tools/dev/efc/test-loya-keys.mjs fails for a listener that skips this.
   - The press keeps its owner until the key comes up, whatever comes into reach meanwhile. No owner: the engine's knife (08-player.js).
   - Held keys: the browser repeats keydown. A repeat whose first press was taken here used to reach the engine and draw the knife (or
     stand a prone player up) once the action ended. In a raid, repeats of the action keys go no further. */
const EFC_USE = { list: [], held: null, now: null, t: -1, stab: 2.4 }; // stab: m at which an enemy in front gets the knife, whatever else is in reach
const EFC_USE_ONCE = new Set(['KeyF', 'KeyC', 'KeyG', 'KeyR', 'KeyX', 'KeyH', 'KeyQ', 'KeyI', 'KeyU', 'KeyB', 'Digit1', 'Digit2', 'Digit3']); // canonical codes
function efcUseAdd(id, order, ready) { EFC_USE.list.push({ id, order, ready }); EFC_USE.list.sort((a, b) => a.order - b.order); }
function efcUsePick() { const u = EFC_USE.list.find((x) => x.ready()); return u ? u.id : 'knife'; }
function efcUseIs(id) { return EFC_USE.held === id; }
/* Whose prompt shows: the press under way, else the action a press would get (worked out once a step) */
function efcUseShow(id) {
  const U = EFC_USE; if (U.held) return U.held === id;
  if (U.t !== MATCH.time) { U.t = MATCH.time; U.now = efcUsePick(); }
  return U.now === id;
}
/* Both hands are on something: no mine or bandage meanwhile (orders are only words) */
function efcUseBusy() { return !!EFC_USE.held && EFC_USE.held !== 'orders' && EFC_USE.held !== 'knife'; }
function efcUseLabel() { return keyLabel(bindOf('knife')); }

efcUseAdd('stab', 20, () => { // an enemy in front of the blade: no searching his friend's pockets first
  const me = PL.ent; if (!me || !me.alive || me.efcDowned || PL.knifeT > 0) return false;
  const t = knifePick(); return !!t && !efcDowned(t) && t.pos.distanceTo(me.pos) <= EFC_USE.stab;
});

function efcUseKey(e) {
  const c = keyCanon(e.code);
  if (e.type === 'keyup') { if (c === 'KeyF') efcUseFree(); return; } // (the owner's own keyup goes by its own state)
  if (!efcRaidMode() || MATCH.state !== 'playing' || (typeof CHAT !== 'undefined' && CHAT.open) || EFC_UIR.panel) return;
  if (e.repeat) { if (EFC_USE_ONCE.has(c) && pointerActive()) { e.preventDefault(); e.stopImmediatePropagation(); } return; }
  if (c === 'KeyF') EFC_USE.held = efcUsePick();
}
function efcUseFree() { EFC_USE.held = null; EFC_USE.t = -1; }
addEventListener('keydown', efcUseKey, true); // the first of all raid key listeners: this file loads before them
addEventListener('keyup', efcUseKey, true);
addEventListener('blur', efcUseFree);
for (const ev of ['raid:begin', 'raid:over', 'match:left']) efcOn(ev, efcUseFree);
