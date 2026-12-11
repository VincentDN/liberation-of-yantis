/* Silent melee takedown (LoYa, Vincent 11 Dec 2026: "Press F to melee an enemy from behind, instant silent kill"). In a raid, the knife key
   (F, rebindable) on a hostile that stands within EFC_TAKEDOWN.range m, with the player in its rear arc and the hostile unaware of him,
   plays the engine's knife stab (knife(), 08-player.js) on that hostile and kills it whatever its armour or elite cut. If no other hostile
   sees it happen, it is silent: no radio call or man-down bark from its post (40-efc-wardens.js, 45g-efc-pain.js) and the engine's death
   note (botDeathNote: allies within 25 m turn to the killer) is undone. A witness gets the normal loud death.
   F priority: with a valid target the takedown wins over a container prompt and over the plain knife; without one, F does what it did
   (search the container in reach, or the engine's knife: tap to stab, hold to draw). A prompt "F Takedown" shows while a target is valid.
   Host authority: only the machine that simulates the hostile (solo or host) takes it down; a guest keeps the plain knife. */
const EFC_TAKEDOWN = {
  range: 2.0, // m, horizontal (the engine's stab lands under 2.2 m and lunges past 1.1 m)
  rear: -0.2, // dot of the hostile's facing and the way to the player: below this he is behind it (about 155 degrees of rear arc)
  aware: 0.6, // the hostile's awareness of the player (engine botSense, 0 to 1) must stay under this
  aimDot: 0.5, // the view must point at the hostile's chest within about 60 degrees
  witnessR: 30, // m: a mate this close that sees the body fall makes it loud
  witnessCone: 1.0, // rad: half view cone of a witness (the engine's sharp-to-blurred band)
  hearR: 3, // m: a mate this close hears it whatever it faces
  live: 1.5, // s: how long a started takedown keeps its target flag (the stab lands after about 0.2 s)
  target: null, // the valid target this frame (prompt, key)
  keyDown: false, // the F press was taken by a takedown: its keyup is swallowed too
  snap: null, // allies' state before the engine's death note, restored if the kill stays silent
  filter: false,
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
  if ((t.visible && t.target === me) || (t.aw && (t.aw.get(me) || 0) >= EFC_TAKEDOWN.aware)) return false; // it knows he is there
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
  }
  if (on) el.innerHTML = `<span><b>${esc(keyLabel(bindOf('knife')))}</b>Takedown</span>`;
  el.classList.toggle('show', !!on);
}
efcOn('tick', () => {
  const t = EFC_TAKEDOWN.target = efcTakedownPick();
  efcTakedownPrompt(!!t);
});
efcOn('raid:over', () => { EFC_TAKEDOWN.target = null; EFC_TAKEDOWN.snap = null; efcTakedownPrompt(false); });
