/* LoYa: the moving pictures outside a raid (the title's workbench scene, the 3D workbench) keep 60 pictures a second on a weak graphics card (24 Dec
   2026, Vincent: "butter smooth 60fps no matter what the load is"). The raid already lowers its sharpness when the card cannot keep up (RQ.scale,
   01-core.js); these scenes always drew at the full sharpness of the screen. One efcSharp() per scene: call it with the time at every picture, and
   use the scale it gives. Slower than 54 pictures a second over 40 pictures: a step down, to half at the least. Two steps that bring nothing mean the
   card is not what holds it up (a slow processor, a 50 Hz screen): back to where it last helped, for good. The slowest tenth never counts (loading). It never goes back up by itself, so nothing pulses.
   Off with the player's own "Dynamic resolution" switch. The island map has the same rule: island/map/sharpness.js. */
const EFC_SHARP = { off: false, slow: 18.5, pictures: 40, step: 0.8, least: 0.5, gain: 0.92, test: false };
function efcSharp() {
  const C = EFC_SHARP; let k = 1, last = 0, n = 0, from = 0, good = 1, tries = 0, done = false; const seen = [];
  return (now) => {
    const ms = now - last; last = now;
    if (done || C.off || Settings.dynres === false || (navigator.webdriver && !C.test)) return done ? k : 1; // (a test's software renderer is always slow, and its pictures are looked at)
    if (!(ms > 0) || ms > 1000) { seen.length = n = 0; return k; } // the first picture, or the page was away
    if (n++ < 0) return k; // the pictures right after a change do not count
    seen.push(ms); if (n < C.pictures) return k;
    const calm = seen.sort((a, b) => a - b).slice(0, Math.ceil(n * 0.9)), mean = calm.reduce((a, b) => a + b) / calm.length; seen.length = 0; n = -5;
    if (tries && mean < from * C.gain) tries = 0; // it helped
    if (mean <= C.slow) return k;
    if (tries >= 2) { done = true; return (k = good); }
    if (k <= C.least) { done = true; return k; }
    if (!tries++) { from = mean; good = k; }
    return (k = Math.max(C.least, k * C.step));
  };
}
/* The fighter beside the stash and on the operator screen: 24 pictures a second while nobody turns them, to spare the raid. In the menu there is no
   raid, so every picture is drawn when that costs little (EFC_FLOW.ms of our own time, and a card that keeps up). S: the view, ms: what its last draw took. */
const EFC_FLOW = { ms: 6, gap: 42 };
function efcFlowCost(S, ms) { S.cost = S.cost === undefined ? ms : S.cost * 0.9 + ms * 0.1; if (EFC_BACK.waited !== S.waited) { S.held = S.waited === undefined ? 0 : 120; S.waited = EFC_BACK.waited; } else if (S.held > 0) S.held--; }
function efcFlowGap(S) { return MATCH.state === 'menu' && S.cost !== undefined && S.cost + EFC_BACK.put < EFC_FLOW.ms && !S.held ? 0 : EFC_FLOW.gap; }
