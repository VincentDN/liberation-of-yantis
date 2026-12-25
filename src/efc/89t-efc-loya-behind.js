/* LoYa: the raid behind the open inventory (and the loot panel). The panel fills the whole window and lets 2 % of what is behind it through: a white
   wall there makes the page 5 of 255 steps lighter, a man running past less than one. The raid was still drawn in full, as many times a second as
   the screen could show. Now it is drawn EFC_BEHIND.hz times a second while a panel is open, and the last picture stays up in between.
   Only the drawing waits: the soldiers, your health, the sounds, the messages and the places of everything go on at every step, and the first
   picture after the panel closes is a new one. EFC_BEHIND.off = true: the old way (for comparing). */
const EFC_BEHIND = { off: false, hz: 10, skip: false, at: -1e9, w: 0, h: 0, drawn: 0, kept: 0, was: false };
/* The firing range's workbench hides all of the range: a solid screen over the whole window, with its own 3D picture to pay for */
function efcBehindBench() { return !!EFC_BENCH.dialog && EFC_BENCH.dialog.open; }
function efcBehindCovered() { return !EFC_BEHIND.off && (!!EFC_UIR.panel || efcBehindBench()) && MATCH.state === 'playing' && !KC.active && !EFC_BENCH_BOOT; }
/* Decided once a picture, in the game's own loop: whoever calls renderFrame outside it always gets one */
const efcBehindFrame0 = frame;
frame = function (now) { // eslint-disable-line no-func-assign
  const B = EFC_BEHIND, cv = renderer.domElement, on = efcBehindCovered();
  if (B.was && !on && SHADOW_STAGGER.p[0]) SHADOW_STAGGER.p[0].setScalar(1e9); // closed: the near shadows are due at once
  B.was = on; B.skip = on && now - B.at < 1000 / B.hz - 1 && cv.width === B.w && cv.height === B.h; // (a window that changed size is empty)
  try { return efcBehindFrame0(now); } finally { B.skip = false; }
};
/* Everything round the drawing is done as ever (the bones and guns get their places there, and shots start from them); only the passes are left out */
const efcBehindRender0 = renderFrame;
renderFrame = function (dt) { // eslint-disable-line no-func-assign
  const B = EFC_BEHIND;
  if (!B.skip) { B.drawn++; B.at = lastT; B.w = renderer.domElement.width; B.h = renderer.domElement.height; return efcBehindRender0(dt); }
  const draw = composer.render; composer.render = () => {}; B.kept++;
  try { return efcBehindRender0(dt); } finally { composer.render = draw; }
};
/* The shadow maps take their turns by the pictures that are drawn */
const efcBehindShadows0 = updateShadows;
updateShadows = function () { return EFC_BEHIND.skip ? undefined : efcBehindShadows0(); }; // eslint-disable-line no-func-assign
/* Automatic quality learns nothing from pictures that were not drawn: it stays as it was when the panel opened */
const efcBehindDyn0 = updateDynRes;
updateDynRes = function (now, interval, cpu) { // eslint-disable-line no-func-assign
  if (!efcBehindCovered()) return efcBehindDyn0(now, interval, cpu);
  if (GPUT) { const ms = GPUT.ms; GPUT.poll(); GPUT.ms = ms; }
  DYN.win.length = 0; efcEaseClear(); return undefined;
};
