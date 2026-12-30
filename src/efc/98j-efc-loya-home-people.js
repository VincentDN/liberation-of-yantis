/* LoYa: the people in the camp (98i, GREATEST.md W16). Every one of them is a fighter of this save, by name and home, in their own clothes:
   the fit sit by the fire, stand about and keep watch, the wounded lie in the bunkhouse. The Lead rebel is you. Somebody who died leaves
   the seat by the fire empty for EFC_FOLK.mourn days; nobody says so. The poses are data in the figure's own frame (metres, feet on the
   ground at the origin, facing -z), placed as Kaiser Cat is on the range (66-efc-range-fox.js, whose joint solver this uses).
   Look at somebody to read the name; F and they say a line or two, all of it true in this campaign. By the fire they talk among
   themselves: about this war (98p2), and Partisan's conversations (98c). The numbers here are the lodge's; the other places' are in 98m. The names of the dead stand on the hideout's beam (66-efc-range-beam.js), here under the gallery. */
const EFC_FOLK = {
  list: [], beam: [], group: null, hover: null, convo: null, nextChat: 0, mourn: 5, look: 4.5, reach: 3.4, blanket: null, // days; m a head turns to you; m to talk
  fire: { x: 9.6, z: 17.4 },
  beamAt: { x: 14, w: 11.4, h: 0.5, deep: 0.24, y: 2.43, z: 26.12 }, // hung under the gallery's front edge, facing the yard
  // seats, the first to be taken first: at (x, z), facing (towards, or a yaw), pose; h: height of the seat above the ground
  seats: [
    { x: 9.7, z: 19.75, at: 'fire', pose: 'guitar', stump: true },
    { x: 7.72, z: 17.28, at: 'fire', pose: 'warm', by: true }, { x: 11.16, z: 18.64, at: 'fire', pose: 'mug', by: true }, { x: 9.14, z: 15.7, at: 'fire', pose: 'lean', by: true },
    { x: 11.44, z: 17.78, at: 'fire', pose: 'rifle', by: true }, { x: 7.9, z: 18.12, at: 'fire', pose: 'mug', by: true }, { x: 10.06, z: 15.7, at: 'fire', pose: 'warm', by: true },
    { x: -10.6, z: 21.4, yaw: Math.PI / 2 + 0.25, pose: 'watch' },
    { x: 13.6, z: 21.6, yaw: 0.75, pose: 'cross' }, { x: 12.5, z: 22.5, yaw: -0.35, pose: 'stand' },
    { x: 24.2, z: 20.3, yaw: 1.2, pose: 'cross' }, { x: 3.4, z: 16.6, yaw: -2.0, pose: 'stand' }, { x: 5.6, z: 24.9, yaw: 0.3, pose: 'cross' },
  ],
  // lower bunks of the bunkhouse, nearest the door first; head: which way the head lies along x
  beds: [[30.2, 21.2, 1], [30.2, 16.0, 1], [26.4, 21.4, -1], [30.2, 14.0, 1], [26.4, 14.6, -1], [30.2, 23.1, 1], [26.4, 23.3, -1]],
  mattress: 0.55,
};
const EFC_FOLK_SIT = { pel: [0, 0.565, 0.02], che: [0, 1.0, -0.06], head: [0, 0.186, -0.03], elbow: {}, foot: { L: [-0.13, 0.077, -0.42], R: [0.14, 0.077, -0.38] }, fy: [0.2, -0.2], turn: 1.0 };
const EFC_FOLK_STAND = { pel: [0, 0.975, 0], che: [0, 1.41, 0.01], head: [0, 0.187, -0.025], elbow: {}, foot: { L: [-0.12, 0.077, 0.02], R: [0.13, 0.077, -0.06] }, fy: [0.25, -0.35], turn: 1.0 };
const EFC_FOLK_POSE = {
  warm: { ...EFC_FOLK_SIT, che: [0, 0.98, -0.13], hand: { L: [-0.1, 0.8, -0.5], R: [0.12, 0.84, -0.48] } }, // hands out to the fire
  lean: { ...EFC_FOLK_SIT, che: [0, 0.94, -0.24], head: [0, 0.176, -0.07], hand: { L: [-0.035, 0.66, -0.52], R: [0.045, 0.69, -0.51] }, pitch: -0.18 }, // elbows on the knees
  mug: { ...EFC_FOLK_SIT, hand: { L: [-0.13, 0.62, -0.36], R: [0.1, 0.86, -0.32] }, prop: 'mug' },
  rifle: { ...EFC_FOLK_SIT, che: [0, 0.98, -0.12], hand: { L: [-0.22, 0.7, -0.33], R: [0.17, 0.68, -0.27] }, prop: 'rifle', pitch: -0.3 }, // across the knees
  guitar: { ...EFC_FOLK_SIT, che: [0, 0.99, -0.08], head: [0, 0.18, -0.05], hand: { L: [-0.4, 0.92, -0.3], R: [0.12, 0.76, -0.3] }, foot: { L: [-0.15, 0.077, -0.4], R: [0.12, 0.077, -0.44] }, prop: 'guitar', yaw: 0.35, pitch: -0.25, turn: 0.5 },
  stand: { ...EFC_FOLK_STAND, hand: { L: [-0.27, 0.9, -0.08], R: [0.27, 0.9, -0.06] } },
  cross: { ...EFC_FOLK_STAND, elbow: { L: [-0.25, 1.14, -0.13], R: [0.25, 1.13, -0.13] }, hand: { L: [0.1, 1.17, -0.24], R: [-0.1, 1.14, -0.27] } },
  watch: { ...EFC_FOLK_STAND, hand: { L: [-0.2, 1.16, -0.3], R: [0.13, 1.02, -0.17] }, prop: 'slung', turn: 0.7 },
  lie: { pel: [0, 0.96, 0], che: [0, 1.39, 0], head: [0, 0.18, -0.05], elbow: {}, hand: { L: [-0.05, 1.08, -0.2], R: [0.26, 0.86, -0.02] }, foot: { L: [-0.1, 0.12, -0.02], R: [0.11, 0.12, -0.04] }, fy: [0, 0], lie: true },
};

/* ---------- Who is there ---------- */
function efcFolkCap(id) { return String(id).charAt(0).toUpperCase() + String(id).slice(1); }
function efcFolkBand() {
  const c = efcLoyaRead(EFC_LOYA_KEYS.campaign), B = c && c.band && typeof c.band === 'object' ? c.band : null, F = B && B.fighters;
  if (!F || typeof F !== 'object') return { c: null, folk: EFC_ALLY_FALLBACK.map((a) => ({ ...a })), dead: [] }; // no campaign yet: its founders
  const folk = Object.entries(F).filter(([id, f]) => id !== 'player' && f && typeof f === 'object')
    .map(([id, f]) => ({ id, name: String(f.name || efcFolkCap(id)), from: f.homeName || '', class: f.class, cosmetics: f.cosmetics, wounded: !!f.wounded, healIn: +f.healIn || 0, joined: +f.joined || 0 }));
  return { c, folk, dead: (Array.isArray(B.fallen) ? B.fallen : []).filter((f) => f && typeof f.name === 'string') };
}
function efcFolkMissed(c, dead) { const day = c && c.world && c.world.clock ? c.world.clock.day : 0; return dead.filter((f) => day - (+f.day || 0) < EFC_FOLK.mourn).slice(-3); }
/* Seats for the fit: the ones by the fire that the dead left stay empty (which ones: from the name, so the same every evening) */
function efcFolkSeats(fit, missed) {
  const S = EFC_FOLK.seats, by = S.filter((s) => s.by), empty = new Set();
  for (const f of missed) { let h = 0; for (const ch of f.name) h = (h * 31 + ch.charCodeAt(0)) >>> 0; for (let k = 0; k < by.length; k++) { const s = by[(h + k) % by.length]; if (!empty.has(s)) { empty.add(s); break; } } }
  const free = S.filter((s) => !empty.has(s));
  return { pairs: fit.slice(0, free.length).map((p, i) => [p, free[i]]), empty: [...empty] };
}

/* ---------- Building them ---------- */
/* Nobody wears a rucksack at home: the same look without its pack */
const efcFolkPack0 = efcLoyaWardPack;
efcLoyaWardPack = function (B, skin, hi) { if (SKINS[skin].loya.backpack.shape !== 'none') efcFolkPack0(B, skin, hi); };
function efcFolkSkin(p) {
  const id = efcLoyaSkinId(efcLoyaLookFor({ id: p.id, name: p.name, cosmetics: p.cosmetics })), own = id + 'h', L = SKINS[id].loya; if (p.fresh || p.bandage) return efcDaySkin(id, p); // just arrived, or just hurt (98m3)
  if (!SKINS[own]) SKINS[own] = Object.assign({}, SKINS[id], { loya: Object.assign({}, L, { backpack: Object.assign({}, L.backpack, { shape: 'none' }) }) });
  return own;
}
function efcFolkAdd(p, pose, x, z, yaw, extra = {}) {
  const D = EFC_FOLK_POSE[pose], skin = efcFolkSkin(p), M = makeSoldier(skin, 0, 'ak47'), mat = soldierMaterial(skin, 'npc'), y = gy0(x, z);
  skinTone(skin, 0, mat.color); mat.userData.skU?.tag?.value.setHex(0x3a3a31).convertSRGBToLinear(); // no recognition bands at home, as Kaiser Cat
  M.lod.mat = mat; for (const k of ['hi', 'lo']) if (M.lod[k]) M.lod[k].material = mat;
  M.gun.visible = false; M.fp = [0, 0]; M.fy = D.fy.slice(); M.root.name = 'camp ' + p.name;
  const e = { id: 'camp-' + p.id, alive: true, pos: new V3(x, y, z), model: M, name: p.name, efcAlly: { name: p.name, from: p.from }, p, D, pose, yaw, turn: D.yaw || 0, pitch: D.pitch || 0, ph: Math.random(), said: 0, props: [], ...extra };
  if (D.prop) efcHomeProp(e, D.prop);
  EFC_FOLK.list.push(e); efcFolkPose(e, 0); setSoldierLod(M, true);
  return e;
}
function efcHomeFolkBuild() {
  const F = EFC_FOLK; efcHomeFolkClear(); efcHomeFireBuild();
  F.group = new THREE.Group(); F.group.name = 'camp'; scene.add(F.group);
  const { c, folk, dead } = efcFolkBand(), missed = efcFolkMissed(c, dead), fit = folk.filter((p) => !p.wounded), hurt = folk.filter((p) => p.wounded);
  F.c = c; F.missed = missed; const day = efcDayRead(c, fit, hurt), seats = efcFolkSeats(day.fit, missed); F.empty = seats.empty; // day: the newcomers by the fire, a friend by a bed (98m3)
  for (const [p, s] of seats.pairs) efcFolkAdd(p, s.pose, s.x, s.z, s.at === 'fire' ? Math.atan2(-(F.fire.x - s.x), -(F.fire.z - s.z)) : s.yaw, { by: !!s.by || !!s.stump });
  hurt.slice(0, F.beds.length).forEach((p, i) => { const [x, z, head, up = F.mattress] = F.beds[i]; efcFolkAdd(p, 'lie', x - head * 0.02, z, head * Math.PI / 2, { bed: true, up }); efcFolkBlanket(x, z, head, up); });
  efcDayPlace(day);
  const B = F.beamAt; F.beam = efcBeamMake(F.group, efcBeamNames(), B.w, B.h, B.deep, B.x, gy0(F.fire.x, F.fire.z) + B.y, B.z, 1); F.beam[1].material.color.setHex(0xd2b8a2); // in the last sun: darker than the range's lamps need it
  efcYardPlace(c, F.group); // guns, cloth and bread (98l)
  efcHomeRadioBuild(); // when nobody is there to play (98k)
  F.nextChat = 0; F.convo = null;
}
/* A blanket over the legs, low-poly: a bent sheet */
function efcFolkBlanket(x, z, head, up) {
  const g = new THREE.PlaneGeometry(1.08, 0.84, 5, 8), P = g.attributes.position, R = rngOf(Math.round(x * 7 + z * 13));
  for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = P.getY(i), k = Math.max(0, 1 - Math.abs(v / 0.41) ** 2.6); P.setXYZ(i, u, 0.03 + 0.34 * Math.sqrt(k) + R.range(-0.012, 0.012), v); }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: new THREE.Color([0x5a5f48, 0x6a4a3a, 0x4c5560][Math.floor(R.range(0, 3))]).convertSRGBToLinear(), roughness: 1, flatShading: true, side: THREE.DoubleSide }));
  m.position.set(x - head * 0.46, gy0(x, z) + up, z); m.castShadow = m.receiveShadow = true; EFC_FOLK.group.add(m);
}
function efcHomeFolkClear() {
  const F = EFC_FOLK;
  for (const e of F.list) efcSoldierDrop(e.model);
  efcBeamDrop(F.beam); F.beam = []; F.list = []; F.hover = null; F.convo = null;
  if (F.group) { scene.remove(F.group); F.group.traverse((m) => { if (m.isMesh && !m.userData.efcShared) { m.geometry.dispose(); [].concat(m.material).forEach((k) => { if (k.map) k.map.dispose(); k.dispose(); }); } }); F.group = null; }
  efcHomeFireClear();
}

/* ---------- Every step ---------- */
const _efcFolk = { v: new V3(), q: new THREE.Quaternion(), e: new THREE.Euler(0, 0, 0, 'YXZ') };
function efcFolkPose(e, dt) {
  const D = e.D, M = e.model, t = efcFoxStill() ? 0 : EFC_HOME.t, J = efcFoxJoints(D, t / 4.4 + e.ph, e.pose === 'guitar' ? efcHomeStrum(t) : null), v = _efcFolk.v;
  for (let i = 0; i < 15; i++) {
    const p = J[i]; if (D.lie) p.set(p.x, -p.z, p.y - 1.0); // on their back: the head along +z
    M.J[i].copy(p).applyAxisAngle(UP, e.yaw).add(v.set(e.pos.x, e.pos.y + (D.lie ? e.up + 0.13 : 0), e.pos.z));
  }
  layoutSoldier(M, !D.lie);
  if (D.lie) return;
  const me = PL.ent && PL.ent.pos, h = M.J[J_HEAD]; let ty = D.yaw || 0, tp = D.pitch || 0;
  if (me && MATCH.state === 'playing') {
    const dx = me.x - h.x, dz = me.z - h.z, d = Math.hypot(dx, dz), a = angDiff(e.yaw, Math.atan2(-dx, -dz));
    if ((d < EFC_FOLK.look && Math.abs(a) < 1.5 && e.pose !== 'guitar') || e.talkT > MATCH.time) { ty = clamp(a, -D.turn, D.turn); tp = clamp(Math.atan2(me.y + 1.6 - h.y, d), -0.5, 0.45); }
    else if (EFC_FOLK.convo && e.by) { const o = EFC_FOLK.convo.who.find((q) => q !== e); if (EFC_FOLK.convo.who.includes(e) && o) { ty = clamp(angDiff(e.yaw, Math.atan2(-(o.pos.x - h.x), -(o.pos.z - h.z))), -D.turn, D.turn); tp = 0; } }
  }
  const k = dt ? 1 - Math.exp(-3.5 * dt) : 1; e.turn += (ty - e.turn) * k; e.pitch += (tp - e.pitch) * k;
  const H = M.bones[SB.HEA]; H.quaternion.copy(_efcFolk.q.setFromEuler(_efcFolk.e.set(e.pitch, e.yaw + e.turn, 0))).multiply(soldierRest().q[SB.HEA]); H.updateMatrixWorld(true);
  for (const o of e.props) o.step(e);
}
function efcHomeFolkStep(dt) {
  const F = EFC_FOLK, me = PL.ent.pos;
  for (const e of F.list) { const d = e.pos.distanceTo(me), hi = d < 16; if (e.model.lod.hiOn !== hi) setSoldierLod(e.model, hi); if (d < 40) efcFolkPose(e, dt); }
  efcFolkPick(); efcFolkChat();
}
/* The one you look at, within reach, nothing between */
function efcFolkPick() {
  const F = EFC_FOLK, U = EFC_HOME.ui; let best = null, bd = 0.2; const p = _efcFolk.v, eye = camera.position, f = new V3(0, 0, -1).applyQuaternion(camera.quaternion);
  for (const e of F.list) {
    p.copy(e.model.J[J_CHE]).lerp(e.model.J[J_HEAD], 0.4).sub(eye); const d = p.length(); if (d > F.reach) continue;
    const a = p.angleTo(f) * Math.min(1, d / 1.6); if (a < bd) { bd = a; best = e; }
  }
  // not through a wall: looked for at eye height over them, where a bench is no wall. Whoever lies in a bunk is inside its box
  if (best && best.pose !== 'lie') { p.set(best.pos.x - eye.x, best.pos.y + 1.6 - eye.y, best.pos.z - eye.z); const d = p.length(); p.multiplyScalar(1 / d); if (rayWorld(eye.x, eye.y, eye.z, p.x, p.y, p.z, Math.max(0.05, d - 0.3), 2)) best = null; }
  F.hover = best; const spot = efcDoSpot(), on = best || spot; if (!U || U.who === on) return; U.who = on; // nobody: the thing you stand in front of (98m5)
  U.p.classList.toggle('show', !!on); if (on) U.p.innerHTML = `<b>F</b><span>${esc(best ? efcAllyFull(best) : EFC_DO.say[spot])}</span>`;
}

/* ---------- What they say ---------- */
function efcFolkDays(h) { const d = Math.max(1, Math.round(h / 24)), n = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'][d] || d; return h < 20 ? 'Up again tonight, they tell me.' : `${n} more day${d === 1 ? '' : 's'} on my back.`; }
/* Whoever keeps watch at the gate knows how near the occupier is to finding the camp (W31, island/loya/camp-hunt.js: told, state) */
function efcFolkWatch(c) {
  const h = c && c.world && c.world.campHunt; if (!h || typeof h !== 'object') return '';
  return h.state === 'marching' ? 'They are coming here. Sleep in your boots.' : h.state === 'gathering' ? 'They know where we are.' : ['', 'They ask about us in the villages.', 'Patrols in the hills again. Closer.'][h.told] || '';
}
/* Two lines at most, all from the save: the wound, who is missing, the last raid, what they were part of (98p2), home */
/* What they say of themselves once the news is told: each has lines of their own, so the camp does not repeat itself. Nothing here claims
   anything about the war or the band. The rest: for whoever is up and about; bed: for the wounded in the bunks */
const EFC_FOLK_SELF = {
  was: ['I used to repair clocks. Now I only listen to them.', 'I was a teacher. They were noisier than you are.', 'I planted figs the year they came. Somebody should be eating them.', 'I had a shop. The key is still in my pocket.', 'I was going to be married in the autumn. I am still going to be.', 'I worked the ferry. This is the longest I have been dry.', 'Ask me about bees. Nobody ever asks about bees.', 'I drove the bus to Yantov. I know every bend, and who was always late.', 'I laid roof tiles. From up there you see everything coming.', 'I baked at four every morning. I still wake at four.', 'I tuned pianos. Rifles are easier, they only have the one note.', 'I kept goats. They took orders about as well as we do.', 'I sorted the post. I know who wrote to whom, and I will never say.', 'I mended nets. It is the same as waiting, with your hands busy.', 'I painted signs. Half the shops on this coast are my handwriting.', 'I was studying to be a nurse. I got as far as bandages.'], // before the war: one each, the same on every visit
  rest: ['My mother salted everything. I understand her now.', 'I can take this rifle apart in the dark. Putting it back is slower.', 'Do not lend anybody your spoon.', 'I dreamt of the sea. There was nobody on it.',
    'These boots were somebody else\u2019s. They still walk his way.', 'The dog in the valley barks at them and never at us.', 'I have one letter. I know it by heart, so I keep it dry.',
    'My father says a wall is only as good as its lowest stone.', 'Someone hums in their sleep. I will not say who.', 'I miss an ordinary Tuesday.', 'The coffee is mostly not coffee.',
    'You learn which stones move at night.', 'I have not looked in a mirror since the spring.',
    'My brother would have hated this soup.', 'I can carry more than I look.', 'I count us when we go to sleep. Then I count again.', 'If I whistle, it means nothing. I just whistle.', 'There is a song about this hill. It is not a good song.', 'I am saving one clean shirt.',
    'My hands are always cold. The trigger does not mind.', 'The stars are the same ones. I checked.', 'I never liked shooting. I am good at it, that is all.',
    'When this is over I will sleep until noon, and nobody will knock.', 'My grandmother hid bread under the floor. I thought she was mad.', 'I walk the edge of the camp every night. It helps.', 'Save the string. You always need string.',
    'They took the bell from our church. I still hear it on Sundays.', 'Keep your socks dry and argue about the rest.', 'I do not hate them in the mornings. It comes later.'],
  bed: ['It only hurts when I am bored.', 'Tell me what the sky looks like.', 'I have counted the planks. There are nineteen.', 'Do not let them give my bunk away.', 'Leave the lamp a little longer.', 'I will be up before you need me.', 'Somebody keeps bringing me soup. I think it is the same soup.', 'The ceiling and I have made our peace.'],
};
/* Who they were (by id, whoever joined first chooses first, so a newcomer changes nobody's past), then three more; no two people share a line
   while there are enough */
function efcFolkWas(e) {
  const W = EFC_FOLK_SELF.was, used = new Set(), all = EFC_FOLK.list.map((q) => q.p).sort((a, b) => (a.joined || 0) - (b.joined || 0) || (String(a.id) < String(b.id) ? -1 : 1));
  for (const p of all) {
    let h = 7; for (const ch of String(p.id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    let i = h % W.length; for (let k = 0; k < W.length && used.has(i); k++) i = (i + 1) % W.length;
    used.add(i); if (p === e.p) return W[i];
  }
  return W[0];
}
function efcFolkSelf(e) {
  const L = EFC_FOLK_SELF[e.bed ? 'bed' : 'rest'], mates = EFC_FOLK.list.filter((q) => !q.bed === !e.bed), i = mates.indexOf(e), n = Math.max(1, mates.length), out = [efcFolkWas(e)];
  for (let k = 0; k < 3 && i + k * n < L.length; k++) out.push(L[i + k * n]);
  return out;
}
function efcFolkLines(e) {
  const F = EFC_FOLK, p = e.p, i = F.list.indexOf(e), out = [], gone = F.missed || [];
  out.push(...efcDayLines(e)); if (p.wounded) out.push(efcFolkDays(p.healIn));
  if (e.pose === 'watch') { const w = efcFolkWatch(F.c); if (w) out.push(w); }
  if (gone.length) { const g = gone[i % gone.length].name; out.push([`${g} is on the beam now.`, `I keep a place for ${g}.`, `${g} should be here.`][i % 3]); }
  const last = F.c && Array.isArray(F.c.log) ? F.c.log.filter((x) => x && x.kind === 'result').at(-1) : null;
  if (last && typeof last.changed === 'string' && i % 2 === 0) { const s = /^[^.]+\./.exec(last.changed); if (s) out.push(`${s[0]} I heard.`.replace('. I heard.', ', I heard.')); }
  const war = efcCampWarLine(p); if (war) out.push(war);
  if (p.from) out.push(p.joined > 0 ? `I came from ${p.from} on day ${p.joined}.` : `${p.from} is home. This will do.`);
  if (!out.length) out.push('Sit down. It is warm here.');
  return out.slice(0, 2).concat(efcFolkSelf(e));
}
function efcHomeTalk() {
  const e = EFC_FOLK.hover; if (!e) return void efcDoUse(); // the rack, the beam or the map table (98m5)
  const L = efcFolkLines(e), text = L[e.said++ % L.length], dur = efcBanterRead(text); if (EFC_FOLK.convo && EFC_FOLK.convo.who.includes(e)) { EFC_FOLK.convo = null; EFC_FOLK.nextChat = MATCH.time + 20; }
  e.talkT = MATCH.time + dur; efcBanterSay(e, text, 'camp', 0, dur);
}
/* By the fire two of them talk while you are near enough to hear it, on Partisan's timing (98c) */
function efcFolkChat() {
  const F = EFC_FOLK, now = MATCH.time; if (!F.nextChat) F.nextChat = now + 7;
  const near = Math.hypot(PL.ent.pos.x - F.fire.x, PL.ent.pos.z - F.fire.z) < 12;
  if (F.convo && !near) { F.convo = null; F.nextChat = now + 6; }
  if (F.convo) {
    const C = F.convo; if (now < C.at) return;
    if (C.i >= C.lines.length) { if (C.done) C.done(); F.convo = null; F.nextChat = now + 18 + Math.random() * 25; return; }
    const [who, text] = C.lines[C.i++], dur = efcBanterRead(text); efcBanterSay(C.who[who], text, 'chat', 0, dur); C.at = now + dur + 0.3; return;
  }
  if (!near || now < F.nextChat) return;
  const L = F.list.filter((e) => e.by && e.pose !== 'guitar'); if (L.length < 2) { F.nextChat = now + 30; return; }
  const W = efcCall('camp:warTalk', L); if (W) { F.convo = { ...W, i: 0, at: now }; return; } // this war (98p2), when there is something to say
  const a = L.splice(Math.floor(Math.random() * L.length), 1)[0], b = L[Math.floor(Math.random() * L.length)];
  F.convo = { lines: efcBanterCard([a, b]), i: 0, who: [a, b], at: now };
}
