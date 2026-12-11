/* Tutorial arena of the Tutorial & Firing Range (owner, 11 December 2026: "merge the movement room and combat room into one, spreading
   the existing number of enemies across both rooms ... a good fighting arena. The player can now die in the combat room, but he respawns
   automatically if he goes down"). It replaces the two rooms of C28-6 (5-6 Dec) behind the spawn end of the range: one concrete hall
   28 m wide and 25 m deep through both old doorways in the range's back wall.
   - The same six enemies as the old combat room (four plain Wardens, one Shield Warden, one Marksman on his perch in the back west
     corner), now spread over the whole hall. They move, take cover and shoot like in a raid and never leave the hall.
   - Their rounds are real inside the hall: a hit that would down the player drops him instead and brings him back, full health, on the
     range side between the doors after a short fade (efcRoomsDown). The range itself stays harmless.
   - The movement obstacles became the cover: vault walls (0.5 to 1.2 m), ledges to mount (1.0 to 1.8 m), a wall with a window in the
     middle, a steel platform with a ramp in the back east corner facing the Marksman's perch, pillars and crates in two mirrored halves.
     Baffles inside both doors keep the range out of the line of fire. Height labels stay painted on the obstacles.
   - A red button by each door (range side and hall side) brings every enemy back to life and to a fresh spot.
   Wall prompts in the Yantis script explain the hall and decode to English when looked at (66-efc-range-script.js). */
const EFC_ROOMS = {
  z0: -28.7, z1: -3.5, // inner faces of the hall's south wall and of the range's back wall
  arena: { x0: -14, x1: 14, z0: -28.7, z1: -3.5 },
  doors: [[-4.6, -2.6], [2.6, 4.6]],
  perch: { x0: -13.9, x1: -10.6, z0: -28.6, z1: -25.4, h: 2.4 }, // the Marksman's raised firing spot at the back west corner
  deck: { x0: 10.4, x1: 13.9, z0: -28.6, z1: -24.4, h: 2.4 }, // the steel platform in the back east corner, a ramp up from the west
  respawn: [0, -1.4, 0], // range side, between the doors, facing the hall (x, z, yaw)
  buttons: [], wardens: [], down: null,
};
const EFC_ROOMS_TINT = {
  conc: [0.55, 0.55, 0.53], cover: [0.62, 0.6, 0.56], floor: [0.42, 0.42, 0.41], red: [0.75, 0.08, 0.06],
  wood: [0.62, 0.48, 0.32], steel: [0.4, 0.42, 0.44], plate: [0.78, 0.78, 0.74], vault: [0.66, 0.6, 0.48], ledge: [0.5, 0.56, 0.6],
};
const EFC_ROOMS_LABELS = [];

/* ---------- Geometry ---------- */
/* Shell: the range's back wall with two doorways, the hall's outer walls, a concrete floor */
function efcRoomsShell() {
  const T = EFC_ROOMS_TINT, R = EFC_ROOMS, A = R.arena, H = 4.6, t = 0.5, X = 14, [d0, d1] = R.doors;
  for (const [a, b] of [[-X - t, d0[0]], [d0[1], d1[0]], [d1[1], X + t]]) box('concrete', a, b, 0, H, R.z1, R.z1 + t, { tint: EFC_RANGE_TINT.wall, m: 'concrete' });
  for (const d of R.doors) box('concrete', d[0], d[1], 2.6, H, R.z1, R.z1 + t, { tint: EFC_RANGE_TINT.wall, m: 'concrete' }); // lintels
  box('concrete', -X - t, X + t, 0, H, A.z0 - t, A.z0, { tint: T.conc, m: 'concrete' });
  box('concrete', -X - t, -X, 0, H, A.z0, R.z1, { tint: T.conc, m: 'concrete' });
  box('concrete', X, X + t, 0, H, A.z0, R.z1, { tint: T.conc, m: 'concrete' });
  box('concrete', -X, X, 0, 0.02, A.z0, R.z1 + t, { tint: T.floor, m: 'concrete' });
  for (const d of R.doors) box('steel', d[0], d[1], 0.02, 0.024, R.z1 - 0.1, R.z1 + t + 0.1, { tint: EFC_RANGE_TINT.stripe, collide: false, ao: false }); // yellow threshold
}
/* A height label painted on an obstacle's face towards the doors (+z) or along x */
function efcRoomsLabel(h, x, y, z, rotY = 0, w = 0.9) { EFC_ROOMS_LABELS.push({ text: h.toFixed(1) + ' M', pos: [x, y, z], rotY, w }); }
/* The hall: two mirrored halves around a window wall in the middle, cover at every depth so no lane is open end to end */
function efcRoomsArena() {
  const T = EFC_ROOMS_TINT, c = 'concrete', L = EFC_ROOMS_LABELS;
  L.length = 0;
  // baffles inside both doors: no line from the range into the hall
  for (const s of [-1, 1]) box(c, s * 1.6, s * 5.6, 0, 2.4, -6.2, -5.8, { tint: T.cover, m: 'concrete' });
  // vault walls 0.3 m thick (crouch cover), each with its height on the door side
  for (const [x0, x1, z, h] of [[-12.6, -9.6, -9.0, 0.5], [9.6, 12.6, -9.0, 0.8], [-6.8, -3.8, -21.6, 1.0], [3.8, 6.8, -21.6, 1.2], [-1.5, 1.5, -25.6, 1.0]]) {
    box(c, x0, x1, 0, h, z - 0.15, z + 0.15, { tint: T.vault, m: 'concrete' });
    efcRoomsLabel(h, (x0 + x1) / 2, h / 2, z + 0.16);
  }
  // ledges to mount (2 x 1.4 m blocks): standing cover, and a step up for a better angle
  for (const [x, z, h] of [[-1.1, -10.6, 1.0], [-11.4, -15.6, 1.4], [11.4, -15.6, 1.4], [-6.5, -26.4, 1.8], [7.4, -19.0, 1.8]]) {
    box(c, x - 1, x + 1, 0, h, z - 0.7, z + 0.7, { tint: T.ledge, m: 'concrete' });
    efcRoomsLabel(h, x, Math.min(h - 0.25, 0.75), z + 0.71, 0, 1.0);
  }
  // the window wall across the middle: 3 m high, 7 m long, a window 1.2 m wide from 0.9 to 2.0 m
  const wz0 = -15.9, wz1 = -15.6;
  box(c, -3.5, -0.6, 0, 3, wz0, wz1, { tint: T.conc, m: 'concrete' });
  box(c, 0.6, 3.5, 0, 3, wz0, wz1, { tint: T.conc, m: 'concrete' });
  box(c, -0.6, 0.6, 0, 0.9, wz0, wz1, { tint: T.conc, m: 'concrete' });
  box(c, -0.6, 0.6, 2.0, 3, wz0, wz1, { tint: T.conc, m: 'concrete' });
  L.push({ text: 'WINDOW 0.9 M', pos: [0, 2.3, wz1 + 0.01], rotY: 0, w: 1.6 });
  // pillars 3 m (standing cover) and two tall walls flanking the middle
  for (const [x, z] of [[-7.5, -11.8], [8.2, -11.2], [-9.6, -21.2], [8.6, -22.6], [-3.0, -19.0], [2.6, -27.2]]) box(c, x - 0.5, x + 0.5, 0, 3.0, z - 0.5, z + 0.5, { tint: T.cover, m: 'concrete' });
  box(c, -7.6, -7.2, 0, 2.2, -18.6, -15.0, { tint: T.cover, m: 'concrete' });
  box(c, 6.8, 7.2, 0, 2.2, -15.8, -13.2, { tint: T.cover, m: 'concrete' });
  // the Marksman's perch: a concrete block 2.4 m high in the back west corner with a parapet towards the doors
  const P = EFC_ROOMS.perch;
  box(c, P.x0, P.x1, 0, P.h, P.z0, P.z1, { tint: T.conc, m: 'concrete' });
  box(c, P.x0, P.x1, P.h, P.h + 0.9, P.z1 - 0.3, P.z1, { tint: T.cover, m: 'concrete' });
  box(c, P.x1 - 0.3, P.x1, P.h, P.h + 0.9, P.z0, P.z1 - 0.3, { tint: T.cover, m: 'concrete' });
  // the steel platform in the back east corner, a ramp up to it along the south wall, a rail on its open sides
  const D = EFC_ROOMS.deck;
  box('steel', D.x0, D.x1, 0, D.h, D.z0, D.z1, { tint: T.steel, m: 'metal' });
  ramp(5.8, D.x0, -28.6, -26.8, 'x', 0, D.h, 'steel', T.steel, { mat: 'metal' });
  box('steel', D.x0, D.x0 + 0.06, D.h, D.h + 1.0, -26.7, D.z1, { tint: EFC_RANGE_TINT.stripe, m: 'metal' });
  box('steel', D.x0, D.x1, D.h, D.h + 1.0, D.z1 - 0.06, D.z1, { tint: EFC_RANGE_TINT.stripe, m: 'metal' });
  efcRoomsLabel(D.h, (D.x0 + D.x1) / 2, 1.2, D.z1 + 0.01, 0, 1.0);
  // crates: low cover in the open stretches
  for (const [x, z, s, y0, y1] of [[-4.6, -8.6, 1.2, 0, 1.2], [4.4, -9.4, 1.2, 0, 1.2], [4.4, -9.4, 0.9, 1.2, 2.1], [-11.8, -19.4, 1.2, 0, 1.2], [11.6, -20.2, 1.2, 0, 1.2], [-1.2, -22.4, 1.4, 0, 1.4], [0.4, -12.8, 1.0, 0, 1.0]]) {
    box('crate', x - s / 2, x + s / 2, y0, y1, z - s / 2, z + s / 2, { tint: T.wood, m: 'wood' });
  }
  // steel plates up high on the south wall, to shoot from the platform and the ledges
  const plate = (x, y, s) => box('steel', x - s / 2, x + s / 2, y, y + s, EFC_ROOMS.z0, EFC_ROOMS.z0 + 0.03, { tint: T.plate, m: 'metal' });
  plate(-3.5, 3.3, 0.5); plate(1.0, 3.6, 0.4); plate(5.0, 3.9, 0.4);
  // the reset buttons: a red box on a yellow plate, on the range side of each door and inside the hall beside it
  const by = 1.3, [d0, d1] = EFC_ROOMS.doors, zr = EFC_ROOMS.z1 + 0.5, zh = EFC_ROOMS.z1;
  for (const [x, zf, face] of [[d0[0] - 0.7, zr, 1], [d0[1] + 0.6, zh, -1], [d1[1] + 0.7, zr, 1], [d1[0] - 0.6, zh, -1]]) {
    box('steel', x - 0.22, x + 0.22, by - 0.22, by + 0.22, face > 0 ? zf : zf - 0.03, face > 0 ? zf + 0.03 : zf, { tint: EFC_RANGE_TINT.stripe, collide: false });
    box('steel', x - 0.1, x + 0.1, by - 0.1, by + 0.1, face > 0 ? zf + 0.03 : zf - 0.11, face > 0 ? zf + 0.11 : zf - 0.03, { tint: T.red, collide: false });
    EFC_ROOMS.buttons.push({ x, y: by, z: face > 0 ? zf + 0.07 : zf - 0.07 });
  }
}
function efcRoomsLevel() {
  EFC_ROOMS.buttons.length = 0;
  efcRoomsShell();
  efcRoomsArena();
}

/* ---------- Wall prompts (Yantis, decoding), height labels ---------- */
function efcRoomsTexts() {
  const R = EFC_ROOMS, A = R.arena, out = [], zr = R.z1 + 0.52; // range side of the back wall
  for (const d of R.doors) out.push(efcWallText({ lines: ['ARENA'], s: 16, style: 'painted', color: 'rgb(150,36,28)', w: 2.6, pos: [(d[0] + d[1]) / 2, 3.35, zr], rotY: 0 }));
  out.push(efcWallText({ lines: ['RED BUTTON:', 'RESET ENEMIES'], s: 12, style: 'painted', color: 'rgb(214,206,192)', w: 1.7, pos: [R.doors[0][0] - 0.7, 1.95, zr], rotY: 0 }));
  out.push(efcWallText({ lines: ['RED BUTTON:', 'RESET ENEMIES'], s: 12, style: 'painted', color: 'rgb(214,206,192)', w: 1.7, pos: [R.doors[1][1] + 0.7, 1.95, zr], rotY: 0 }));
  out.push(efcWallText({ lines: ['ARENA', 'THEY MOVE, TAKE COVER AND SHOOT BACK.', 'THEIR ROUNDS ARE REAL IN HERE.', 'GO DOWN AND YOU COME BACK AT THE DOORS.', 'RED BUTTON BY EACH DOOR: RESET THEM.'],
    s: 9, style: 'projected', color: 'rgb(255,238,206)', w: 9, pos: [A.x0 + 0.03, 2.9, -11.5], rotY: Math.PI / 2 }));
  out.push(efcWallText({ lines: ['MOVE LIKE A REBEL', 'VAULT THE LOW WALLS: 0.5 TO 1.2 M.', 'MOUNT THE LEDGES: 1.0 TO 1.8 M.', 'CLIMB THROUGH THE WINDOW.', 'TAKE THE PLATFORM, SHOOT THE PLATES.'],
    s: 9, style: 'projected', color: 'rgb(255,238,206)', w: 8, pos: [A.x1 - 0.03, 2.9, -11.5], rotY: -Math.PI / 2 }));
  for (const L of EFC_ROOMS_LABELS) out.push(efcWallText({ lines: [L.text], s: 12, style: 'painted', color: 'rgb(30,30,30)', w: L.w, pos: L.pos, rotY: L.rotY }));
  return out;
}

/* ---------- Enemies of the hall ---------- */
function efcRoomsIn(e, m = 0.45) { const A = EFC_ROOMS.arena; return e.pos.x > A.x0 + m && e.pos.x < A.x1 - m && e.pos.z > A.z0 + m && e.pos.z < A.z1 - m; }
/* The Wardens of the hall's post, after the raid placed them (every other bot was taken out of play by the range) */
function efcRoomsWardens() {
  const post = EFC.wd && EFC.wd.posts && EFC.wd.posts[0];
  return post ? post.members.filter((e) => e && !e.efcOff) : [];
}
/* Every logic step: no grenades, nobody outside the hall (pushed back in, goal dropped so the path is planned again), the down timer */
function efcRoomsTick(dt = 1 / 30) {
  const A = EFC_ROOMS.arena, m = 0.45;
  if (!EFC_ROOMS.mk || (EFC_ROOMS.mk.alive && !EFC_ROOMS.mk.efcMarksman)) efcRoomsRoles();
  const mk = EFC_ROOMS.mk; // the Marksman holds his perch (no nav node up there: he would walk off it)
  if (mk && mk.alive && mk.efcMarksman) { const S = efcRoomsPerchSpot(); mk.pos.x = S[0]; mk.pos.z = S[2]; if (mk.pos.y < S[1]) mk.pos.y = S[1]; mk.vel.x = 0; mk.vel.z = 0; }
  for (const e of EFC_ROOMS.wardens) {
    e.nadeOn = false; e.nades = 0;
    if (!e.alive || efcRoomsIn(e, m)) continue;
    e.pos.x = clamp(e.pos.x, A.x0 + m, A.x1 - m); e.pos.z = clamp(e.pos.z, A.z0 + m, A.z1 - m - 0.3);
    e.vel.set(0, 0, 0); e.path = null; e.goal = null;
  }
  efcRoomsDownTick(dt);
}
/* Where the reset puts each Warden (x, z, yaw; facing is (-sin yaw, -cos yaw), so yaw PI faces the doors): spread over both halves */
const EFC_ROOMS_SPOTS = [[-9.8, -13.6, Math.PI + 0.3], [9.6, -17.6, Math.PI - 0.3], [-5.2, -23.4, Math.PI + 0.1], [4.0, -11.2, Math.PI - 0.2], [-1.0, -17.4, Math.PI], [11.0, -22.0, Math.PI - 0.4]];
/* The Shield Warden starts in the deep east half, in the open towards the doors; the Marksman on his perch */
const EFC_ROOMS_SHIELD_SPOT = [4.6, -24.8, Math.PI - 0.15];
function efcRoomsPerchSpot() {
  const P = EFC_ROOMS.perch, x = (P.x0 + P.x1) / 2 - 0.3, z = (P.z0 + P.z1) / 2 - 0.3, dx = -3.6 - x, dz = EFC_ROOMS.z1 - z;
  return [x, P.h, z, Math.atan2(-dx, -dz)]; // facing the west door
}
/* Roles of the hall (owner, 6 Dec 2026: every enemy type in action): one Shield Warden, one Marksman on the perch, the rest plain.
   Called after each (re)spawn: the Marksman's own spawn finds no roof here and clears him, so he is made again on his perch. */
function efcRoomsRoles() {
  const all = EFC_ROOMS.wardens, W = all.filter((e) => e.alive);
  if (!W.length || !efcIsHost()) return;
  let sh = all.find((e) => e.efcShwMade);
  if (!sh) { sh = W.find((e) => !e.efcMarksman && e !== EFC_ROOMS.mk); if (sh) efcCall('shield:make', sh); }
  if (!EFC_ROOMS.mk) EFC_ROOMS.mk = W.find((e) => e !== sh && !e.efcShwMade) || null;
  const mk = EFC_ROOMS.mk;
  if (mk && mk.alive && !mk.efcMarksman) {
    const S = efcRoomsPerchSpot();
    mk.pos.set(S[0], S[1], S[2]); mk.vel.set(0, 0, 0); mk.vy = 0; mk.yaw = mk.lookYaw = S[3]; mk.path = null; mk.goal = null;
    if (efcCall('mk:make', mk) && !/^Marksman /.test(mk.name)) mk.name = 'Marksman ' + mk.name.replace(/^(Shield )?Warden /, '');
  }
}
function efcRoomsReset() {
  let k = 0;
  EFC_ROOMS.wardens.forEach((e) => {
    const S = e.efcShwMade ? EFC_ROOMS_SHIELD_SPOT : e === EFC_ROOMS.mk ? efcRoomsPerchSpot().filter((_, j) => j !== 1) : EFC_ROOMS_SPOTS[k++ % EFC_ROOMS_SPOTS.length];
    const v = new THREE.Vector3(S[0], 0, S[1]); v.yaw = S[2];
    e.off = false; e.efcOff = false; e.respawnT = Infinity; e.efcSpot = v; e.efcWaitAt = 0;
    if (e.model) e.model.rag = null;
    spawnEntity(e); initTactics(e);
    e.respawnT = Infinity;
  });
  efcRoomsRoles();
  if (typeof sfxUi === 'function') sfxUi('click');
  return EFC_ROOMS.wardens.filter((e) => e.alive).length;
}

/* ---------- Going down in the hall: a short fade, then back on the range side at full health (owner, 11 Dec 2026) ---------- */
const EFC_ROOMS_DOWN_S = 1.8;
/* Damage to the player on the range, both ends of the 'damage' filter chain (66-efc-range.js adds them): outside the hall or while down,
   nothing hurts; inside, a hit that would end the raid or down the player (the downed rule is off on the range) starts the respawn. */
function efcRoomsHarmless() { return !EFC_RANGE.active || !PL.ent || !efcRoomsIn(PL.ent, 0) || !!EFC_ROOMS.down; }
function efcRoomsLethal(dmg, victim) {
  if (!EFC_RANGE.active || victim !== PL.ent || !(dmg > 0)) return undefined;
  if (EFC_ROOMS.down) return 0;
  if (dmg < victim.health) return undefined;
  efcRoomsDownStart();
  return 0;
}
function efcRoomsDownStart() {
  EFC_ROOMS.down = { t: 0, pos: PL.ent.pos.clone() };
  PL.reload = null; PL.adsWant = false; PL.queued = false; PL.held = false; PL.runShot = false;
  if (PL.nadeState && typeof dropCookedNade === 'function') { dropCookedNade(); PL.nadeState = null; }
  if (typeof VM !== 'undefined') VM.lowerTarget = 1;
  let v = document.getElementById('efcArenaDown');
  if (!v) {
    v = Object.assign(document.createElement('div'), { id: 'efcArenaDown', className: 'efc-arena-down' });
    v.setAttribute('role', 'status');
    v.innerHTML = '<b>Down</b><span>Back at the doors in a moment</span>';
    document.body.appendChild(v);
  }
  v.hidden = false; void v.offsetWidth; v.classList.add('on'); // the reflow lets the fade run
}
function efcRoomsDownTick(dt) {
  const D = EFC_ROOMS.down; if (!D) return;
  D.t += dt;
  if (D.t < EFC_ROOMS_DOWN_S) { PL.ent.pos.x = D.pos.x; PL.ent.pos.z = D.pos.z; PL.ent.vel.set(0, 0, 0); if (typeof VM !== 'undefined') VM.lowerTarget = 1; return; }
  efcRoomsRespawn();
}
function efcRoomsRespawn() {
  const [x, z, yaw] = EFC_ROOMS.respawn, e = PL.ent;
  EFC_ROOMS.down = null;
  e.pos.set(x, 0, z); e.vel.set(0, 0, 0); e.health = e.maxHealth || 100; e.efcDowned = null; e.alive = true;
  PL.yaw = yaw; PL.pitch = 0;
  if (typeof VM !== 'undefined') VM.lowerTarget = 0;
  const w = typeof curW === 'function' && curW(); if (w) { w.mag = w.def.mag; w.reserve = w.def.reserve; }
  const v = document.getElementById('efcArenaDown'); if (v) v.classList.remove('on');
}
function efcRoomsDownClear() { EFC_ROOMS.down = null; const v = document.getElementById('efcArenaDown'); if (v) v.remove(); }

/* Enemy radio stays in the hall: their bark voices and captions only reach a player standing inside it (filter 'bark:audible') */
efcOn('bark:audible', (ok) => (EFC_RANGE.active && PL.ent && !efcRoomsIn(PL.ent, 0) ? false : undefined));
