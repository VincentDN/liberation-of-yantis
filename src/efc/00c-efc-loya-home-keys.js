/* LoYa: the camp's keys (98i-efc-loya-home.js). While you walk the camp only walking, looking, talking, leaving and the pause menu work.
   Its own early file: a window's capture listeners run in the order they were added, and this one has to come before every other. */
const EFC_HOME_WALK = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'KeyC', 'ControlLeft', 'Space', 'Escape']); // the default keys of these actions
function efcHomeKeyGate(e) {
  if (typeof EFC_HOME === 'undefined' || !EFC_HOME.on || MATCH.state !== 'playing' || (e.ctrlKey && e.code !== 'ControlLeft') || /^F\d+$/.test(e.code)) return;
  const c = keyCanon(e.code) || e.code, down = e.type === 'keydown';
  if (EFC_HOME_WALK.has(c)) return;
  if (!down && c !== 'KeyF') return; // letting go is always heard
  e.stopImmediatePropagation(); if (e.code !== 'F12') e.preventDefault();
  if (down && !e.repeat) efcHomeKey(c);
}
function efcHomeMouseGate(e) { if (typeof EFC_HOME !== 'undefined' && EFC_HOME.on && MATCH.state === 'playing' && pointerActive()) e.stopImmediatePropagation(); }
addEventListener('keydown', efcHomeKeyGate, true); addEventListener('keyup', efcHomeKeyGate, true);
addEventListener('mousedown', efcHomeMouseGate, true); addEventListener('wheel', efcHomeMouseGate, true);
