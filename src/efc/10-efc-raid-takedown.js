/* Silent melee takedown (LoYa, Vincent 11 Dec 2026: "Press F to melee an enemy from behind, instant silent kill"). In a raid, the knife key
   (F, rebindable) on a hostile that stands within EFC_TAKEDOWN.range m, with the player in its rear arc and the hostile unaware of him,
   plays the engine's knife stab (knife(), 08-player.js) on that hostile and kills it whatever its armour or elite cut. If no other hostile
   sees it happen, it is silent: no radio call or man-down bark from its post (40-efc-wardens.js, 45g-efc-pain.js) and the engine's death
   note (botDeathNote: allies within 25 m turn to the killer) is undone. A witness gets the normal loud death.
   F priority: with a valid target the takedown wins over a container prompt and over the plain knife; without one, F does what it did
   (search the container in reach, or the engine's knife: tap to stab, hold to draw). A prompt "F Takedown" shows while a target is valid.
   Host authority: only the machine that simulates the hostile (solo or host) takes it down; a guest keeps the plain knife.
   Works wherever raid rules run, the Tutorial & Firing Range arena included (Vincent 11 Dec: no takedown seen there).
   The takedown reads as its own move, not the plain knife swipe (Vincent 11 Dec): the hostile stops, the view locks onto its neck,
   time drops to EFC_TAKEDOWN.slow for the stab and the fall, the stab lands with a heavy view punch and the body slumps forward
   instead of being thrown. */
const EFC_TAKEDOWN = {
  range: 2.0, // m, horizontal (the engine's stab lands under 2.2 m and lunges past 1.1 m)
  rear: -0.2, // dot of the hostile's facing and the way to the player: below this he is behind it (about 155 degrees of rear arc)
  aware: 1, // the hostile has not spotted the player (engine botSense awareness under 1), and does not have him in sight
  aimDot: 0.5, // the view must point at the hostile's chest within about 60 degrees
  witnessR: 30, // m: a mate this close that sees the body fall makes it loud
  witnessCone: 1.0, // rad: half view cone of a witness (the engine's sharp-to-blurred band)
  hearR: 3, // m: a mate this close hears it whatever it faces
  live: 1.5, // s: how long a started takedown keeps its target flag (the stab lands after about 0.2 s)
  target: null, // the valid target this frame (prompt, key)
  keyDown: false, // the F press was taken by a takedown: its keyup is swallowed too
  snap: null, // allies' state before the engine's death note, restored if the kill stays silent
  filter: false,
  slow: 0.4, // time scale during the move (78-efc-slowmo.js multiplies it in)
  hold: 0.45, // s of game time the slow lasts after the stab lands
  ease: 0.12, // s (real) to ease time in and out
  scale: 1,
  seq: null, // the move under way: { t: hostile, t0, hitT }
  log: null, // tests: [] to record takedowns
  el: null,
};

/* ---------- Target ---------- */
function efcTakedownCanAct() {
  const P = typeof PL !== 'undefined' ? PL : null, e = P && P.ent;
  if (!efcRaidMode() || !efcIsHost() || !e || !e.alive || e.efcDowned || e.efcProne || e.out || MATCH.state !== 'playing') return false;
  if (P.knifeT > 0 || P.nadeState || KS.mode || playHold() || !pointerActive()) return false;
  if (typeof EFC_UIR !== 'undefined' && EFC_UIR.panel) return false; // inventory or loot panel open: F belongs to it
  return !(typeof efcUiOverlayOpen === 'function' && efcUiOverlayOpen());
}
const _tdA = new V3(), _tdB = new V3();
function efcTakedownValid(t, me) {
  if (!t || !t.alive || t.off || t.isPlayer || t.isRemote || t.inMecha || allied(t, me)) return false;
  const dx = me.pos.x - t.pos.x, dz = me.pos.z - t.pos.z, d = hyp(dx, dz);
  if (d > EFC_TAKEDOWN.range || d < 1e-3 || Math.abs(me.pos.y - t.pos.y) > 1.2) return false;
  const yaw = t.lookYaw !== undefined ? t.lookYaw : t.yaw;
  if ((-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / d > EFC_TAKEDOWN.rear) return false; // not behind it
  if ((t.visible && t.target === me) || (t.aw && (t.aw.get(me) || 0) >= EFC_TAKEDOWN.aware)) return false; // it has him in sight
  const c = entChest(t, _tdA), to = _tdB.subVectors(c, camera.position);
  if (to.normalize().dot(camFwd(new V3())) < EFC_TAKEDOWN.aimDot) return false;
  return lineClear(camera.position, c);
}
function efcTakedownPick() {
  if (!efcTakedownCanAct()) return null;
  const me = PL.ent; let best = null, bd = 1e9;
  for (const t of entities) {
    if (!efcTakedownValid(t, me)) continue;
    const d = t.pos.distanceTo(me.pos); if (d < bd) { bd = d; best = t; }
  }
  return best;
}

/* ---------- The stab ---------- */
function efcTakedownStart(t) {
  if (!t || !efcTakedownCanAct()) return false;
  efcTakedownFilterOn();
  knife(); // the engine's stab: lunge, aim pull, blade sound, hit at KNIFE_HIT of the swing (08-player.js)
  if (!(PL.knifeT > 0)) return false;
  PL.knifeTarget = t; // this hostile, not whatever knifePick found first
  t.efcTakedownT = MATCH.time;
  VM.lower = Math.max(VM.lower || 0, 0.55); VM.lowerRate = 40; // the gun snaps out of view: only the blade is in the shot
  t.vel.set(0, 0, 0); t.path = null; t.goal = null; t.decideT = Math.max(t.decideT || 0, 1.5); // caught: it stops where it stands
  EFC_TAKEDOWN.seq = { t, t0: MATCH.time, hitT: null };
  if (EFC_TAKEDOWN.log) EFC_TAKEDOWN.log.push({ k: 'start', t: MATCH.time, name: t.name });
  efcEmit('takedown:start', t);
  return true;
}
function efcTakedownMarked(v, a) { return !!(v && a && typeof PL !== 'undefined' && a === PL.ent && v.efcTakedownT !== undefined && MATCH.time - v.efcTakedownT < EFC_TAKEDOWN.live); }

/* A mate of the victim that sees it fall (or stands close enough to hear it) */
function efcTakedownWitness(v) {
  const me = PL.ent, eye = new V3(), c = entChest(v, new V3());
  for (const o of entities) {
    if (o === v || !o.alive || o.off || o.isPlayer || o.isRemote || !allied(o, v)) continue;
    const dx = v.pos.x - o.pos.x, dz = v.pos.z - o.pos.z, d = hyp(dx, dz);
    if (d > EFC_TAKEDOWN.witnessR) continue;
    if (o.visible && o.target === me) return o; // already fighting the player
    if (d < EFC_TAKEDOWN.hearR) return o;
    const yaw = o.lookYaw !== undefined ? o.lookYaw : o.yaw, facing = (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / (d || 1);
    if (Math.acos(clamp(facing, -1, 1)) > EFC_TAKEDOWN.witnessCone) continue;
    if (lineClear(entEye(o, eye), c)) return o;
  }
  return null;
}

/* Lethal whatever the armour or elite cut: a filter at the end of the 'damage' chain (added once, when every package has loaded its own) */
function efcTakedownDamage(dmg, v, a) {
  if (!efcRaidMode() || !efcTakedownMarked(v, a)) return undefined;
  const w = efcTakedownWitness(v);
  v.efcSilentT = w ? undefined : MATCH.time;
  EFC_TAKEDOWN.snap = w ? null : { v, t: MATCH.time, mates: efcTakedownSnap(v) };
  if (EFC_TAKEDOWN.log) EFC_TAKEDOWN.log.push({ k: 'hit', t: MATCH.time, name: v.name, silent: !w, witness: w ? w.name : null });
  efcTakedownLand(v);
  return Math.max(dmg, v.health + 100);
}
function efcTakedownFilterOn() {
  if (EFC_TAKEDOWN.filter) return;
  EFC_TAKEDOWN.filter = true; efcOn('damage', efcTakedownDamage);
}
/* What botDeathNote (07e-humain.js) changes on the victim's mates within 25 m */
function efcTakedownSnap(v) {
  const out = [];
  for (const o of entities) {
    if (o === v || o.isPlayer || o.isRemote || !o.alive || o.off || !allied(o, v) || o.pos.distanceTo(v.pos) > 26) continue;
    out.push({ o, lookAtX: o.lookAtX, lookAtZ: o.lookAtZ, lookAtT: o.lookAtT, warnT: o.warnT, fear: o.fear, decideT: o.decideT });
  }
  return out;
}
/* Silent kill: no one turns, no one calls it in (the Warden and Scavenger death listeners read efcTakedownSilent) */
function efcTakedownSilent(v) { return !!(v && v.efcSilentT !== undefined && v.efcSilentT === MATCH.time); }
efcProvide('takedown:silent', efcTakedownSilent);
efcOn('died', (v, a) => {
  const S = EFC_TAKEDOWN.snap;
  if (!S || S.v !== v) return;
  EFC_TAKEDOWN.snap = null;
  if (!efcTakedownSilent(v)) return;
  for (const m of S.mates) { const o = m.o; o.lookAtX = m.lookAtX; o.lookAtZ = m.lookAtZ; o.lookAtT = m.lookAtT; o.warnT = m.warnT; o.fear = m.fear; o.decideT = m.decideT; }
  v.grudge = null;
  if (EFC_TAKEDOWN.log) EFC_TAKEDOWN.log.push({ k: 'silent', t: MATCH.time, name: v.name, mates: S.mates.length });
  efcEmit('takedown:kill', v, a, true);
});

/* ---------- The move: view lock, slow time, the landing ---------- */
const _tdN = new V3();
/* Before the stab lands, the view turns onto the hostile's neck (the engine's knife pull only goes 0.2 rad) */
function efcTakedownView(dt) {
  const S = EFC_TAKEDOWN.seq; if (!S || S.hitT !== null || !S.t.alive) return;
  const me = PL.ent, n = entChest(S.t, _tdN); n.y += 0.28;
  const dx = n.x - camera.position.x, dz = n.z - camera.position.z, dy = n.y - camera.position.y;
  const k = 1 - Math.exp(-18 * dt), yaw = me.yaw + angDiff(me.yaw, Math.atan2(-dx, -dz)) * k, pitch = me.pitch + (Math.atan2(dy, hyp(dx, dz)) - me.pitch) * k;
  me.yaw = PL.yaw = yaw; me.pitch = PL.pitch = clamp(pitch, -1.5, 1.5);
  S.t.vel.set(0, 0, 0);
}
/* The stab lands: heavy view punch, the body slumps forward (not the engine's 6 m/s throw) */
function efcTakedownLand(v) {
  const S = EFC_TAKEDOWN.seq; if (S && S.t === v) S.hitT = MATCH.time;
  const me = PL.ent, fwd = new V3(v.pos.x - me.pos.x, 0, v.pos.z - me.pos.z);
  if (fwd.lengthSq() < 1e-6) fwd.set(-Math.sin(me.yaw), 0, -Math.cos(me.yaw)); fwd.normalize();
  v.lastForce = { dir: fwd, mag: 1.6, lift: 0, part: 'body' };
  PL.vpP -= 1.6; PL.vrollP += 0.9; PL.vlunge = (PL.vlunge || 0) + 1.2; PL.fovK = (PL.fovK || 0) - 6; PL.shake = Math.max(PL.shake || 0, 0.25);
}
/* Time scale of the move, multiplied into the slow-mo's (78-efc-slowmo.js); dt is the real step */
function efcTakedownTimeScale(dt) {
  const S = EFC_TAKEDOWN.seq;
  if (S && (!efcRaidMode() || MATCH.time - S.t0 > 3)) EFC_TAKEDOWN.seq = null; // (a stab that never landed)
  const on = !!(EFC_TAKEDOWN.seq && (S.hitT === null || MATCH.time - S.hitT < EFC_TAKEDOWN.hold));
  if (!on && EFC_TAKEDOWN.seq && S.hitT !== null) EFC_TAKEDOWN.seq = null;
  const target = on ? EFC_TAKEDOWN.slow : 1, step = (dt / EFC_TAKEDOWN.ease) * (1 - EFC_TAKEDOWN.slow);
  EFC_TAKEDOWN.scale = EFC_TAKEDOWN.scale > target ? Math.max(target, EFC_TAKEDOWN.scale - step) : Math.min(target, EFC_TAKEDOWN.scale + step);
  return EFC_TAKEDOWN.scale;
}

/* ---------- Key and prompt ---------- */
function efcTakedownKey(e) {
  if (keyCanon(e.code) !== 'KeyF' || (typeof CHAT !== 'undefined' && CHAT.open)) return;
  const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (e.type === 'keyup') { if (EFC_TAKEDOWN.keyDown) { EFC_TAKEDOWN.keyDown = false; stop(); } return; }
  if (e.repeat) { if (EFC_TAKEDOWN.keyDown) stop(); return; }
  const t = efcTakedownPick();
  if (!t || !efcTakedownStart(t)) return;
  EFC_TAKEDOWN.keyDown = true; stop();
}
addEventListener('keydown', efcTakedownKey, true); // capture, and before the raid UI's container key (50-efc-ui-raid.js loads later)
addEventListener('keyup', efcTakedownKey, true);

function efcTakedownPrompt(on) {
  let el = EFC_TAKEDOWN.el;
  if (!el) {
    if (!on) return;
    const hud = document.getElementById('efcPrompt'); if (!hud || !hud.parentNode) return;
    el = EFC_TAKEDOWN.el = document.createElement('div');
    el.id = 'efcTakedown'; el.className = 'efc-prompt'; el.setAttribute('aria-live', 'polite'); el.style.top = '66%';
    hud.parentNode.insertBefore(el, hud.nextSibling);
    const css = document.createElement('style'); // the bodycam HUD hides what it does not list (64-efc-bodycam-hud.js): the prompt stays, as the radio and downed lines do
    css.textContent = 'body #hud.efc-raid.efc-hud-bodycam > #efcTakedown { visibility: visible; }'; document.head.appendChild(css);
  }
  if (on) el.innerHTML = `<span><b>${esc(keyLabel(bindOf('knife')))}</b>Takedown</span>`;
  el.classList.toggle('show', !!on);
}
efcOn('tick', (dt) => {
  efcTakedownView(dt || 1 / 60);
  const t = EFC_TAKEDOWN.target = EFC_TAKEDOWN.seq ? null : efcTakedownPick();
  efcTakedownPrompt(!!t);
});
efcOn('raid:over', () => { EFC_TAKEDOWN.target = null; EFC_TAKEDOWN.snap = null; EFC_TAKEDOWN.seq = null; EFC_TAKEDOWN.scale = 1; efcTakedownPrompt(false); });
