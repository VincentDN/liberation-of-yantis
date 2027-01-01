/* "This is Yantis" (ROADMAP S32, YANTIS.md 16; Vincent's Sheepdog card): the playable opening, built on the convoy ambush. The camera
   comes on, a friend whispers, the two walk down to the road past the words in the sky, duck under a helicopter fleet, check the
   magazine, kick a crate open, load the rocket, and take the APC on the road; the fight runs into the title.
   It is a raid on Lykos pass with its own kit and no way to lose: nothing is taken from or banked in the stash, and the player cannot
   die. The title waits for the last man of the crew: he falls in slow motion, the picture blurs out, then it comes (Vincent, 1 Jan 2027). It plays the first time Campaign is pressed on a browser without a campaign, then goes on to the island; "This is Yantis" in the
   main menu plays it again. Enter skips it. Other systems ask efcCall('intro:active').
   The steps are EFC_INTRO_BEATS below, in order: start() once, step(dt) until it returns true. */
const EFC_INTRO = {
  on: false, opening: false, from: '', beat: -1, t: 0, prev: null, pal: null, helis: [], texts: [], song: null, swell: null, point: null, veh: [], crew: [], crate: null, ui: null, bird: 2, key: 'loya-intro-seen',
  // where it happens (x, z): the friend's way down from the olive grove to the gap in the ridge above the road
  start: [-45, 37], walk: [[-31, 30], [-20, 25], [1.5, 25]], crateAt: [3.4, 24.4], fire: [3.2, 13.6], palFire: [-0.4, 14.2], stop: -3,
  // the player: share of a hit that counts, health he never drops under, health back per second, under fire too
  hurt: 0.2, floor: 45, heal: 12,
  // the last man: world speed, real seconds to ease into it, when the blur starts, when the title comes; endT is the real time since he fell (-1: not yet)
  slow: 0.22, slowIn: 0.25, blurAt: 1.1, titleAt: 2.9, endT: -1,
  hunt: 20, // seconds into the fight from which men still standing are told where the player is, so nobody waits out of sight
};
efcProvide('intro:active', () => EFC_INTRO.on);
function efcIntroSeen() { try { return !!localStorage.getItem(EFC_INTRO.key); } catch (e) { return true; } }
function efcIntroStill() { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; }

/* ---------- Coming in and going out ---------- */
function efcIntroSong() { const L = efcLoopNew(efcMusicUrl('radio-yantis-a'), AU.ctx ? AU.duckG || AU.bus : null); L.once = true; return L; }
/* The final refrain ("Yantis vardo!", free Yantis) from the full stereo recording: a breath of near silence under the blast, then the whole
   choir. Straight to the world bus, so gunfire does not duck it as it does the rest */
function efcIntroSwell() { const L = efcLoopNew(efcMusicUrl('intro-anthem-swell'), AU.ctx ? AU.world || AU.bus : null); L.once = true; return L; }
function efcIntroSongsStop() { const I = EFC_INTRO; efcLoopStop(I.song); efcLoopStop(I.swell); I.song = I.swell = null; }
function efcIntroSongsTick(dt, paused) {
  const I = EFC_INTRO, lvl = efcMusicLevel();
  for (const [L, vol, rate] of [[I.song, lvl * I.songVol, I.swelling ? 5 : 1.2], [I.swell, Math.sqrt(lvl), 2.2]]) { // the refrain sits well above the usual music level, in 1.5 s
    if (!L || !L.playing && !L.held) continue;
    if (paused) { if (L.playing) { efcLoopPause(L); L.held = true; } continue; }
    if (L.held) { efcLoopPlay(L); L.held = !L.playing && !L.dead; }
    L.vol = damp(L.vol, vol, rate, dt); efcLoopTick(L);
  }
}
async function efcIntroOpen(from) {
  const I = EFC_INTRO; if (I.on || I.opening || MATCH.state !== 'menu' || UI.busy) return false;
  I.opening = true; I.from = from || '';
  enterGameFullscreen(); LOCK.inputT = performance.now(); requestLock(true); // asked inside the click, as the range does
  const F = { map: 'convoy', raid: true }; UI.busy = true; UI.flow = F; uiHide();
  try {
    initAudio(); const voice = sfxLoad('loya_intro').then(() => sfxWakeAll('loya_intro')).catch(() => 0), load = menuLoading(F); efcIntroSongsStop(); I.song = efcIntroSong(); I.swell = efcIntroSwell(); // the song loads with the map
    $('mlName').textContent = 'This is Yantis'; $('mlDesc').textContent = '';
    if (!await load) { efcIntroSongsStop(); return false; } // the loading screen shows the error and its Back button
    await voice; $('matchload').classList.add('hidden'); UI.busy = false; UI.flow = null;
    efcIntroStart(); return true;
  } catch (e) { console.error('[efc] the intro could not start', e); efcIntroSongsStop(); UI.busy = false; UI.flow = null; if (MATCH.state === 'menu') toMenu('main'); return false; } finally { I.opening = false; }
}
function efcIntroStart() {
  const I = EFC_INTRO; I.on = true; I.beat = -1; I.t = 0; I.done = I.swelling = false; I.voiced = []; I.endT = -1; I.n2 = I.opened = false; I.magT = I.halt = 0; // played again in the same page
  try { localStorage.setItem(I.key, '1'); } catch (e) { /* storage unavailable */ } // seen once it starts: leaving half-way never traps the player in it
  I.prev = { map: Settings.map, mode: Settings.mode, op: EFC_LOYA_RAID.op, perk: null };
  EFC_LOYA_RAID.op = null; Settings.map = 'convoy'; Settings.mode = 'raid';
  if (window.EFC_TEST) LOCK.fallback = true;
  startMatch();
  Settings.map = I.prev.map; Settings.mode = I.prev.mode; try { saveSettings(); } catch (e) { /* storage unavailable */ }
  document.body.classList.add('efc-intro'); efcIntroUi(); efcIntroNext();
}
/* Over (or skipped): the menu, or the island when Campaign brought the player here */
function efcIntroFinish() {
  const I = EFC_INTRO; if (!I.on || I.done) return; I.done = true;
  const island = I.from === 'campaign'; efcCall('raid:leave'); // 'match:left' takes everything down
  if (island) { if (EFC.loya.test) I.went = 'intro'; else efcLoyaToIsland('intro'); }
}
function efcIntroClear() {
  const I = EFC_INTRO; if (!I.on) return; I.on = false; I.beat = -1; I.endT = -1;
  document.body.classList.remove('efc-intro'); if (I.ui) { I.ui.root.remove(); I.ui = null; }
  for (const T of I.texts) { scene.remove(T.mesh); T.tex.dispose(); T.mesh.geometry.dispose(); T.mesh.material.dispose(); } I.texts.length = 0;
  for (const h of I.helis) { heliSoundStop(h); scene.remove(h.mesh); } I.helis.length = 0;
  efcIntroPointEnd();
  efcIntroSongsStop(); efcVehClear(); I.veh = []; I.crew = [];
  const p = I.pal; I.pal = null; if (p) { scene.remove(p.b.model.root); Object.assign(p.b, p.was); p.b.efcIntroPal = false; }
  if (I.prev) EFC_LOYA_RAID.op = I.prev.op; I.prev = null;
}
efcOn('match:left', efcIntroClear);

/* ---------- The raid it runs in ---------- */
for (const [name, own] of [
  ['raid:kit', () => { const kit = efcInvNew(), w = efcItemNorm({ id: 'w_ak47', n: 1 }); if (w) { w.res = 120; w.free = true; kit.slots.primary = w; } return kit; }],
  ['raid:commit', () => true], // the stash never hears about it
  ['raid:insertPick', () => 0],
]) { const base = EFC.services[name]; efcProvide(name, (...a) => (EFC_INTRO.on ? own(...a) : base ? base(...a) : undefined)); }
/* Five riflemen for the truck: never the rooftop Marksman, a shield or a launcher, and nobody keeps a long-range rifle (he would hang back out of sight) */
function efcIntroCrew(bots) {
  const odd = (b) => b.efcMarksman || b.efcShw || b.efcLauncher || b.efcGunner, L = bots.filter((b) => b.squad === 'w' && !odd(b));
  return L.sort((a, b) => !!a.weapon.ai.sniper - !!b.weapon.ai.sniper).slice(0, 5);
}
function efcIntroCrewArm() {
  for (const b of EFC_INTRO.crew) if (b.weapon.ai.sniper) { b.weapon = WEAPONS.ak47; b.mag = b.weapon.mag; b.skin = 'assault'; setSoldierGun(b.model, b.weapon.key); soldierLook(b.model, b.skin, skinRel(b)); }
}
/* Nobody is on the map but the friend; the column's crew is kept aside for the truck */
efcOn('raid:placed', () => {
  const I = EFC_INTRO; if (!I.on) return;
  const bots = entities.filter((e) => !e.isPlayer && !e.isRemote);
  for (const b of bots) { b.efcOff = true; b.off = true; b.alive = false; b.respawnT = Infinity; b.target = null; b.model.rag = null; b.model.root.visible = false; }
  EFC_GUNSHIP.at = -1; // no chance fly-over in the middle of the fleet
  efcIntroPal(bots[0]); I.crew = efcIntroCrew(bots.slice(1));
});
efcOn('raid:begin', () => {
  const I = EFC_INTRO, me = PL.ent; if (!I.on) return;
  for (const c of (efcCall('world:list') || []).slice()) if (Math.abs(c.z) < 5.6) efcNetToAll('w:del', { id: c.id }); // no crates on the road yet
  EFC_GUNSHIP.at = -1;
  const p = efcIntroSpot(I.start), b = I.pal.b, q = efcIntroSpot([I.start[0] + 1.7, I.start[1] - 1.5]);
  me.pos.copy(p); PL.yaw = Math.atan2(-(q.x - p.x), -(q.z - p.z)); PL.pitch = -0.04;
  b.pos.copy(q); b.yaw = b.lookYaw = Math.atan2(-(p.x - q.x), -(p.z - q.z)); poseSoldier(b, 0); layoutSoldier(b.model, true);
  I.crate = efcRpgCrate({ x: I.crateAt[0], z: I.crateAt[1], yaw: 0.5, empty: true, n: 4, locked: true });
});
function efcIntroSpot([x, z]) { const y = gy0(x, z), id = navNode(x, y, z); return id >= 0 && hyp(NAV.nx[id] - x, NAV.nz[id] - z) < 5 ? new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]) : new V3(x, y, z); }
/* Nothing here can kill the player or touch the friend. First in the chain, before the rule that puts a player down (23a), and last again,
   after the filters that raise a hit */
function efcIntroDamage(dmg, victim) {
  const I = EFC_INTRO; if (!I.on) return undefined;
  if (I.pal && victim === I.pal.b) return 0;
  if (victim !== PL.ent) return undefined;
  return Math.max(0, Math.min(dmg, PL.ent.health - I.floor));
}
function efcIntroHeal(dt) { const I = EFC_INTRO, me = PL.ent; if (me.alive) me.health = Math.min(efcHealthMax(), me.health + I.heal * (I.endT >= 0 ? 12 : 1) * dt); }
{ const L = EFC.hooks.damage || (EFC.hooks.damage = []); L.unshift((dmg, victim) => efcIntroDamage(dmg * EFC_INTRO.hurt, victim)); L.push(efcIntroDamage); }

/* The end of the fight: the world slows as the last man falls and stays slow behind the title. Runs on real time, and waits while paused */
{ const base = EFC.services['time:scale']; efcProvide('time:scale', (dt) => {
  const I = EFC_INTRO, k = base ? base(dt) : 1; if (!I.on || I.endT < 0) return k;
  if (MATCH.state !== 'paused') I.endT += dt;
  return Math.min(k, 1 - (1 - I.slow) * clamp(I.endT / I.slowIn, 0, 1));
}); }
/* Men still standing after a while learn where the player is, a line says how many, and the friend's shots start to count */
function efcIntroHunt(dt) {
  const I = EFC_INTRO, me = PL.ent, now = MATCH.time, n = I.crew.filter((b) => b.alive).length;
  for (const w of me.arms.slots) if (w && w.def.key === 'ak47') w.reserve = Math.max(60, w.reserve); // never out of rounds with a man still up
  if (I.t < I.hunt) return;
  if (!I.crateKey) efcIntroKey(String(n), n === 1 ? 'soldier left' : 'soldiers left');
  if ((I.huntT -= dt) > 0) return; I.huntT = 4;
  for (const b of I.crew) if (b.alive && !b.off) { b.lastKnown.copy(me.pos); b.lastSeenT = now - 1; b.chaseE = me; b.contactT = now; }
}

/* ---------- The friend: a rebel walked by the script, who shoots once the APC is dead ---------- */
function efcIntroPal(b) {
  const look = efcLoyaLookClean({ bandana: 'none', shirt: 'work-olive', pants: 'khaki', hat: 'beanie', neck: 'scarf-charcoal', face: 'tripo-remodel', backpack: 'rucksack-olive' }, 'r2'), skin = efcLoyaSkinId(look);
  const was = { model: b.model, team: b.team, squad: b.squad, weapon: b.weapon, skin: b.skin, name: b.name, efcPost: b.efcPost };
  Object.assign(b, { team: PL.ent.team, squad: 0, efcPost: -1, efcOff: false, off: false, alive: true, health: 100, name: '', weapon: WEAPONS.ak47, skin, efcIntroPal: true, efcStarted: false });
  b.model = makeSoldier(skin, 0, WEAPONS.ak47.key); b.arms = makeArms(['ak47'], 60); b.input = makeInput(); b.onGround = true; b.path = null; b.goal = null; b.vel.set(0, 0, 0); b.crouch = false; b.crouchAmt = 0;
  EFC_INTRO.pal = { b, was, to: null, run: false, duck: false, wave: 0, look: null, shot: 0, tgt: null };
}
function efcIntroPalGo(at, run) { const P = EFC_INTRO.pal, to = efcIntroSpot(at); P.to = to; P.run = !!run; P.duck = false; setPath(P.b, to); }
function efcIntroPalThere() { const P = EFC_INTRO.pal; return !P.to || hyp(P.b.pos.x - P.to.x, P.b.pos.z - P.to.z) < 1.1 || !P.b.path; }
function efcIntroPalFar() { return EFC_INTRO.pal.b.pos.distanceTo(PL.ent.pos); }
function efcIntroPalStep(dt, now) {
  const P = EFC_INTRO.pal, b = P.b, I = b.input, me = PL.ent; let dir = null;
  // waits for a player who hangs back, unless he has got there
  if (P.to && !efcIntroPalThere() && !(efcIntroPalFar() > 11 && b.pos.distanceTo(P.to) < me.pos.distanceTo(P.to))) dir = pathDir(b);
  let yaw, pitch = 0; I.fire = false; I.firePressed = false; I.ads = false; I.jump = false;
  if (dir) yaw = Math.atan2(-dir[0], -dir[1]);
  else { const L = P.tgt && P.tgt.alive ? P.tgt.pos : P.look || me.pos; yaw = Math.atan2(-(L.x - b.pos.x), -(L.z - b.pos.z)); }
  if (P.fight && !dir) {
    if (!P.tgt || !P.tgt.alive || now > P.seek) { P.seek = now + 1.5; P.tgt = null; let bd = 1e9; for (const w of EFC_INTRO.crew) { if (!w.alive || w.off) continue; const d = w.pos.distanceTo(b.pos); if (d < bd && lineClear(entEye(b, new V3()), entChest(w, new V3()))) { bd = d; P.tgt = w; } } }
    if (P.tgt) {
      const a = entChest(P.tgt, new V3()).sub(entEye(b, new V3())); yaw = Math.atan2(-a.x, -a.z); pitch = Math.atan2(a.y, hyp(a.x, a.z)); I.ads = true;
      if (now > P.shot && b.arms.fireCd <= 0) { I.firePressed = true; if (++P.n % 4 === 0) P.shot = now + rand(0.8, 1.6); else P.shot = now + 0.14; }
    }
  }
  b.yaw += clamp(angDiff(b.yaw, yaw), -5 * dt, 5 * dt); b.pitch = damp(b.pitch, pitch, 10, dt); b.lookYaw = b.yaw; b.dmgMul = P.fight && EFC_INTRO.t > EFC_INTRO.hunt ? 1 : 0.3;
  I.mx = 0; I.mz = dir ? (P.run ? 1 : 0.72) : 0; I.sprint = !!dir && P.run; I.crouch = P.duck && !dir;
  b.arms.slots[0].reserve = 90; I.reload = b.arms.slots[0].mag === 0;
  ctlMove(b, dt); ctlWeapon(b, dt, now); b.weapon = armsW(b).def; b.mag = armsW(b).mag; animSoldier(b, dt); efcIntroPalWave(b, dt);
}
/* The hand sign: left arm up beside the head, then swept forward, twice */
function efcIntroPalWave(b, dt) {
  const P = EFC_INTRO.pal; if (P.wave <= 0) return; P.wave -= dt;
  const J = b.model.J, S = SIDE_B(-1), t = 2 - P.wave, k = smoothstep(0, 0.3, t) * (1 - smoothstep(1.7, 2, t)), s = 0.5 - 0.5 * Math.cos(Math.max(0, t - 0.3) * 4.5);
  const f = new V3(-Math.sin(b.yaw), 0, -Math.cos(b.yaw)), l = new V3(-Math.cos(b.yaw), 0, Math.sin(b.yaw)), at = J[S.jSh].clone().addScaledVector(l, 0.16 - 0.08 * s).addScaledVector(f, 0.1 + 0.4 * s); at.y += 0.36 - 0.2 * s;
  const H = J[S.jHa].clone().lerp(at, k), pole = J[S.jSh].clone().addScaledVector(l, 0.6).add(new V3(0, -0.3, 0));
  ik2(J[S.jSh], H, SD.ua, SD.fa, pole, J[S.jEl], J[S.jHa]); layoutSoldier(b.model, true);
}
{ const base = EFC.services['runner:update']; efcProvide('runner:update', (b, dt, now) => { if (b.efcIntroPal && EFC_INTRO.pal) { efcIntroPalStep(dt, now); return true; } return base ? base(b, dt, now) : false; }); }

/* ---------- Words in the sky: brushed in Yantis script, turning to English as they are read (the range's wall text) ---------- */
function efcIntroTextMat(map) { return new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, opacity: 0, side: THREE.DoubleSide }); }
/* In the sky towards `to`, but never past the side of the view: a player who looks elsewhere had the last words cut off */
function efcIntroTextAim(T, o, w) {
  const me = PL.ent.pos, d = o.d || 60, view = PL.yaw + Math.PI, half = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect), room = Math.max(0, half - Math.atan(w / 2 / d) - 0.06);
  const to = Math.atan2(o.to[0] - me.x, o.to[1] - me.z) + (o.side || 0) - view, a = view + clamp(Math.atan2(Math.sin(to), Math.cos(to)), -room, room);
  T.mesh.position.set(me.x + Math.sin(a) * d, me.y + o.up, me.z + Math.cos(a) * d);
  T.mesh.lookAt(me.x, T.mesh.position.y - 4, me.z);
}
/* at: a point it hangs over; else in front of the player, `d` metres towards `to` */
function efcIntroText(lines, o) {
  const me = PL.ent.pos, w = o.w || 40, T = efcWallText({ lines, s: 9, style: 'painted', color: o.color || '#f7f2e4', w, pos: [0, 0, 0], rotY: 0 }), m = T.mesh; m.name = 'intro words';
  m.material.dispose(); m.material = efcIntroTextMat(T.tex); m.renderOrder = 4; m.castShadow = false; m.userData.noPrepass = true;
  if (o.at) m.position.set(o.at[0], gy0(o.at[0], o.at[1]) + o.up, o.at[1]);
  else efcIntroTextAim(T, o, w);
  m.lookAt(me.x, m.position.y - (o.at ? 0 : 4), me.z); scene.add(m);
  Object.assign(T, { aim: o.at ? null : () => efcIntroTextAim(T, o, w), t: -(o.wait || 0), hold: o.hold || 9, turn: !!o.at }); EFC_INTRO.texts.push(T); return T;
}
/* A soft dark edge behind the strokes (drawn small, then stretched), so pale words hold against pale clouds */
function efcIntroShade(T) {
  const { cv, g } = T, k = 0.25, c = T.shade || (T.shade = document.createElement('canvas')); c.width = Math.ceil(cv.width * k); c.height = Math.ceil(cv.height * k);
  const q = c.getContext('2d'); q.filter = 'blur(2.5px) brightness(0)'; q.drawImage(cv, 0, 0, c.width, c.height);
  g.save(); g.globalCompositeOperation = 'destination-over'; for (let i = 0; i < 3; i++) g.drawImage(c, 0, 0, cv.width, cv.height); g.restore(); T.tex.needsUpdate = true;
}
function efcIntroTextsTick(dt) {
  const L = EFC_INTRO.texts, still = efcIntroStill();
  for (let i = L.length - 1; i >= 0; i--) {
    const T = L[i]; T.t += dt; if (T.t < 0) continue;
    if (T.aim) { T.aim(); T.aim = null; } // where the player looks now that it shows
    T.p = still ? 1.06 : clamp((T.t - 0.5) / 1.9, 0, 1) * 1.06; { const was = T.sig; efcWallTextDraw(T); if (T.sig !== was || !T.shade) efcIntroShade(T); }
    T.mesh.material.opacity = smoothstep(0, 0.7, T.t) * (1 - smoothstep(T.hold, T.hold + 1.2, T.t));
    if (T.turn) T.mesh.lookAt(PL.ent.pos.x, T.mesh.position.y, PL.ent.pos.z);
    if (T.t > T.hold + 1.3) { scene.remove(T.mesh); T.tex.dispose(); T.mesh.geometry.dispose(); T.mesh.material.dispose(); L.splice(i, 1); }
  }
}
/* The pointer over the RPG crate: a brushed arrow with WHAT WILL YOU DO? above it. Both keep about the same size on screen from the ridge
   to the crate, and show through whatever grows in between */
function efcIntroPointAt() {
  const I = EFC_INTRO, cv = document.createElement('canvas'); cv.width = 160; cv.height = 224;
  const g = cv.getContext('2d'), R = rngOf(41); g.lineCap = g.lineJoin = 'round';
  for (const [col, w] of [['rgba(8,10,8,.7)', 40], ['#f7f2e4', 21]]) {
    g.strokeStyle = col; g.lineWidth = w;
    for (const [x0, y0, x1, y1] of [[82, 26, 79, 188], [28, 132, 80, 194], [134, 128, 80, 194]]) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + R.range(-5, 5), (y0 + y1) / 2 + R.range(-3, 3), x1, y1); g.stroke(); }
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(1.6, 2.24); geo.translate(0, 1.12, 0); // stands on its tip
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false })); m.name = 'intro pointer'; m.renderOrder = 5; m.userData.noPrepass = true;
  scene.add(m); const ask = efcIntroText(['WHAT WILL YOU DO?'], { at: I.crateAt, up: 2.6, w: 9.5, wait: 5, hold: 600 }); ask.mesh.material.depthTest = false;
  I.point = { m, tex, ask, t: 0, out: 0 };
}
function efcIntroPointTick(dt) {
  const P = EFC_INTRO.point, C = EFC_INTRO.crate, a = PL.ent.pos; if (!P) return;
  P.t += dt; if (P.gone) P.out += dt; if (P.out > 0.5) { efcIntroPointEnd(); return; }
  const s = clamp(hyp(a.x - C.x, a.z - C.z) / 12, 0.4, 1.7), bob = efcIntroStill() ? 0 : 0.14 * s * Math.sin(P.t * 3.4);
  P.m.position.set(C.x, C.y + 0.75 + 0.14 * s + bob, C.z); P.m.scale.setScalar(s); P.m.lookAt(a.x, P.m.position.y, a.z); P.m.material.opacity = smoothstep(0, 0.6, P.t) * (1 - P.out / 0.5);
  P.ask.mesh.scale.setScalar(s); P.ask.mesh.position.y = C.y + 0.75 + 3.3 * s;
}
function efcIntroPointEnd() { const P = EFC_INTRO.point; if (!P) return; scene.remove(P.m); P.tex.dispose(); P.m.geometry.dispose(); P.m.material.dispose(); EFC_INTRO.point = null; }
/* The words on screen now, for screen readers and the test */
function efcIntroSay(text) { const U = EFC_INTRO.ui; if (U) U.live.textContent = text; }

/* ---------- The fleet: the engine's helicopter, six of them, low and fast from behind ---------- */
function efcIntroFleet() {
  const me = PL.ent.pos, a = Math.atan2(EFC_INTRO.walk[2][0] - me.x, 0 - me.z), dx = Math.sin(a), dz = Math.cos(a);
  for (const [side, back, up] of [[2, 0, 0], [-16, 24, 5], [19, 30, 4], [-6, 58, 9], [30, 66, 8], [-30, 72, 11]]) {
    const h = { team: PL.ent.team ^ 1, state: 'fly', t: 0, len: 9, mesh: makeHeliMesh(), dir: new V3(dx, 0, dz), pos: new V3(), yaw: Math.atan2(-dx, -dz), sway: side };
    h.from = new V3(me.x - dx * (170 + back) - dz * side, me.y + 19 + up, me.z - dz * (170 + back) + dx * side); h.mesh.name = 'intro fleet';
    efcGunshipPose(h, 0); scene.add(h.mesh); h.snd = Math.abs(side) < 20 ? heliSoundStart(h) : null; EFC_INTRO.helis.push(h);
  }
}
function efcIntroFleetTick(dt) {
  const L = EFC_INTRO.helis, me = PL.ent.pos;
  for (let i = L.length - 1; i >= 0; i--) {
    const h = L[i]; efcGunshipPose(h, dt); if (h.snd) heliSoundUpdate(h);
    const d = h.pos.distanceTo(me); PL.shake = Math.max(PL.shake, clamp(1 - d / 45, 0, 1) * 0.3);
    if (d < 40 && Math.random() < dt * 14) FX.smoke.spawn(me.x + rand(-6, 6), me.y + 0.2, me.z + rand(-6, 6), rand(-3, 3), rand(0.4, 1.4), rand(-3, 3), rand(0.6, 1.2), 0.5, rand(1.4, 2.4), 0.6, 0.53, 0.42, 0.22, 0, -0.05, 1, rand(-1, 1));
    if (h.t >= h.len) { heliSoundStop(h); scene.remove(h.mesh); L.splice(i, 1); }
  }
}

/* ---------- On screen: eyelids, what the friend whispers, the key to press, skip, the title ---------- */
function efcIntroUi() {
  const U = EFC_INTRO.ui = { root: document.createElement('div') }, r = U.root; r.id = 'efcIntro';
  r.innerHTML = `<i class="blur"></i><i class="lid a"></i><i class="lid b"></i><p class="say" aria-live="polite"></p><p class="key" aria-live="polite"></p><p class="live" aria-live="polite"></p><p class="skip"><b>Enter</b> Skip</p>
<section class="ttl" role="dialog" aria-label="Liberation of Yantis" hidden><div class="logo" role="img" aria-label="Liberation of Yantis"></div><p>A Vincent De Nil game</p><button type="button">Continue</button></section>
<style>#efcIntro { position: fixed; inset: 0; z-index: 29; pointer-events: none; color: #f2eee3; font: 600 clamp(15px, 2.1vh, 26px)/1.3 "Barlow Condensed", sans-serif; }
#efcIntro p { margin: 0; text-shadow: 0 1px 3px rgba(0,0,0,.9); }
#efcIntro .blur { position: absolute; inset: 0; opacity: 0; backdrop-filter: blur(0); transition: backdrop-filter 1.8s ease-in, opacity .3s linear; } #efcIntro .blur.on { opacity: 1; backdrop-filter: blur(14px); }
#efcIntro .lid { position: absolute; left: 0; right: 0; height: 51%; background: #000; } #efcIntro .lid.a { top: 0; } #efcIntro .lid.b { bottom: 0; }
#efcIntro .say { position: absolute; left: 50%; bottom: 17%; transform: translateX(-50%); font-size: calc(1.25em * var(--cap, 1)); font-weight: 500; font-style: italic; width: max-content; max-width: 90vw; text-align: center; padding: .2em .8em; background: rgba(10,12,12,.62); } #efcIntro .say:empty { display: none; }
#efcIntro .key { position: absolute; left: 50%; top: 64%; transform: translateX(-50%); padding: .35em .8em; background: rgba(10,12,12,.62); white-space: nowrap; } #efcIntro .key:empty { display: none; }
#efcIntro .key b, #efcIntro .skip b { margin-right: .5em; }
#efcIntro .skip { position: absolute; right: 7%; bottom: 7%; font-size: .85em; color: rgba(242,238,227,.7); }
#efcIntro .live { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
#efcIntro .ttl { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1.1em; background: rgba(4,5,5,.55); opacity: 0; transition: opacity 1.6s ease; pointer-events: auto; } #efcIntro .ttl[hidden] { display: none; } #efcIntro .ttl.on { opacity: 1; }
#efcIntro .ttl .logo { width: min(64vw, 900px); }
#efcIntro .ttl button { margin-top: 1.4em; padding: .5em 1.4em; border: 0; background: none; color: #f2eee3; font: inherit; text-transform: uppercase; letter-spacing: .08em; cursor: pointer; } #efcIntro .ttl button::before { content: ''; display: inline-block; width: .5em; height: .5em; margin-right: .7em; border-radius: 50%; background: #8fd06b; }
#efcIntro .ttl button:focus-visible { outline: 2px solid #f2eee3; outline-offset: 4px; }
/* under the pause menu (30) and the click-to-play prompt (31), which stay in charge */
body.efc-intro #hud, body.efc-intro #msg { visibility: hidden !important; } body.efc-intro #hud * { visibility: hidden !important; }
@media (prefers-reduced-motion: reduce) { #efcIntro .ttl, #efcIntro .blur { transition: none; } }</style>`;
  document.body.appendChild(r);
  for (const k of ['say', 'key', 'live', 'skip', 'ttl', 'blur']) U[k] = r.querySelector('.' + k); U.lids = [...r.querySelectorAll('.lid')];
  U.ttl.querySelector('button').addEventListener('click', efcIntroFinish);
}
/* How far the eyes are open, 0 to 1: dark, two blinks, then open */
function efcIntroLids(t) {
  const U = EFC_INTRO.ui; let k = t < 1 ? 0 : t < 3.4 ? clamp([0.0, 0.34, 0.05, 0.62, 0.12, 1, 1][Math.floor((t - 1) / 0.4)] * (1 - ((t - 1) / 0.4) % 1) + [0.34, 0.05, 0.62, 0.12, 1, 1, 1][Math.floor((t - 1) / 0.4)] * (((t - 1) / 0.4) % 1), 0, 1) : 1;
  if (efcIntroStill()) { for (const l of U.lids) { l.style.opacity = String(1 - clamp(t / 1.5, 0, 1)); } return; }
  U.lids[0].style.transform = `translateY(${-100 * k}%)`; U.lids[1].style.transform = `translateY(${100 * k}%)`;
}
/* The caption, and the friend's voice from his mouth (pack loya_intro, tools/sfx/loya_intro.py) */
function efcIntroWhisper(text, bank) {
  const I = EFC_INTRO; I.ui.say.textContent = Settings.efcBarkCaptions ? text : ''; I.sayT = 3.4;
  if (AU.ready && sfxHas(bank) && sfxPlay(bank, auOut(entHead(I.pal.b, new V3()), 0.02, 1.6), AU.ctx.currentTime + 0.02)) I.voiced.push(bank);
}
function efcIntroKey(bind, text) { const U = EFC_INTRO.ui; if (!U) return; const h = text ? `<b>${esc(bind)}</b>${esc(text)}` : ''; if (U.keyH !== h) { U.keyH = h; U.key.innerHTML = h; } }
const efcIntroPromptBase = efcRpgPrompt;
// eslint-disable-next-line no-global-assign
efcRpgPrompt = function (text) { // the HUD is hidden here: the crate's prompt moves into the intro's own line
  if (!EFC_INTRO.on) { efcIntroPromptBase(text); return; }
  if (text || EFC_INTRO.crateKey) efcIntroKey(keyLabel(bindOf('knife')), text); EFC_INTRO.crateKey = !!text;
};

/* ---------- The steps ---------- */
const EFC_INTRO_BEATS = [
  { id: 'wake', // the camera comes on; a breath, a sigh; the friend
    start(I) { efcSteadyBreath('in'); I.n = 0; },
    step(dt, I) {
      efcIntroLids(I.t);
      if (I.n === 0 && I.t > 1.6) { I.n = 1; efcSteadyBreath('out'); }
      if (I.n === 1 && I.t > 3.8) { I.n = 2; efcIntroWhisper('Ghuro, semta Ballarat.', 'li_ghuro'); }
      if (I.n === 2 && I.t > 7.2) { I.n = 3; efcIntroWhisper('Yalla, yalla.', 'li_yalla'); I.pal.wave = 2; }
      return I.t > 8.8;
    } },
  { id: 'home',
    start(I) { efcIntroPalGo(I.walk[0]); efcIntroText(['THIS IS YANTIS.'], { to: I.walk[1], up: 19, d: 62, wait: 0.6, hold: 13 }); efcIntroText(['THIS IS YOUR HOME.'], { to: I.walk[1], up: 11.5, d: 62, wait: 4, hold: 9.6 }); efcIntroSay('This is Yantis. This is your home.'); I.from0 = PL.ent.pos.clone(); efcIntroKey(['fwd', 'left', 'back', 'right'].map((k) => keyLabel(bindOf(k))).join(' '), 'Follow your friend'); },
    step(dt, I) { if (PL.ent.pos.distanceTo(I.from0) > 4) efcIntroKey('', ''); if (!I.n2 && efcIntroPalThere()) { I.n2 = true; efcIntroPalGo(I.walk[1], true); } return I.n2 && efcIntroPalThere() && I.t > 9 && efcIntroPalFar() < 14; } },
  { id: 'fleet',
    start(I) { I.pal.duck = true; I.pal.look = new V3(0, 0, 0); efcIntroFleet(); efcIntroKey(keyLabel(bindOf('crouch')), 'Get down');
      efcIntroText(['THEY HAVE TAKEN IT FROM YOU.'], { to: [0, 0], up: 21, d: 62, wait: 4.6, hold: 9.5, w: 52 }); efcIntroText(['THEY HAVE TAKEN YOUR LAND.'], { to: [0, 0], up: 13, d: 62, wait: 7.6, hold: 6.5, w: 50 }); efcIntroSay('They have taken it from you. They have taken your land.'); },
    step(dt, I) { if (PL.ent.crouch || I.t > 6) efcIntroKey('', ''); return I.t > 13; } },
  { id: 'magazine', // the quiet: birds, and the AK
    start(I) { I.magOk = false; I.quiet = true; },
    step(dt, I) { if (!I.magOk) efcIntroKey('Hold ' + keyLabel(bindOf('reload')), 'Check your magazine'); else { efcIntroKey('', ''); I.magT = (I.magT || 0) + dt; } return I.magOk ? I.magT > 2.2 : I.t > 16; } },
  { id: 'crate',
    start(I) { I.quiet = false; efcIntroKey('', ''); I.pal.wave = 2; efcIntroPalGo(I.walk[2]); I.crate.locked = false; efcIntroText(['YOUR MISSION IS SIMPLE.'], { to: I.crateAt, up: 17, d: 60, wait: 1, hold: 600, w: 44 }); efcIntroPointAt(); efcIntroSay('Your mission is simple. What will you do?'); },
    step(dt, I) {
      if (I.crate.open && !I.opened) { I.opened = true; if (I.point) I.point.gone = true; for (const T of I.texts) T.hold = Math.min(T.hold, T.t); efcIntroText(['DESTROY THE INVADER.', 'TAKE HIS WEAPONS.'], { at: I.crateAt, up: 1.9, w: 3.6, wait: 0.3, hold: 600 }); efcIntroSay('Destroy the invader. Take his weapons.'); }
      return I.crate.used;
    } },
  { id: 'load',
    start(I) { if (I.point) I.point.gone = true; for (const T of I.texts) T.hold = Math.min(T.hold, T.t + 2); I.quiet = true; },
    step(dt, I) { const w = curW(); if (w.def.id !== 'rpg') return I.t > 3 && (EFC_RPG.slot || {}).mag > 0; if (w.mag > 0) return true; if (I.t > 0.9 && !PL.ent.arms.reload && PL.ent.arms.switching <= 0) startReload(); return false; } },
  { id: 'apc', // it comes up the road; the song comes with it
    start(I) {
      I.quiet = false; I.pal.wave = 2; efcIntroPalGo(I.palFire, true); I.pal.look = new V3(I.stop, 0, 0);
      const V = efcVehMake({ kind: 'apc', x: -96, z: 0, dir: 1, hold: true }), W = efcVehMake({ kind: 'truck', x: -110, z: 0, dir: 1, hold: true }); V.hp = 150; V.role = 'apc'; W.role = 'truck';
      V.want = V.v = W.want = W.v = 8.5; V.stopAt = I.stop; W.stopAt = I.stop - 13; I.veh = [V, W];
      I.song = I.song || efcIntroSong(); I.songVol = 0.25; efcLoopPlay(I.song);
    },
    step(dt, I) {
      const V = I.veh[0]; EFC_RPG.slot && (EFC_RPG.slot.reserve = Math.max(2, EFC_RPG.slot.reserve));
      if (V.alive && V.v === 0) { I.halt = (I.halt || 0) + dt; V.hold = I.halt < 9; } // it finds them if they wait too long
      if (!V.alive) return true;
      if (V.x > -40) efcIntroKey('LMB', 'Fire'); if (curW().def.id !== 'rpg' && V.x > -40) efcIntroKey(keyLabel(bindOf('w3')), 'Take the RPG');
      return false;
    } },
  { id: 'free',
    start(I) {
      efcIntroKey('', ''); if (I.swell && !I.swell.dead) { I.songVol = 0; I.swelling = true; efcLoopPlay(I.swell); } else I.songVol = 1; I.pal.fight = true; I.pal.seek = 0; I.pal.n = 0; I.huntT = 0;
      efcIntroText(['FREE YANTIS!'], { to: [I.stop, -20], up: 17, d: 58, wait: 0.5, hold: 60, w: 46 }); efcIntroSay('Free Yantis!');
      const W = I.veh[1]; W.want = 0; I.outAt = I.t + 1.2;
    },
    step(dt, I) {
      if (I.outAt && I.t > I.outAt && I.veh[1].v < 0.2) { I.outAt = 0; efcAmbOut(I.crew, [I.veh[1]]); efcIntroCrewArm(); I.crewN = I.crew.length; }
      if (!I.outAt) efcIntroHunt(dt);
      return !I.outAt && I.crew.every((b) => !b.alive); // however long it takes: the title never comes over a man still fighting
    } },
  { id: 'last', // the last man falls in slow motion and the picture blurs out
    start(I) { I.endT = 0; I.pal.fight = false; efcIntroKey('', ''); },
    step(dt, I) { if (I.endT > I.blurAt) I.ui.blur.classList.add('on'); return I.endT > I.titleAt; } },
  { id: 'title', // over the blurred, slowed picture
    start(I) { const U = I.ui; LOCK.quiet = false; showLockPrompt(false); U.skip.hidden = true; U.skip.textContent = ''; U.ttl.hidden = false; void U.ttl.offsetWidth; U.ttl.classList.add('on'); if (document.exitPointerLock) document.exitPointerLock(); U.ttl.querySelector('button').focus({ preventScroll: true }); },
    step(dt, I) { return I.endT > I.titleAt + 16; } },
];
function efcIntroNext() {
  const I = EFC_INTRO, B = EFC_INTRO_BEATS[++I.beat]; I.t = 0; if (!B) { efcIntroFinish(); return; }
  B.start(I); efcEmit('intro:beat', B.id);
}
efcOn('mag:readout', (w) => { if (EFC_INTRO.on && w) EFC_INTRO.magOk = true; });
efcOn('tick', (dt) => {
  const I = EFC_INTRO; if (!I.on || I.done || I.beat < 0) return;
  EFC_RAID.hold = 0; I.t += dt; // standing on an extract never ends it
  const paused = MATCH.state === 'paused'; efcIntroSongsTick(dt, paused);
  if (paused) { I.t -= dt; return; } // the raid goes on behind the pause menu; the steps wait, so the title never comes up under it
  if (I.sayT > 0 && (I.sayT -= dt) <= 0) I.ui.say.textContent = '';
  if ((I.bird -= dt) <= 0) { const p = PL.ent.pos, a = rand(0, TAU), near = I.quiet; I.bird = near ? rand(0.7, 1.8) : rand(2.5, 6); if (I.beat < 6 && !I.helis.length) sfxBird(new V3(p.x + Math.cos(a) * rand(8, 18), p.y + rand(3, 7), p.z + Math.sin(a) * rand(8, 18))); }
  efcIntroTextsTick(dt); efcIntroPointTick(dt); efcIntroFleetTick(dt); efcIntroHeal(dt);
  if (EFC_INTRO_BEATS[I.beat].step(dt, I)) efcIntroNext();
});
function efcIntroTitled() { const B = EFC_INTRO_BEATS[EFC_INTRO.beat]; return EFC_INTRO.on && !EFC_INTRO.done && !!B && B.id === 'title'; }
// the title gives the mouse back by itself: that is not the player asking for the pause menu
document.addEventListener('pointerlockchange', (e) => { if (document.pointerLockElement !== canvas && efcIntroTitled()) e.stopImmediatePropagation(); }, true);
addEventListener('keydown', (e) => {
  const I = EFC_INTRO, title = efcIntroTitled(); if (!I.on || I.done || e.repeat || MATCH.state !== 'playing') return;
  if (title ? !['Enter', 'Escape', 'KeyP'].includes(e.code) : e.code !== 'Enter' || !pointerActive()) return; // without the mouse, a key only takes it back
  if (title && e.code === 'Enter' && e.target.closest && e.target.closest('#efcIntro')) return; // the button takes it
  e.preventDefault(); e.stopImmediatePropagation(); efcIntroFinish();
}, true);

/* ---------- The menu: Campaign goes through it once; its own entry plays it again ---------- */
function efcIntroNewPlayer() { try { return !localStorage.getItem('loya-campaign-v1'); } catch (e) { return false; } }
efcOn('ui:init', () => {
  if (EFC_SLICE) return; // the public slice has no campaign to open
  const c = $('efcMmCampaign'), after = $('efcMmRange') || $('efcMmSettings');
  if (c) c.addEventListener('click', (e) => { if (EFC.loya.test || efcIntroSeen() || !efcIntroNewPlayer()) return; e.stopImmediatePropagation(); efcIntroOpen('campaign'); }, true);
  if (!after || $('efcMmIntro')) return;
  const b = document.createElement('button'); b.className = 'mbtn m2'; b.type = 'button'; b.id = 'efcMmIntro'; b.innerHTML = '<b>This is Yantis</b><span>Play the opening</span>'; b.addEventListener('click', () => efcIntroOpen('menu')); after.after(b);
});
/* On the loading screen (89f): the fleet's helicopter, the engine's own geometry and materials, and the words in the sky */
if (typeof efcRaidWarm === 'function') efcRaidWarm((W) => {
  if (W.map !== 'convoy' || !(EFC_INTRO.opening || EFC_INTRO.on)) return;
  const G = heliGeometry(); for (const [g, m] of [[G.gBody, G.body], [G.gDark, G.dark], [G.gGlass, G.glass], [G.gRotor, G.dark], [G.disc, G.blur], [G.gTail, G.dark]]) W.mesh(g, m);
  const T = new THREE.CanvasTexture(document.createElement('canvas')); T.colorSpace = THREE.SRGBColorSpace; W.mesh(new THREE.PlaneGeometry(1, 1), efcIntroTextMat(T));
});
