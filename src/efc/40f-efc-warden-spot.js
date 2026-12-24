/* S40 Spot, then aggro (Sheepdog 11 Dec, Vincent): a Warden who was not on alert and first sees you does not open fire at once. He
   radios what he saw ("Echo, I think I see movement, investigating"), shows a "!" over his head, aims at you, and holds fire for a spot
   delay; then the engine's fight starts as before. Hooked into efcWardenReact (40-efc-wardens.js, botSense's reaction time seam), so it
   only applies where that one does: a post Warden, not warned, nothing seen for 6 s. Host (or solo) decides.
   The delay reads the difficulty row (efcAiDiff(b), 95-efc-loya-difficulty.js): EFC.cfg.spotDelay at Casual, scaled by the square root of
   the row's reaction time against Casual's, so the presets (Easy about 2 s, Skynet about 1 s) and the reaction slider move it; plus a
   little more for distance. Nothing at point-blank range (spotMin). A hit or a shot from you at close range ends the hold.
   The radio line goes on the enemy net (efcEmit 'radio:intercept', in Yantis until decoded on hold 1, S20); one line per spotMsgGap s. */
Object.assign(EFC.cfg, { spotOn: true, spotDelay: 1.6, spotMin: 8, spotFar: 0.012, spotMax: 3.2, spotMsgGap: 6, spotMark: true });
const EFC_SPOT = {
  lines: ['Echo, I think I see movement. Investigating.', 'Actual, tango spotted. Checking.', 'Wait, what\'s that?', 'Movement on my side. Checking it.', 'Hold on. I see something.'],
  lastMsg: -99, n: 0, log: null, tex: null,
};
/* The hold in seconds for Warden b first seeing human foe at now (0: none) */
function efcWardenSpotDelay(b, foe) {
  if (EFC.cfg.spotOn === false || !efcIsHumanEnt(foe) || b.efcMarksman) return 0;
  const d = hyp(foe.pos.x - b.pos.x, foe.pos.z - b.pos.z); if (d < EFC.cfg.spotMin) return 0;
  const D = efcAiDiff(b), C = DIFF[1], k = Math.sqrt(((D.react[0] + D.react[1]) / 2) / ((C.react[0] + C.react[1]) / 2));
  return Math.min(EFC.cfg.spotMax, EFC.cfg.spotDelay * k + (d - EFC.cfg.spotMin) * EFC.cfg.spotFar);
}
/* From efcWardenReact: start the hold and its telegraph; returns the seconds to add to the reaction time */
function efcWardenSpotStart(b, foe, now) {
  const t = efcWardenSpotDelay(b, foe); if (!(t > 0)) return 0;
  b.efcSpotHold = { foe, t0: now, until: now + t, hurt: b.lastHitT };
  let line = '';
  if (now - EFC_SPOT.lastMsg >= EFC.cfg.spotMsgGap) {
    EFC_SPOT.lastMsg = now; line = EFC_SPOT.lines[EFC_SPOT.n++ % EFC_SPOT.lines.length];
    efcEmit('radio:intercept', { text: line, secs: 0 });
  }
  if (EFC_SPOT.log) EFC_SPOT.log.push({ k: 'spot', n: b.name, t: now, hold: +t.toFixed(2), d: +hyp(foe.pos.x - b.pos.x, foe.pos.z - b.pos.z).toFixed(1), line });
  return t;
}
/* Every tick (host): a hit, or the foe firing within 15 m, ends the hold; the "!" follows the head while it lasts */
function efcWardenSpotTick() {
  const now = MATCH.time;
  for (const b of entities) {
    const H = b.efcSpotHold; if (!H) { if (b.efcSpotMark) b.efcSpotMark.visible = false; continue; }
    const foe = H.foe, close = foe && now - (foe.lastShotT ?? -99) < 0.2 && hyp(foe.pos.x - b.pos.x, foe.pos.z - b.pos.z) < 15;
    if (!b.alive || now >= H.until || b.lastHitT !== H.hurt || close || b.target !== foe) {
      if (b.alive && now < H.until && (b.lastHitT !== H.hurt || close)) { b.reactT = Math.min(b.reactT, 0.15); if (EFC_SPOT.log) EFC_SPOT.log.push({ k: 'break', n: b.name, t: now }); }
      b.efcSpotHold = null; if (b.efcSpotMark) b.efcSpotMark.visible = false; continue;
    }
    if (EFC.cfg.spotMark !== false && b.model && b.model.root && b.model.root.visible) efcWardenSpotMark(b, now - H.t0);
  }
}
/* The "!" over his head: a small camera-facing sprite, white with a dark edge (no colour stripe), pops in and holds */
function efcWardenSpotMark(b, age) {
  let m = b.efcSpotMark;
  if (!m) { m = b.efcSpotMark = new THREE.Sprite(efcWardenSpotMat()); m.renderOrder = 999; m.name = 'spot mark'; scene.add(m); }
  const h = entHead(b, new V3()), still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const s = still ? 1 : Math.min(1, 0.4 + age * 4);
  m.position.set(h.x, h.y + 0.55, h.z); m.scale.set(0.22 * s, 0.44 * s, 1); m.visible = true;
}
function efcWardenSpotMat() {
  if (!EFC_SPOT.tex) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
    g.font = 'bold 104px "Barlow Condensed", Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 10; g.strokeStyle = 'rgba(20,20,20,0.85)'; g.strokeText('!', 32, 68); g.fillStyle = '#f2f2ee'; g.fillText('!', 32, 68);
    EFC_SPOT.tex = new THREE.CanvasTexture(c);
  }
  return new THREE.SpriteMaterial({ map: EFC_SPOT.tex, depthTest: false, transparent: true });
}
efcOn('raid:warm', (W) => W.object(new THREE.Sprite(EFC_SPOT.warm ??= efcWardenSpotMat()))); // its shader is built on the loading screen (89f)
efcOn('tick', () => { if (efcIsHost()) efcWardenSpotTick(); });
function efcWardenSpotReset() {
  EFC_SPOT.lastMsg = -99; EFC_SPOT.n = 0;
  if (typeof entities !== 'undefined') for (const e of entities) { e.efcSpotHold = null; if (e.efcSpotMark) { scene.remove(e.efcSpotMark); e.efcSpotMark = null; } }
}
efcOn('raid:begin', efcWardenSpotReset);
efcOn('match:left', efcWardenSpotReset);
efcProvide('warden:spot', (b) => (b && b.efcSpotHold ? { until: b.efcSpotHold.until, t0: b.efcSpotHold.t0 } : null));
