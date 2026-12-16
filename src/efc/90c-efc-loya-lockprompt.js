/* LoYa S17 (Vincent 9 and 11 Dec): the mouse-capture prompt reads "Click to play" until the player first takes the mouse in a match,
   then "Click to resume". The look (tall capitals over a dim veil, no panel, no hint line) is in shell.html. A match is told apart by
   its MATCH.events array, which startMatch (09-game.js) makes anew for every match. */
const EFC_LOCKP = { ev: null };
function efcLockPromptText() {
  const b = document.querySelector('#lockPrompt b');
  if (b) b.textContent = EFC_LOCKP.ev === MATCH.events ? 'Click to resume' : 'Click to play';
}
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === canvas) EFC_LOCKP.ev = MATCH.events; });
if (document.getElementById('lockPrompt')) {
  new MutationObserver(efcLockPromptText).observe(document.getElementById('lockPrompt'), { attributes: true, attributeFilter: ['class'] });
}
