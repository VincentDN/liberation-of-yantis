/* LoYa: things to do in the camp (98i, GREATEST.md W111). F in front of a thing does what the thing is for; somebody you look at comes first (98j):
   - the gun rack opens the stash screen (loadout and workbench, 50-efc-ui-hideout.js) over the camp. The camp stands still behind it and Back
     leads to the fire again, with nothing loaded twice. The game counts as being in its menu meanwhile: that screen and the bench work only there;
   - the beam reads its names, one caption each, in your own voice. F again goes on to the next, walking away stops it;
   - the map table leads back to the island, as M does.
   Only screens that exist. The campaign save is not written here and its clock does not move; what you do in the stash is yours. */
const EFC_DO = {
  open: false, spot: null, read: null, h: 0.8, w: 1.52, d: 0.94, // m: the table's height, the sheet on it
  reach: { rack: 3, table: 2.6, beam: 6.5 }, say: { rack: 'Guns and loadout', table: 'Island map', beam: 'Read the names' }, title: 'Guns and loadout', sub: 'Pick what you take into the next raid. The fire is where you left it.', was: null,
  // the island as somebody drew it: how far the coast is every 5 degrees from the east, clockwise, and the high ground (island/map/island.js heightAt, PEAKS; test-loya-home-do.mjs compares)
  coast: [358, 396, 412, 434, 428, 374, 326, 304, 290, 294, 302, 292, 276, 264, 254, 248, 238, 232, 234, 242, 252, 260, 282, 304, 330, 348, 356, 366, 344, 322, 324, 328, 342, 358, 364, 346, 324, 296, 286, 288, 306, 334, 364, 358, 330, 318, 306, 298, 294, 294, 292, 292, 292, 292, 286, 290, 286, 280, 278, 272, 270, 264, 264, 276, 314, 348, 358, 366, 376, 354, 344, 338],
  peaks: [[-120, -90, 170], [60, -170, 130], [210, 40, 120], [-300, 120, 110]],
  at: { kastro: [220, 160], 'agia-marina': [-290, 0], 'fort-orion': [120, 40], myrtia: [320, -30], pelekas: [-150, 200], korfos: [-60, 110], lithia: [-240, -190], vrisi: [160, -200], 'oros-camp': [-180, -30] },
};
/* Where the map table stands in each camp: clear of the way in, the seats and the beds; the map's south edge towards whoever comes from the fire. lit, dim: less light and a darker sheet on pale sand (98m2) */
for (const [id, map] of Object.entries({
  lodge: { x: 7.9, z: 21.7, yaw: 3.0 }, farm: { x: 44.9, z: 13.4, yaw: -1.94 }, fort: { x: -14.6, z: -5.3, yaw: 0.1 }, coast: { x: -73.2, z: 20.9, yaw: 0.2, lit: 0.1, dim: 0.42 }, hills: { x: -34.7, z: 37.2, yaw: 1.96 },
})) EFC_HOME_SITES[id].desk = map;
const efcDoDesk = () => EFC_HOME_SITES[EFC_HOME.site].desk;

/* ---------- The map table ---------- */
/* Built with the map: the table, and an oil lamp on it */
function efcDoBuild(y) {
  const T = efcDoDesk(), M = DECOR; M.place(PF.table(), T.x, y, T.z, T.yaw);
  M.save().move(T.x, y + EFC_DO.h, T.z).rotY(T.yaw); M.move(0.88, 0, -0.38).local(1); M.color([0.3, 0.33, 0.27]);
  M.lathe('steel', [[0, 0], [0.062, 0], [0.066, 0.02], [0.05, 0.055], [0.03, 0.065], [0, 0.065]], 8, { sharp: 0.5 }); M.lathe('steel', [[0.034, 0.165], [0.042, 0.175], [0.03, 0.2], [0, 0.215]], 8, { sharp: 0.5 });
  M.color([1.0, 0.72, 0.38]); M.lathe('plastic', [[0.026, 0.065], [0.042, 0.1], [0.032, 0.165]], 8, { sharp: 0.3 }); M.restore();
  M.lamp(T.x, y + 1.5, T.z, [1, 0.74, 0.45], T.lit || 0.55, 3);
}
/* The sheet: coast, hills, and every place in the colour of whoever holds it today */
function efcDoSheet(c) {
  const D = EFC_DO, W = 1024, H = Math.round(W * D.d / D.w), k = W / 980, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), R = rngOf(77), P = (x, z) => [W / 2 + x * k, H / 2 + z * k * 0.86];
  g.fillStyle = '#a89a78'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(70,52,28,.05)' : 'rgba(230,215,180,.05)'; g.beginPath(); g.ellipse(R.range(0, W), R.range(0, H), R.range(10, 90), R.range(6, 50), R.range(0, 3), 0, TAU); g.fill(); }
  const shore = (f) => { g.beginPath(); D.coast.forEach((r, i) => { const a = i / 72 * TAU, [x, y] = P(Math.cos(a) * r * f, Math.sin(a) * r * f); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
  g.lineJoin = g.lineCap = 'round'; g.strokeStyle = 'rgba(52,70,84,.35)'; g.lineWidth = 2; for (const f of [1.09, 1.05]) { shore(f); g.stroke(); }
  shore(1); g.fillStyle = '#b9ab84'; g.fill(); g.strokeStyle = '#3a2f22'; g.lineWidth = 5; g.stroke();
  g.strokeStyle = 'rgba(74,58,38,.75)'; g.lineWidth = 3; // hills: small strokes, more towards the top
  for (const [px, pz, r] of D.peaks) for (let i = 0; i < r / 9; i++) { const a = R.range(0, TAU), q = r * 0.62 * Math.sqrt(R.range(0, 1)), [x, y] = P(px + Math.cos(a) * q, pz + Math.sin(a) * q), s = 16 - q / r * 12; g.beginPath(); g.moveTo(x - s, y + s * 0.6); g.lineTo(x, y - s * 0.6); g.lineTo(x + s, y + s * 0.6); g.stroke(); }
  const name = (t, x, y) => { const T = [...t.normalize('NFD').replace(/[\u0300-\u036f]/g, '')], s = 3.7; g.lineWidth = s * 1.15; g.strokeStyle = g.fillStyle = '#2a2118'; T.forEach((ch, i) => { const q = efcGlyphOf(ch, 'l'); if (q) efcGlyphDraw(g, q, x + (i - T.length / 2) * 6 * s, y, s, 5 + i * 97); }); };
  for (const [id, p] of Object.entries(EFC_YARD.places)) {
    const [x, y] = P(...D.at[id]), o = efcYardOwner(c, id); g.fillStyle = o === 'resistance' ? '#1d6a45' : o === 'invader' ? '#93291f' : '#7d7460';
    g.beginPath(); g.arc(x, y, 13, 0, TAU); g.fill(); g.strokeStyle = '#2a2118'; g.lineWidth = 3; g.stroke(); name(p[0], x, y + 21);
  }
  const at = D.at[EFC_HOME.at] || D.at['oros-camp'], [x, y] = P(...at); g.strokeStyle = '#1d6a45'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 25, 0.3, TAU + 0.1); g.stroke(); // you are here
  if (!EFC_YARD.places[EFC_HOME.at]) { g.beginPath(); g.moveTo(x - 11, y + 9); g.lineTo(x, y - 11); g.lineTo(x + 11, y + 9); g.closePath(); g.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t;
}
/* Placed with the band (98l): the sheet, its corners lifting a little, held down by three stones */
function efcDoPlace(c, grp) {
  const D = EFC_DO, T = efcDoDesk(), o = new THREE.Group(), geo = new THREE.PlaneGeometry(D.w, D.d, 12, 8), P = geo.attributes.position; D.spot = D.read = null;
  for (let i = 0; i < P.count; i++) { const u = Math.abs(P.getX(i)) / D.w * 2, v = Math.abs(P.getY(i)) / D.d * 2; P.setZ(i, 0.004 + 0.022 * Math.max(0, u + v - 1.55) ** 2 / 0.2 + 0.002 * Math.sin(i * 1.7)); }
  geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: efcDoSheet(c), roughness: 0.95, side: THREE.DoubleSide })); m.material.color.setScalar(T.dim || 1); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; o.add(m);
  const stone = efcHomeMat(0x77736a); for (const [x, z, s] of [[-0.68, -0.38, 0.045], [-0.66, 0.37, 0.05], [0.66, 0.38, 0.04]]) { const q = new THREE.Mesh(new THREE.DodecahedronGeometry(s), stone); q.scale.y = 0.6; q.position.set(x, s * 0.6, z); q.castShadow = true; o.add(q); }
  o.name = 'camp map'; o.position.set(T.x, gy0(T.x, T.z) + D.h, T.z); o.rotation.y = T.yaw; grp.add(o);
}

/* ---------- What you stand in front of ---------- */
const _efcDo = { ray: new THREE.Ray(), box: new THREE.Box3(), a: new V3(), b: new V3(), hit: new V3() };
/* The thing you look at, within its reach: 'rack', 'table', 'beam' or null */
function efcDoSpot() {
  const D = EFC_DO, K = EFC_YARD.rack, B = EFC_FOLK.beamAt, T = efcDoDesk(), Q = _efcDo, y = gy0(EFC_FOLK.fire.x, EFC_FOLK.fire.z); let best = null, bd = 1e9;
  Q.ray.origin.copy(camera.position); Q.ray.direction.set(0, 0, -1).applyQuaternion(camera.quaternion);
  const c = Math.abs(Math.cos(T.yaw)), s = Math.abs(Math.sin(T.yaw)), tx = c + s * 0.5, tz = s + c * 0.5;
  for (const [id, x, y0, y1, z, w, d] of [['rack', K.x, 0, 1.25, K.z - 0.15, K.w / 2 + 0.1, 0.35], ['table', T.x, 0.4, 1.1, T.z, tx, tz], ['beam', B.x, B.y - B.h / 2 - 0.2, B.y + B.h / 2 + 0.2, B.z, B.w / 2, B.deep / 2 + 0.05]]) {
    Q.box.set(Q.a.set(x - w, y + y0, z - d), Q.b.set(x + w, y + y1, z + d)); if (!Q.ray.intersectBox(Q.box, Q.hit)) continue;
    const q = Q.hit.distanceTo(Q.ray.origin); if (q > D.reach[id] || q >= bd) continue;
    const O = Q.ray.origin, L = Q.ray.direction; if (rayWorld(O.x, O.y, O.z, L.x, L.y, L.z, Math.max(0.05, q - 0.1), 2)) continue; // not through a wall
    bd = q; best = id;
  }
  return D.spot = best;
}
function efcDoUse() {
  const s = EFC_DO.spot; if (s === 'rack') efcDoRack(); else if (s === 'table') efcCall('raid:leave'); else if (s === 'beam') efcDoRead();
}

/* ---------- The rack ---------- */
function efcDoRack() {
  const D = EFC_DO; if (D.open || !EFC_HOME.on || MATCH.state !== 'playing') return false;
  D.open = true; for (const k in KEYS) KEYS[k] = false; PL.held = false; PL.adsWant = false; showLockPrompt(false);
  MATCH.state = 'menu'; if (document.pointerLockElement) { LOCK.scriptExit = true; document.exitPointerLock(); }
  const h = $('scr-hideout').querySelector('h2'), p = $('efcHoSub'); D.was = [h.textContent, p.textContent]; h.textContent = D.title; p.textContent = D.sub;
  document.body.classList.add('efc-home-rack'); uiOpen('hideout', []); return true;
}
function efcDoRackShut() {
  const D = EFC_DO; if (!D.open) return false; D.open = false;
  uiHide(); document.body.classList.remove('efc-home-rack'); [$('scr-hideout').querySelector('h2').textContent, $('efcHoSub').textContent] = D.was; UI.screen = 'main'; $('ui').dataset.screen = 'main'; $('scr-hideout').classList.remove('on');
  MATCH.state = 'playing'; LOCK.resumeT = performance.now(); LOCK.quiet = true; requestLock(); return true; // as after the pause menu: the first key or click takes the mouse
}
const efcDoBack0 = uiBack, efcDoMusic0 = efcMenuMusicWant;
uiBack = function () {
  if (document.querySelector('dialog.efc-bench[open]')) return false; // Escape closes the workbench first, by itself
  if (EFC_DO.open && !UI.busy && UI.screen === 'hideout' && !UI.stack.length) { sfxUi('back'); return efcDoRackShut(); }
  return efcDoBack0();
};
efcMenuMusicWant = function () { return !EFC_DO.open && efcDoMusic0(); }; // the guitar by the fire goes on

/* ---------- The beam ---------- */
/* A name as you would say it: who, from where, which day */
function efcDoNames() { return efcBeamNames().map(([n, s]) => { const q = s.split(' · '), day = q.pop(); return `${n}${q[0] ? `, from ${q[0]}` : ''}. ${day[0].toUpperCase()}${day.slice(1)}.`; }); }
function efcDoRead() {
  const D = EFC_DO; if (D.read) { D.read.at = 0; return; } // on to the next
  const L = efcDoNames(); D.read = { L: L.length ? L : ['No names. Everybody is still here.'], i: 0, at: 0 }; EFC_FOLK.convo = null;
}
function efcDoStep() {
  const r = EFC_DO.read; if (!r) return; const B = EFC_FOLK.beamAt, now = MATCH.time; EFC_FOLK.nextChat = Math.max(EFC_FOLK.nextChat, now + 6); // nobody talks through it
  if (Math.hypot(Math.max(0, Math.abs(PL.ent.pos.x - B.x) - B.w / 2), PL.ent.pos.z - B.z) > 9) { EFC_DO.read = null; return; }
  if (now < r.at) return; if (r.i >= r.L.length) { EFC_DO.read = null; return; }
  const t = r.L[r.i++], dur = Math.max(2.4, efcBanterRead(t)); efcBanterSay(PL.ent, t, 'camp-names', 0, dur); r.at = now + dur;
}
efcOn('match:left', () => { const D = EFC_DO; D.spot = D.read = null; if (D.open) { D.open = false; document.body.classList.remove('efc-home-rack'); } });
