/* Listening mode on hold 1 (LoYa roadmap S20, Vincent 8, 9 and 11 Dec 2026: "Y should always be available as a Last of Us style listening
   mode where you can also see nearby enemy silhouettes"). In a live raid (the range included), holding 1 (the Primary weapon key, bind 'w1';
   moved from Y on Vincent's word, 11 Dec: a tap still switches to the primary, only a hold of EFC_LISTEN.hold s listens; T stays slow-mo):
   - the world gets intense and close (Vincent, 11 Dec): AU.bus (footsteps, foley, voices) up by EFC_LISTEN.gain, footsteps up again by
     EFC_LISTEN.steps (sfxStep wrapper), the reverb send dried to EFC_LISTEN.verb; a radio squelch and a strap rustle as the hand goes to
     the radio, and slow audible breathing while held (the steady-aim breath recipe, 76e-efc-steady-sound.js, synthesised),
   - a slow dolly zoom as 1 goes down (Vincent, 11 Dec): over EFC_LISTEN.dolly.in s the world FOV widens while the weapon's narrows, the
     two pulling against each other, under one large drawn-in breath; a long exhale on release (factors on efcSteadyFov and vmFovAt,
     both wrapped once below; off with reduced motion; the breaths are synthesised, so there is no sample to credit),
   - an audible heartbeat while held (the engine's sfxHeart, as at low health),
   - the world darkens (TLOU II style): a screen-space veil drawn in the 3D pass, under
   - every hostile within EFC_LISTEN.range m, highlighted as a pale silhouette through walls, fading out towards the edge of that range
     (a second skinned mesh on the soldier's own skeleton, 06g-body.js makeSoldier, drawn without depth test after the veil),
   - Imperial text decodes into English: the radio intercept (50-efc-ui-radio.js) and the bark captions (50-efc-ui-barks.js) both show in
     the Imperial script until then (efcImperialMake / efcImperialAdvance below, the same left-to-right decode as the bodycam OSD).
   The player has a hand on the radio (Vincent, 11 Dec): in first person the rifle drops and cants, and the left hand leaves the handguard
   for a chest-strap radio at the bottom left of the view (a 'raidCheck' viewmodel action of kind 'listen' on the C1 hand solver,
   10-efc-weapon-check.js timelines, its clock held while 1 is held; efcListenPose). Aiming is blocked while listening, and aiming or
   firing snaps straight back to the weapon (listening stays off until 1 is pressed again). Reduced motion: no scramble, text decodes at once. Off when downed or dead. Solo and host alike:
   nothing here is replicated, it is what this player perceives. */
const EFC_LISTEN = {
  range: 30, // m: hostiles shown as silhouettes
  hold: 0.2, // s: the 1 key held this long listens; released sooner, it is a tap and switches to the primary weapon
  press: null, // { t, held } while the key is down
  gain: 2.0, // world bus while listening (about +6 dB)
  steps: 1.7, // footsteps on top of that
  verb: 0.15, // reverb send while listening (the engine's is 0.5): drier, closer
  veil: 0.68, // darkening of the world at the centre (more at the edges; blended in linear light, so it reads as about half)
  alpha: 0.55, // silhouette opacity at close range: highlighted over the darkened world
  color: 0xf4f1e8, // OSD ink
  veilK: 0, veilMesh: null, breathT: 0, breathIn: true, heartT: 0,
  dolly: { world: 1.12, gun: 0.86, in: 2.4, out: 0.6, k: 0 }, // FOV factors at full pull, ease times (s) (Vincent: 4x slower in, no tremble)
  heart: 0.8, // s between heartbeats
  on: false, block: false, ghosts: new Map(), el: null, gainSet: 1, log: null,
};

/* ---------- Imperial text (shared by the radio and the bark captions; LoYa S57: the occupiers speak Imperial) ---------- */
function efcImperialLetter(ch) { return /\p{L}/u.test(ch); }
function efcImperialCalm() { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; }
/* Fills node with text, one span per character, letters in the Imperial script */
function efcImperialMake(node, text) {
  text = String(text || ''); node.textContent = '';
  const spans = [...text].map((ch) => {
    const s = document.createElement('span'); s.textContent = ch;
    if (efcImperialLetter(ch)) s.className = 'efc-imp';
    node.appendChild(s); return s;
  });
  return { text: [...text], spans, prog: 0, step: -1, done: false };
}
/* Moves the decode front by dt over secs for a whole line: letters behind it are English, at it they flicker, ahead they stay Imperial.
   Returns true once, when the line is fully decoded. */
function efcImperialAdvance(o, dt, secs) {
  if (!o || o.done) return false;
  if (dt > 0) o.prog = efcImperialCalm() ? 1 : Math.min(1, o.prog + dt / secs);
  const step = Math.floor(o.prog * 40);
  if (step === o.step) return false;
  o.step = step;
  const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', n = o.spans.length;
  o.spans.forEach((s, i) => {
    const ch = o.text[i]; if (!efcImperialLetter(ch)) return;
    const start = (i / n) * 0.7;
    if (o.prog >= start + 0.3) { if (s.className) { s.className = ''; s.textContent = ch; } }
    else if (o.prog >= start && o.prog > 0) { s.className = Math.random() < 0.6 ? 'efc-imp' : 'efc-g'; s.textContent = L[(Math.random() * 26) | 0]; }
  });
  if (o.prog >= 1) { o.done = true; return true; }
  return false;
}

/* ---------- State ---------- */
/* The 1 key in a raid (08-player.js onKey): down starts a press, up ends it; a press released before EFC_LISTEN.hold s is a tap */
function efcListenKey(down) {
  const L = EFC_LISTEN;
  if (down) { L.press = { t: performance.now(), held: false }; return; }
  const p = L.press; L.press = null; L.block = false;
  if (p && !p.held) switchWeapon(0);
}
function efcListenHeld() {
  const p = EFC_LISTEN.press;
  if (p && !p.held && performance.now() - p.t >= EFC_LISTEN.hold * 1000) p.held = true;
  return !!(p && p.held);
}
function efcListenOn() { return efcListenWant(); } // live, so files that tick before this one see this frame's key
function efcListenWant() {
  const e = typeof PL !== 'undefined' && PL.ent;
  return efcListenHeld() && !EFC_LISTEN.block && efcRaidMode() && MATCH.state === 'playing'
    && !!e && e.alive && !e.efcDowned && !e.out;
}
function efcListenInit() {
  if (EFC_LISTEN.el || typeof document === 'undefined' || !$('hud')) return;
  const st = document.createElement('style');
  st.textContent = `
    @font-face { font-family: "EFC Imperial"; src: url("assets/fonts/efc-osd/EFC-Imperial.woff2") format("woff2"); font-display: block; }
    .efc-imp { font-family: "EFC Imperial", "EFC OSD", ui-monospace, monospace; }
    .efc-g { opacity: .7; }
    #efcListen { position: absolute; inset: 0; pointer-events: none; }`; /* state marker; the darkening is the 3D veil (efcListenVeil) */
  document.head.append(st);
  const el = document.createElement('div'); el.id = 'efcListen'; el.setAttribute('aria-hidden', 'true');
  $('hud').prepend(el); EFC_LISTEN.el = el;
}

/* ---------- Silhouettes ---------- */
function efcListenHostile(e) {
  const me = PL.ent;
  return !!(e && e !== me && !e.isPlayer && e.alive && !e.off && !e.inMecha && !allied(e, me) && e.model && e.model.lod && e.model.lod.lo);
}
function efcListenGhost(e) {
  const lo = e.model.lod.lo; let g = EFC_LISTEN.ghosts.get(e);
  if (g && (g.parent !== lo.parent || g.skeleton !== lo.skeleton)) { efcListenDrop(e); g = null; }
  if (!g) {
    const mat = new THREE.MeshBasicMaterial({ color: EFC_LISTEN.color, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
    g = new THREE.SkinnedMesh(lo.geometry, mat);
    g.bind(lo.skeleton, lo.bindMatrix);
    g.frustumCulled = false; g.renderOrder = 990; g.castShadow = false; g.receiveShadow = false; g.userData.noPrepass = true; g.userData.efcListen = true;
    lo.parent.add(g); EFC_LISTEN.ghosts.set(e, g);
  }
  if (g.geometry !== lo.geometry) g.geometry = lo.geometry; // a new outfit (soldierLook)
  return g;
}
function efcListenDrop(e) {
  const g = EFC_LISTEN.ghosts.get(e); if (!g) return;
  if (g.parent) g.parent.remove(g);
  g.material.dispose(); EFC_LISTEN.ghosts.delete(e);
}
function efcListenClear() { for (const e of [...EFC_LISTEN.ghosts.keys()]) efcListenDrop(e); }
function efcListenGhosts(on) {
  const L = EFC_LISTEN, me = PL.ent, seen = new Set();
  if (on && me) {
    for (const e of entities) {
      if (!efcListenHostile(e)) continue;
      const d = e.pos.distanceTo(me.pos); if (d > L.range) continue;
      const g = efcListenGhost(e), k = 1 - smoothstep(L.range * 0.65, L.range, d);
      g.material.opacity = L.alpha * k; g.visible = k > 0.01; seen.add(e);
    }
  }
  for (const [e, g] of L.ghosts) {
    if (seen.has(e)) continue;
    if (!e.alive || !e.model) efcListenDrop(e); else g.visible = false;
  }
}

/* ---------- Veil ---------- */
/* Screen-space quad in the world pass, transparent and without depth test, drawn before the silhouettes (renderOrder): the world goes
   dark and cold, a little more at the edges; the viewmodel and the HUD stay as they are */
function efcListenVeil(k) {
  const L = EFC_LISTEN;
  if (!L.veilMesh) {
    if (k <= 0 || typeof scene === 'undefined') return;
    const mat = new THREE.ShaderMaterial({
      uniforms: { k: { value: 0 }, a: { value: L.veil } }, transparent: true, depthTest: false, depthWrite: false, fog: false,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform float k; uniform float a; varying vec2 vUv;\n'
        + 'void main() { float d = distance(vUv, vec2(0.5)); gl_FragColor = vec4(0.015, 0.02, 0.03, k * min(0.92, a + 0.32 * smoothstep(0.2, 0.75, d))); }',
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    m.frustumCulled = false; m.renderOrder = 980; m.userData.noAO = true; m.userData.noPrepass = true; m.userData.efcListen = true;
    scene.add(m); L.veilMesh = m;
  }
  if (L.veilMesh.parent !== scene) scene.add(L.veilMesh); // a new map rebuilt the scene
  L.veilMesh.material.uniforms.k.value = k;
  L.veilMesh.visible = k > 0.003;
}

/* ---------- Sound ---------- */
function efcListenSound(on) {
  if (typeof AU === 'undefined' || !AU.ready || !AU.ctx || !AU.bus) return;
  const want = on ? EFC_LISTEN.gain : 1;
  if (EFC_LISTEN.gainSet === want && EFC_LISTEN.gainCtx === AU.ctx) return;
  EFC_LISTEN.gainSet = want; EFC_LISTEN.gainCtx = AU.ctx;
  const t = AU.ctx.currentTime;
  AU.bus.gain.setTargetAtTime(want, t, on ? 0.12 : 0.25);
  if (AU.verb) AU.verb.gain.setTargetAtTime(on ? EFC_LISTEN.verb : 0.5, t, on ? 0.15 : 0.3);
}
/* Footsteps while listening: louder again on top of the bus (the engine's sfxStep, wrapped once) */
const efcListenStepBase = sfxStep;
// eslint-disable-next-line no-global-assign
sfxStep = function (pos, gain = 0.3, surface = 'concrete') { return efcListenStepBase(pos, EFC_LISTEN.on ? gain * EFC_LISTEN.steps : gain, surface); };
/* Breath while held, the steady-aim recipe a little slower and louder (filtered noise, nz in 05-audio.js) */
function efcListenBreath(inhale) {
  if (typeof AU === 'undefined' || !AU.ready || !AU.ctx || typeof nz !== 'function') return;
  const t = AU.ctx.currentTime, v = 0.075, o = uiOut(1);
  if (inhale) { nz(o, t, 0.85, 'bandpass', 650, 1400, 1.1, v, 0.45); nz(o, t + 0.05, 0.7, 'highpass', 2300, 3000, 0.7, v * 0.3, 0.4); }
  else { nz(o, t, 1.1, 'bandpass', 1200, 420, 0.9, v * 0.85, 0.06); nz(o, t, 0.8, 'lowpass', 850, 300, 0.7, v * 0.5, 0.05); }
}
/* One large breath under the dolly: drawn in deep and slow as 1 goes down, let go long on release (filtered noise, as above) */
function efcListenBigBreath(inhale) {
  if (typeof AU === 'undefined' || !AU.ready || !AU.ctx || typeof nz !== 'function') return;
  const t = AU.ctx.currentTime + 0.08, o = uiOut(1);
  if (inhale) {
    nz(o, t, 1.9, 'bandpass', 480, 1500, 1.0, 0.16, 1.35); // throat and mouth, rising
    nz(o, t + 0.1, 1.8, 'highpass', 1900, 3600, 0.7, 0.05, 1.25); // air at the lips
    nz(o, t, 1.7, 'lowpass', 260, 520, 0.7, 0.09, 1.15); // chest filling
  } else {
    nz(o, t, 1.35, 'bandpass', 1400, 380, 0.9, 0.15, 0.07);
    nz(o, t, 1.15, 'lowpass', 820, 240, 0.7, 0.09, 0.06);
  }
}
/* The hand to the radio and back: a strap rustle, and a squelch as the set is keyed */
function efcListenFoley(on) {
  if (typeof AU === 'undefined' || !AU.ready || !AU.ctx || typeof nz !== 'function') return;
  const t = AU.ctx.currentTime, o = uiOut(1);
  nz(o, t, 0.22, 'bandpass', 2600, 1800, 0.8, 0.09, 0.02); // webbing and glove
  nz(o, t + 0.12, 0.18, 'bandpass', 1700, 2400, 0.9, 0.06, 0.02);
  // the set itself (Vincent's walkie-talkie in and out sounds, 50-efc-ui-radio.js efcRadioBeep)
  if (on) { if (!efcRadioBeep(o, t + 0.25, 'in')) efcRadioSquelch(o, t + 0.28, 0.22); }
  else efcRadioBeep(o, t + 0.05, 'out');
}

/* ---------- First-person pose ---------- */
/* Gun [t, x, y, z, pitch, yaw, roll] and left hand [t, x, y, z, frame (3: from the handguard grip), blend, pose, carry]: the rifle drops and
   cants, the left hand comes back to the chest at the bottom left of the view and closes on the radio. Symmetric: in to EFC_LISTEN.pose.in,
   held there, then the same way back. */
EFC_LISTEN.pose = { in: 0.32, dur: 0.64 };
EFC_WEAPON_CHECK_TIMELINES.listen = {
  dur: EFC_LISTEN.pose.dur, ev: [],
  gun: [[0, 0, 0, 0, 0, 0, 0], [0.32, 0.015, -0.04, 0, -0.12, -0.04, -0.14], [0.64, 0, 0, 0, 0, 0, 0]],
  lh: [[0, 0, 0, 0, 3, 0, 2, 0], [0.12, 0, -0.03, 0.04, 3, 1, 3, 0], [0.32, -0.21, -0.035, 0.24, 3, 1, 2, 0],
    [0.52, 0, -0.03, 0.04, 3, 1, 3, 0], [0.64, 0, 0, 0, 3, 0, 2, 0]],
};
function efcListenPoseData() { return VM.action === 'raidCheck' && VM.actionData && VM.actionData.kind === 'listen' ? VM.actionData : null; }
function efcListenPose(on) {
  const D = efcListenPoseData(), P = EFC_LISTEN.pose;
  if (on) {
    if (D || VM.action || PL.reload || PL.knifeOut || PL.nadeState || PL.boltT > 0 || !curW()) return;
    const data = { kind: 'listen' };
    data.efcClock = (dur) => (data.returnStart === undefined ? Math.min(VM.actionT, P.in)
      : Math.min(dur, dur - data.returnFrom + (VM.actionT - data.returnStart)));
    vmStartAction('raidCheck', Infinity, data);
  } else if (D && D.returnStart === undefined) {
    D.returnFrom = Math.min(VM.actionT, P.in); D.returnStart = VM.actionT;
    VM.actionDur = VM.actionT + D.returnFrom;
  }
}
/* Snap back: the pose goes at once */
function efcListenPoseDrop() { if (efcListenPoseData()) efcWeaponCheckResetPose(); }

/* ---------- Dolly zoom ---------- */
function efcListenDollyStep(on, dt) {
  const D = EFC_LISTEN.dolly;
  if (efcImperialCalm()) { D.k = 0; return; }
  D.k = clamp(D.k + (on ? dt / D.in : -dt / D.out), 0, 1);
}
/* Eased pull, 0 to 1 */
function efcListenDollyPull() { const k = EFC_LISTEN.dolly.k; return k * k * (3 - 2 * k); }
function efcListenWorldFov() { const D = EFC_LISTEN.dolly; return D.k ? lerp(1, D.world, efcListenDollyPull()) : 1; }
function efcListenGunFov() { const D = EFC_LISTEN.dolly; return D.k ? lerp(1, D.gun, efcListenDollyPull()) : 1; }
const efcListenSteadyFovBase = efcSteadyFov;
// eslint-disable-next-line no-global-assign
efcSteadyFov = function () { return efcListenSteadyFovBase() * efcListenWorldFov(); };
const efcListenVmFovBase = vmFovAt;
// eslint-disable-next-line no-global-assign
vmFovAt = function (base, ads) { return efcListenVmFovBase(base, ads) * efcListenGunFov(); };

/* ---------- Frame ---------- */
function efcListenSet(on, dt = 0) {
  const L = EFC_LISTEN;
  if (on !== L.on) {
    L.on = on; if (L.log) L.log.push({ t: MATCH.time, k: on ? 'on' : 'off' }); efcEmit('listen:change', on);
    efcListenFoley(on); efcListenBigBreath(on); L.breathT = 2.7; L.breathIn = false; L.heartT = 0.25; // the slow breathing picks up after the big one
  }
  if (on && (L.breathT -= dt) <= 0) { efcListenBreath(L.breathIn); L.breathT = L.breathIn ? 1.5 : 1.9; L.breathIn = !L.breathIn; }
  if (on && (L.heartT -= dt) <= 0) { if (!(PL.ent && PL.ent.health < 40)) sfxHeart(); L.heartT = L.heart; } // below 40 the engine beats already
  efcListenDollyStep(on, dt);
  L.veilK = efcImperialCalm() ? (on ? 1 : 0) : clamp(L.veilK + (on ? dt / 0.25 : -dt / 0.35), 0, 1);
  efcListenVeil(L.veilK);
  if (L.el) L.el.classList.toggle('on', on);
  if (on) PL.adsWant = false; // a hand on the radio
  efcListenPose(on);
  efcListenGhosts(on);
  efcListenSound(on);
}
efcOn('tick', (dt) => {
  if (EFC_LISTEN.press && typeof KEYS !== 'undefined' && !KEYS.Digit1) { EFC_LISTEN.press = null; EFC_LISTEN.block = false; } // key lost (blur)
  if (!EFC_LISTEN.on && !EFC_LISTEN.ghosts.size && !EFC_LISTEN.veilK && !EFC_LISTEN.dolly.k && !efcListenWant()) return;
  efcListenSet(efcListenWant(), dt || 0);
});
/* Aim or fire: straight back to the weapon */
if (typeof addEventListener === 'function') addEventListener('mousedown', (ev) => {
  if (!EFC_LISTEN.on || (ev.button !== 0 && ev.button !== 2)) return;
  EFC_LISTEN.block = true; efcListenSet(false); efcListenPoseDrop();
  if (ev.button === 2 && !adsToggleMode()) PL.adsWant = true;
}, true);
function efcListenReset() { efcListenPoseDrop(); EFC_LISTEN.dolly.k = 0; EFC_LISTEN.veilK = 0; efcListenVeil(0); EFC_LISTEN.on = false; EFC_LISTEN.block = false; EFC_LISTEN.press = null; if (EFC_LISTEN.el) EFC_LISTEN.el.classList.remove('on'); efcListenClear(); efcListenSound(false); }
efcOn('ui:init', efcListenInit);
efcOn('raid:begin', () => { efcListenInit(); efcListenReset(); });
efcOn('raid:over', efcListenReset);
efcOn('match:left', efcListenReset);
