/* Listening mode on hold Y (LoYa roadmap S20, Vincent 8, 9 and 11 Dec 2026: "Y should always be available as a Last of Us style listening
   mode where you can also see nearby enemy silhouettes"). In a live raid (the range included), holding Y (bind 'radioDecode', rebindable
   in Controls; T stays slow-mo):
   - the world around gets louder (AU.bus, the footsteps, foley and voices bus, up by EFC_LISTEN.gain; the gun buses are left alone),
   - every hostile within EFC_LISTEN.range m shows as a faint pale silhouette, through walls, fading out towards the edge of that range
     (a second skinned mesh on the soldier's own skeleton, 06g-body.js makeSoldier, drawn without depth test),
   - the screen edges dim a little,
   - Yantian text decodes into English: the radio intercept (50-efc-ui-radio.js) and the bark captions (50-efc-ui-barks.js) both show in
     the Yantis script until then (efcYantisMake / efcYantisAdvance below, the same left-to-right decode as the bodycam OSD).
   The player has a hand on the radio (Vincent, 11 Dec): in first person the rifle drops and cants, and the left hand leaves the handguard
   for a chest-strap radio at the bottom left of the view (a 'raidCheck' viewmodel action of kind 'listen' on the C1 hand solver,
   10-efc-weapon-check.js timelines, its clock held while Y is held; efcListenPose). Aiming is blocked while listening, and aiming or
   firing snaps straight back to the weapon (listening stays off until Y is pressed again). Reduced motion: no scramble, text decodes at once. Off when downed or dead. Solo and host alike:
   nothing here is replicated, it is what this player perceives. */
BIND_DEFS.push(['radioDecode', 'KeyY', 'Listen in and decode enemy speech (hold)']);
bindRebuild();
const EFC_LISTEN = {
  range: 30, // m: hostiles shown as silhouettes
  gain: 1.8, // world bus while listening (about +5 dB)
  alpha: 0.14, // silhouette opacity at close range (faint, Vincent's 8 Dec card)
  color: 0xd8d5cc, // OSD ink, a little dimmer
  on: false, block: false, ghosts: new Map(), el: null, gainSet: 1, log: null,
};

/* ---------- Yantis text (shared by the radio and the bark captions) ---------- */
function efcYantisLetter(ch) { return /\p{L}/u.test(ch); }
function efcYantisCalm() { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; }
/* Fills node with text, one span per character, letters in the Yantis script */
function efcYantisMake(node, text) {
  text = String(text || ''); node.textContent = '';
  const spans = [...text].map((ch) => {
    const s = document.createElement('span'); s.textContent = ch;
    if (efcYantisLetter(ch)) s.className = 'efc-y';
    node.appendChild(s); return s;
  });
  return { text: [...text], spans, prog: 0, step: -1, done: false };
}
/* Moves the decode front by dt over secs for a whole line: letters behind it are English, at it they flicker, ahead they stay Yantis.
   Returns true once, when the line is fully decoded. */
function efcYantisAdvance(o, dt, secs) {
  if (!o || o.done) return false;
  if (dt > 0) o.prog = efcYantisCalm() ? 1 : Math.min(1, o.prog + dt / secs);
  const step = Math.floor(o.prog * 40);
  if (step === o.step) return false;
  o.step = step;
  const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', n = o.spans.length;
  o.spans.forEach((s, i) => {
    const ch = o.text[i]; if (!efcYantisLetter(ch)) return;
    const start = (i / n) * 0.7;
    if (o.prog >= start + 0.3) { if (s.className) { s.className = ''; s.textContent = ch; } }
    else if (o.prog >= start && o.prog > 0) { s.className = Math.random() < 0.6 ? 'efc-y' : 'efc-g'; s.textContent = L[(Math.random() * 26) | 0]; }
  });
  if (o.prog >= 1) { o.done = true; return true; }
  return false;
}

/* ---------- State ---------- */
function efcListenOn() { return efcListenWant(); } // live, so files that tick before this one see this frame's key
function efcListenWant() {
  const e = typeof PL !== 'undefined' && PL.ent;
  return !!(typeof KEYS !== 'undefined' && KEYS.KeyY) && !EFC_LISTEN.block && efcRaidMode() && MATCH.state === 'playing'
    && !!e && e.alive && !e.efcDowned && !e.out;
}
function efcListenInit() {
  if (EFC_LISTEN.el || typeof document === 'undefined' || !$('hud')) return;
  const st = document.createElement('style');
  st.textContent = `
    .efc-y { font-family: "EFC Yantis", "EFC OSD", ui-monospace, monospace; }
    .efc-g { opacity: .7; }
    #efcListen { position: absolute; inset: 0; pointer-events: none; opacity: 0; transition: opacity .25s;
      background: radial-gradient(ellipse at 50% 50%, transparent 45%, rgba(8,10,9,.42) 100%); }
    #efcListen.on { opacity: 1; }
    body #hud.efc-raid.efc-hud-bodycam > #efcListen { visibility: visible; }
    @media (prefers-reduced-motion: reduce) { #efcListen { transition: none; } }`;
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

/* ---------- Sound ---------- */
function efcListenSound(on) {
  if (typeof AU === 'undefined' || !AU.ready || !AU.ctx || !AU.bus) return;
  const want = on ? EFC_LISTEN.gain : 1;
  if (EFC_LISTEN.gainSet === want && EFC_LISTEN.gainCtx === AU.ctx) return;
  EFC_LISTEN.gainSet = want; EFC_LISTEN.gainCtx = AU.ctx;
  AU.bus.gain.setTargetAtTime(want, AU.ctx.currentTime, on ? 0.12 : 0.25);
}

/* ---------- First-person pose ---------- */
/* Gun [t, x, y, z, pitch, yaw, roll] and left hand [t, x, y, z, frame (3: from the handguard grip), blend, pose, carry]: the rifle drops and
   cants, the left hand comes back to the chest at the bottom left of the view and closes on the radio. Symmetric: in to EFC_LISTEN.pose.in,
   held there, then the same way back. */
EFC_LISTEN.pose = { in: 0.32, dur: 0.64 };
EFC_WEAPON_CHECK_TIMELINES.listen = {
  dur: EFC_LISTEN.pose.dur, ev: [],
  gun: [[0, 0, 0, 0, 0, 0, 0], [0.32, 0.015, -0.04, 0, -0.12, -0.04, -0.14], [0.64, 0, 0, 0, 0, 0, 0]],
  lh: [[0, 0, 0, 0, 3, 0, 2, 0], [0.12, 0, -0.03, 0.04, 3, 1, 3, 0], [0.32, -0.26, -0.06, 0.24, 3, 1, 2, 0],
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

/* ---------- Frame ---------- */
function efcListenSet(on) {
  const L = EFC_LISTEN;
  if (on !== L.on) { L.on = on; if (L.log) L.log.push({ t: MATCH.time, k: on ? 'on' : 'off' }); efcEmit('listen:change', on); }
  if (L.el) L.el.classList.toggle('on', on);
  if (on) PL.adsWant = false; // a hand on the radio
  efcListenPose(on);
  efcListenGhosts(on);
  efcListenSound(on);
}
efcOn('tick', () => {
  if (typeof KEYS !== 'undefined' && !KEYS.KeyY) EFC_LISTEN.block = false;
  if (!EFC_LISTEN.on && !EFC_LISTEN.ghosts.size && !efcListenWant()) return;
  efcListenSet(efcListenWant());
});
/* Aim or fire: straight back to the weapon */
if (typeof addEventListener === 'function') addEventListener('mousedown', (ev) => {
  if (!EFC_LISTEN.on || (ev.button !== 0 && ev.button !== 2)) return;
  EFC_LISTEN.block = true; efcListenSet(false); efcListenPoseDrop();
  if (ev.button === 2 && !adsToggleMode()) PL.adsWant = true;
}, true);
function efcListenReset() { efcListenPoseDrop(); EFC_LISTEN.on = false; EFC_LISTEN.block = false; if (EFC_LISTEN.el) EFC_LISTEN.el.classList.remove('on'); efcListenClear(); efcListenSound(false); }
efcOn('ui:init', efcListenInit);
efcOn('raid:begin', () => { efcListenInit(); efcListenReset(); });
efcOn('raid:over', efcListenReset);
efcOn('match:left', efcListenReset);
