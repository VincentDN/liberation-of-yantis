/* Going down in the Tutorial & Firing Range arena (owner, 11 Dec 2026: "add the execution we have in normal play as well. Player can
   mouse click to fast respawn, but make the execution unskippable the first time it happens").
   Inside the arena the raid's own rules run: a body hit that would kill downs the player (23a-efc-downed.js), a Warden walks up and
   executes him (45c-efc-execution.js) with the horror moment (45e-efc-exec-horror.js). Nothing here ever kills the player for real, so
   the raid never ends: the finishing hit (the execution shot, a headshot, any hit on a downed player) and the bleed-out are caught and
   turned into the death moment, then the player is back between the doors at full health with a full magazine.
   - Execution: the bang, white flash, ringing and line play as in a raid, for EFC_EXH.hold seconds, then the respawn.
   - Any other death: a dim veil ("Down / Back at the doors in a moment") for EFC_RDOWN.hold seconds.
   - A left click respawns at once, while downed or dead, except through the very first execution the player ever sees (kept in
     localStorage): that one plays to the end. */
const EFC_RDOWN = { hold: 2.5, key: 'loya-range-exec-seen', hint: null };
function efcRoomsExecSeen() { try { return localStorage.getItem(EFC_RDOWN.key) === '1'; } catch (e) { return true; } }
function efcRoomsExecMark() { try { localStorage.setItem(EFC_RDOWN.key, '1'); } catch (e) { /* storage unavailable */ } }
/* An execution under way against the player (its taunt was barked: 45e started the horror build-up) */
function efcRoomsExecOn() { return typeof EFC_EXH !== 'undefined' && (EFC_EXH.on || EFC_EXH.shot); }

/* Damage to the player on the range, both ends of the 'damage' filter chain (66-efc-range.js adds them): outside the arena, and once
   the death moment runs, nothing hurts; inside, what is left at the end of the chain and would kill starts the death moment. */
function efcRoomsHarmless() { return !EFC_RANGE.active || !PL.ent || !!(EFC_ROOMS.down && EFC_ROOMS.down.dead) || (!efcRoomsIn(PL.ent, 0) && !PL.ent.efcDowned); }
function efcRoomsLethal(dmg, victim) {
  if (!EFC_RANGE.active || victim !== PL.ent || !(dmg > 0)) return undefined;
  if (EFC_ROOMS.down && EFC_ROOMS.down.dead) return 0;
  if (dmg < victim.health) return undefined;
  efcRoomsDie();
  return 0;
}
/* The death moment: the execution's shot effects (as 45e plays them on 'died'), else the veil */
function efcRoomsDie() {
  const D = EFC_ROOMS.down || (EFC_ROOMS.down = { t: 0, lock: false });
  const me = PL.ent, exec = typeof EFC_EXH !== 'undefined' && EFC_EXH.on;
  D.dead = true; D.t = 0; D.pos = me.pos.clone(); D.exec = exec;
  if (exec) {
    const X = EFC_EXH;
    X.shot = true; efcExhStopBuild(true); efcExhBang(); efcExhFlash(); efcExhMessage(); X.on = false;
    D.hold = X.hold; efcRoomsExecMark();
  } else { D.hold = EFC_RDOWN.hold; efcRoomsVeil(true); }
  const was = !!me.efcDowned; me.efcDowned = null; if (was) efcEmit('downed', me, false); // the job and the downed screen end
  PL.reload = null; PL.adsWant = false; PL.queued = false; PL.held = false; PL.runShot = false;
  if (PL.nadeState && typeof dropCookedNade === 'function') { dropCookedNade(); PL.nadeState = null; }
  VM.lowerTarget = 1;
}
function efcRoomsVeil(on) {
  let v = document.getElementById('efcArenaDown');
  if (!v && on) {
    v = Object.assign(document.createElement('div'), { id: 'efcArenaDown', className: 'efc-arena-down' });
    v.setAttribute('role', 'status');
    v.innerHTML = '<b>Down</b><span>Back at the doors in a moment</span>';
    document.body.appendChild(v);
  }
  if (!v) return;
  if (on) { void v.offsetWidth; v.classList.add('on'); } else v.classList.remove('on'); // the reflow lets the fade run
}
/* "Click to respawn" under the screen centre while a skip is allowed */
function efcRoomsHint(on) {
  let h = EFC_RDOWN.hint;
  if (!h && on) { h = EFC_RDOWN.hint = Object.assign(document.createElement('div'), { className: 'efc-arena-skip', textContent: 'Click to respawn' }); document.body.appendChild(h); }
  if (h) h.classList.toggle('on', !!on);
}
function efcRoomsSkippable() { const D = EFC_ROOMS.down; return !!D && !D.lock; }

/* Every logic step (from efcRoomsTick): notice the down, lock the first execution, catch the bleed-out, time the death moment */
function efcRoomsDownTick(dt) {
  const me = PL.ent;
  let D = EFC_ROOMS.down;
  if (!D && me.efcDowned && me.alive) D = EFC_ROOMS.down = { t: 0, lock: false, dead: false };
  if (!D) return;
  if (!D.dead) {
    if (!me.efcDowned) { efcRoomsDownEnd(); return; } // revived (no one can, solo, but keep it right)
    if (efcRoomsExecOn() && !D.execSeen) { D.execSeen = true; D.lock = !efcRoomsExecSeen(); } // the first execution ever: no skip
    // the bleed-out would kill for real (23a ticks before this file): it becomes the death moment just before
    if (MATCH.time - me.efcDowned.since >= EFC.cfg.downedBleed - 0.2) efcRoomsDie();
  }
  efcRoomsHint(efcRoomsSkippable());
  if (!D.dead) return;
  D.t += dt;
  me.pos.x = D.pos.x; me.pos.z = D.pos.z; me.vel.set(0, 0, 0); VM.lowerTarget = 1;
  if (D.t >= D.hold) efcRoomsRespawn();
}
function efcRoomsRespawn() {
  const [x, z, yaw] = EFC_ROOMS.respawn, e = PL.ent;
  const was = !!e.efcDowned;
  efcRoomsDownEnd();
  e.pos.set(x, 0, z); e.vel.set(0, 0, 0); e.health = e.maxHealth || 100; e.efcDowned = null; e.alive = true;
  if (was) efcEmit('downed', e, false);
  if (typeof EFC_DN !== 'undefined') { EFC_DN.byEnt = null; EFC_DN.cam = 0; }
  PL.yaw = yaw; PL.pitch = 0; PL.crouchToggle = false;
  VM.lowerTarget = 0;
  const w = typeof curW === 'function' && curW(); if (w) { w.mag = w.def.mag; w.reserve = w.def.reserve; }
}
/* The moment is over: the horror's sound and screen back to normal, the veil and the hint gone */
function efcRoomsDownEnd() {
  EFC_ROOMS.down = null;
  if (typeof efcExhReset === 'function' && typeof EFC_EXH !== 'undefined' && (EFC_EXH.on || EFC_EXH.shot)) efcExhReset();
  efcRoomsVeil(false); efcRoomsHint(false);
}
function efcRoomsDownClear() {
  EFC_ROOMS.down = null;
  const v = document.getElementById('efcArenaDown'); if (v) v.remove();
  if (EFC_RDOWN.hint) { EFC_RDOWN.hint.remove(); EFC_RDOWN.hint = null; }
}
/* A left click while downed or dead respawns at once (never through the first execution). On pointerdown: the downed screen swallows
   every mousedown of a downed player before this file's listener would see it (50-efc-ui-downed.js). */
addEventListener('pointerdown', (ev) => {
  if (ev.button !== 0 || !EFC_RANGE.active || !efcRoomsSkippable() || MATCH.state !== 'playing') return;
  ev.preventDefault(); ev.stopImmediatePropagation();
  efcRoomsRespawn();
}, true);
