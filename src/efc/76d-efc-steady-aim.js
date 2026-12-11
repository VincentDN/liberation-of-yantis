/* A1-A2 (Vincent, 11 Dec 2026): hold Shift while aiming down sights to steady the aim and zoom in a little. Ported from the engine's
   own breath hold for scoped rifles (PL.holding and PL.breath in src/08-player.js, the scope drift in applyCamera): the same hold, the
   same breath (4 s of hold, 5 s to refill), now on every sight. Irons, red dots and low optics get a gentler share of the scope's drift,
   so there is something to steady; the hold calms that drift, the gun's look lag and its walk bob, and eases the view in on top of the
   sight's own magnification. Run the breath out and the aim shakes harder until it has come back halfway; let go of Shift to hold again.
   Shift is the sprint key, which does nothing while aiming (ctlMove), so outside aim Shift still sprints. Settings (Gameplay, Aim):
   Steady aim on or off (off: the engine as it was, scopes only), Zoom while steadying on or off. Gamepad: L3 while aiming, as before. */
const EFC_STEADY = {
  adsSway: 0.4, // share of the scope drift that non-scoped sights get while aiming
  hold: 0.1, // share of the drift left at full steady (the engine used 0.08 on scopes)
  holdVm: 0.3, // share of the gun's look lag and walk bob left at full steady
  zoom: 0.86, // field of view multiplier at full steady (about 1.16x on top of the sight)
  ease: 7, // how fast steady eases in and out (1/s)
  drain: 4, refill: 5, // seconds of hold in a full breath, seconds to refill it (engine values)
  winded: 1.8, // drift multiplier right after the breath runs out, back to 1 once it has refilled to `recover`
  recover: 0.5,
  restart: 0.2, // breath needed to hold again after running out
  k: 0, // eased steady amount, 0 to 1
  out: false, // ran out of breath; set until it refills to `recover`
  release: false, // ran out while Shift was down: wait for a release before holding again
  aimed: false, bar: null,
};
Settings.efcSteadyAim ??= true;
Settings.efcSteadyZoom ??= true;

/* The hold key: Shift (or L3 on a gamepad), as the engine's scope breath read it */
function efcSteadyKey() {
  return !!((typeof KEYS !== 'undefined' && KEYS.ShiftLeft) || (typeof PAD !== 'undefined' && PAD.l3));
}

/* Called by the player update in place of the engine's scope-only breath (src/08-player.js): sets PL.holding and PL.breath */
function efcSteadyTick(dt, scoped) {
  const S = EFC_STEADY, on = Settings.efcSteadyAim !== false;
  const aimed = (S.aimed = !!(scoped || (on && !EFC_FREE_LOOK.active && VM.ads > 0.9 && !PL.knifeOut && !PL.nadeState)));
  const key = efcSteadyKey();
  if (!key) S.release = false;
  const can = PL.breath > 0 && !S.release && !(S.out && PL.breath < S.restart);
  PL.holding = aimed && key && can;
  PL.breath = clamp(PL.breath + (PL.holding ? -dt / S.drain : dt / S.refill), 0, 1);
  let ranOut = false;
  if (PL.holding && PL.breath <= 0) { S.out = true; S.release = true; PL.holding = false; ranOut = true; }
  if (S.out && PL.breath >= S.recover) S.out = false;
  S.k = damp(S.k, PL.holding ? 1 : 0, S.ease, dt);
  efcSteadyHud(aimed && !scoped && on);
  efcSteadySoundTick(PL.holding, ranOut); // breath and focus mix (76e-efc-steady-sound.js)
}

/* Aim drift share for applyCamera: 0 when not aiming; scopes get the full engine drift, other sights adsSway of it */
function efcSteadySway(scoped) {
  const S = EFC_STEADY;
  if (!S.aimed) return 0;
  if (!scoped && Settings.efcSteadyAim === false) return 0;
  const base = scoped ? 1 : S.adsSway;
  const wind = S.out ? lerp(S.winded, 1, clamp(PL.breath / S.recover, 0, 1)) : 1;
  return base * lerp(1, S.hold, S.k) * wind;
}

/* Viewmodel share of look lag and walk bob (vmStep, src/06-weapons.js) */
function efcSteadyVmK() {
  return lerp(1, EFC_STEADY.holdVm, EFC_STEADY.k);
}

/* Field of view multiplier for applyCamera */
function efcSteadyFov() {
  if (Settings.efcSteadyZoom === false || Settings.efcSteadyAim === false) return 1;
  return lerp(1, EFC_STEADY.zoom, EFC_STEADY.k);
}

/* Breath bar under the sight for non-scoped aim (scopes keep the engine's own bar): a thin grey line, shown only once some
   breath is spent, Claudov menu look (no colour, no stripes) */
function efcSteadyHud(show) {
  const S = EFC_STEADY;
  if (!S.bar) {
    if (typeof document === 'undefined') return;
    const hud = document.getElementById('hud'); if (!hud) return;
    const w = document.createElement('div'), i = document.createElement('i');
    w.id = 'efcSteadyBar';
    w.style.cssText = 'position:absolute;left:50%;top:calc(50% + 64px);width:96px;height:2px;margin-left:-48px;background:rgba(255,255,255,.14);pointer-events:none;opacity:0;transition:opacity .25s';
    i.style.cssText = 'display:block;height:100%;width:100%;background:rgba(225,225,225,.75);transform-origin:left center';
    w.appendChild(i); hud.appendChild(w); S.bar = w;
  }
  const vis = show && PL.breath < 0.995;
  S.bar.style.opacity = vis ? '1' : '0';
  if (vis) S.bar.firstChild.style.transform = `scaleX(${clamp(PL.breath, 0, 1).toFixed(3)})`;
}

/* A fresh raid starts with a full breath */
efcOn('raid:begin', () => { if (typeof PL !== 'undefined') PL.breath = 1; EFC_STEADY.k = 0; EFC_STEADY.out = EFC_STEADY.release = false; });
