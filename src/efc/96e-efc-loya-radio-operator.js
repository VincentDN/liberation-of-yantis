/* W61 (LoYa, 22 Dec 2026): the radio operator. A port of Partisan's rto (reinforce, convoy/ai-squad.js; the comrade's "Radio's down!",
   convoy/sim-combat.js): an alerted, living operator needs EFC_RTO.call seconds on the handset to call the reaction force. Kill him before
   that and nobody comes. One man of the garrison is it (two from EFC_RTO.two men), told apart by the pack and the tall whip antenna with its
   orange tag. HQ's reinforcement squads (96) now go through him:
   - his own post is in a fight: he drops to a knee and calls. HQ then answers at once instead of when the post has fallen silent; that same
     post falling silent later is no second piece of news, so a raid gets no more squads than before, only earlier;
   - anything else that would bring a squad (another post silent, a higher tier): he makes that call first, wherever he is;
   - no operator left alive: no more squads. Mortars and drones still come, until the radio set is destroyed (96d), which ends his calls too.
   The Runner (43) is the other half: he leaves his post on foot and fetches men who are already here, whatever happens to the radio.
   - an ally jams the air (98p): a call that ends in it waits until the air is clear, and is lost if he is dead by then; no new call meanwhile.
   No operator, and HQ as before, in: the first raid of a campaign, a town or camp defence, a prepared ambush, the convoy, the intro, a
   garrison under EFC_RTO.min men. An operator who comes back (respawn) is an ordinary rifleman. Solo host only, like 96.
   Service 'radio:operator': { alive, calling, x, y, z } or null. Events: 'operator:call' b, own; 'operator:sent' b; 'operator:dead' b, { calling, left }. */
const EFC_RTO = {
  min: 5, two: 10, call: 4, close: 7, hear: 60, find: 80, mate: 25, // men; s (Partisan's callTime); m: too near to call, the player is told, listening finds him, a comrade speaks up
  off: false, had: false, job: null, want: null, wait: null, pass: false, called: new Set(), hinted: false, next: 0, sayAt: 0, hum: 0, mark: null, set: null, log: null,
  say: {
    own: ['[post]: contact at our position, send the reaction force!', '[post]: we are under attack. Send a squad!'],
    other: ['[post] does not answer. Send somebody.', 'No word from [post]. We need a squad there.'],
    none: ['Actual: say again? You are breaking up.', 'Actual: nobody to spare. Hold your post.'],
    one: ["They got our radio operator!"], // (another is left: he still calls)
    dead: ["Radio's down! Radio's down!", 'The radio is gone! We are on our own!'],
  },
};
function efcRtoLog(k, o) { if (EFC_RTO.log) EFC_RTO.log.push(Object.assign({ k, t: +MATCH.time.toFixed(2) }, o)); }
function efcRtoSay(k, post) {
  const L = EFC_RTO.say[k], c = post && post.i >= 0 ? efcCall('lost:call', post.i) : null;
  efcEmit('radio:intercept', { text: L[Math.floor(Math.random() * L.length)].split('[post]').join(c ? c + "'s post" : 'the post'), secs: 0 });
}
function efcRtoMen() { return entities.filter((b) => b.efcRto && b.alive && !b.off); }
function efcRtoDeaf() { const S = efcCall('radio:set'); return !!(S && S.down); }
function efcRtoRoom() { return EFC_ESC.squads < efcEscD().maxSquads && efcEscPool().length > 0; }

/* ---------- Who (after the Runner is picked: 43 listens first) ---------- */
function efcRtoPick() {
  if (EFC_RTO.off || MATCH.online || !efcRunRaid()) return;
  const posts = efcCall('warden:posts') || [], target = efcCall('raid:target');
  const men = entities.filter((b) => b.alive && !b.off && efcBrkMan(b) && b.efcPost >= 0);
  const free = men.filter((b) => !b.efcRunner && !b.efcElite && !b.efcShwMade && !b.efcGrenadier && !b.efcRecovery);
  // a post with company, without a Runner, and the operation's own post first, a man with a sniper rifle last; one operator a post
  const rank = (b) => { const M = posts[b.efcPost].members; return (M.length > 1 ? 0 : 4) + (M.some((o) => o.efcRunner) ? 2 : 0) + (b.efcPost === target ? 0 : 1) + (b.weapon.ai.sniper || b.skin === 'sniper' ? 8 : 0); };
  free.sort((a, b) => rank(a) - rank(b) || a.id - b.id);
  let n = men.length >= EFC_RTO.two ? 2 : men.length >= EFC_RTO.min ? 1 : 0; const had = new Set();
  for (const b of free) {
    if (n <= 0) break; if (had.has(b.efcPost)) continue; had.add(b.efcPost); n--;
    b.efcRto = { called: false, skin: b.skin, name: b.name }; EFC_RTO.had = true;
    b.name = b.name.replace(/^Warden /, 'Operator '); efcRtoDress(b, 'operator');
  }
}
function efcRtoDress(b, skin) { b.skin = skin; if (b.model) soldierLook(b.model, skin, skinRel(b)); }
function efcRtoClear() {
  if (typeof entities !== 'undefined') for (const b of entities) { b.efcRto = null; b.efcRtoWas = null; }
  Object.assign(EFC_RTO, { had: false, job: null, want: null, wait: null, pass: false, hinted: false, next: 0, sayAt: 0 }); EFC_RTO.called.clear(); efcRtoShow();
}
efcOn('raid:placed', efcRtoClear);
efcOn('match:left', efcRtoClear);
efcOn('raid:over', () => { EFC_RTO.job = EFC_RTO.want = EFC_RTO.wait = null; EFC_RTO.sayAt = 0; efcRtoShow(); });
efcOn('raid:begin', () => { efcRtoClear(); efcRtoPick(); });
efcOn('scav:spawned', (b) => { const W = b.efcRtoWas; if (!W) return; b.efcRtoWas = null; b.name = W.name; efcRtoDress(b, W.skin); }); // (every bot's spawn emits it)

/* ---------- The call ---------- */
function efcRtoStart(b, post, kind, own) {
  const O = EFC_RTO, me = PL.ent, now = MATCH.time;
  O.job = { b, life: b.spawnAt, t0: now, at: now + O.call, post, kind, own }; O.hum = 0;
  b.path = null; b.goal = null; b.peeking = false; if (own) releaseCover(b);
  efcRtoSay(own ? 'own' : 'other', post); efcRtoLog('call', { n: b.name, own, post: post ? post.i : -1 });
  if (b.pos.distanceTo(me.pos) < O.hear && !O.hinted) { O.hinted = true; hudMsg(`Their radio operator is calling for help. Stop him within ${O.call} seconds`, 'none', O.call); }
  efcEmit('operator:call', b, own);
}
function efcRtoDone() {
  const O = EFC_RTO, J = O.job, E = EFC_ESC, had = E.squads; O.job = null;
  if (efcCall('radio:jam', J.post || J.b.pos)) { O.wait = J; efcRtoLog('jammed', { n: J.b.name }); return; }
  O.pass = true;
  if (J.own) { efcEscHeat(1, 'wipe', J.post); if (J.post) O.called.add(J.post.i); } else efcEscSquadCall(J.post, J.kind); // (his report counts as the post's loss)
  O.pass = false;
  if (E.squads === had) efcRtoSay('none', null); // routine patrols: HQ takes the first word for a bad line (99b)
  efcRtoLog('sent', { squad: E.squads > had }); efcEmit('operator:sent', J.b);
  const W = O.want; O.want = null; if (W) efcEscSquadCall(W.post, W.kind);
}
const efcRtoHeat0 = efcEscHeat, efcRtoSquad0 = efcEscSquadCall;
/* eslint-disable no-global-assign */
efcEscHeat = function (n, why, post) {
  if (why === 'wipe' && post && !EFC_RTO.pass && EFC_RTO.called.delete(post.i)) return; // HQ knows: he called from there
  efcRtoHeat0(n, why, post);
};
efcEscSquadCall = function (post, kind) {
  const O = EFC_RTO;
  if (!O.had || O.off || O.pass || efcRtoDeaf() || !efcRtoRoom()) { efcRtoSquad0(post, kind); return; }
  const at = post || PL.ent.pos, b = efcRtoMen().sort((p, q) => hyp(p.pos.x - at.x, p.pos.z - at.z) - hyp(q.pos.x - at.x, q.pos.z - at.z))[0];
  if (!b) { efcRtoLog('nobody', { post: post ? post.i : -1 }); return; }
  if (O.job || O.wait) O.want = { post, kind }; else efcRtoStart(b, post, kind, false);
};
/* eslint-enable no-global-assign */
efcOn('died', (v) => {
  const O = EFC_RTO, was = v && v.efcRto; if (!was) return;
  const calling = [O.job, O.wait].some((J) => J && J.b === v), silent = !!efcCall('takedown:silent', v), left = efcRtoMen().filter((b) => b !== v).length;
  v.efcRto = null; v.efcRtoWas = was; if (O.job && O.job.b === v) O.job = null; if (O.wait && O.wait.b === v) O.wait = null;
  if (!efcEscOn()) return;
  const W = O.want; if (calling || !left) O.want = null; if (calling && W && left) efcEscSquadCall(W.post, W.kind);
  if (!silent && entities.some((b) => b !== v && b.alive && !b.off && efcBrkMan(b) && b.pos.distanceTo(v.pos) < O.mate)) { O.sayAt = MATCH.time + 1.2; O.sayK = left ? 'one' : 'dead'; }
  efcRtoLog('dead', { calling, left }); efcRtoShow();
  if (!efcRtoDeaf()) hudMsg(calling ? (left ? 'You cut the call off. One more radio operator is left' : 'You cut the call off. HQ sends no more squads') : left ? 'That was a radio operator. One is left' : 'That was their radio operator. HQ sends no more squads', 'none', 4);
  efcEmit('operator:dead', v, { calling, left });
});
efcOn('radio:cut', () => { if (EFC_RTO.job) efcRtoLog('cut', {}); EFC_RTO.job = EFC_RTO.want = EFC_RTO.wait = null; efcRtoShow(); });

efcOn('tick', (dt) => {
  const O = EFC_RTO, now = MATCH.time, J = O.job; if (!O.had || O.off) return;
  efcRtoMark();
  if (O.sayAt && now >= O.sayAt) { O.sayAt = 0; if (efcEscOn()) efcRtoSay(O.sayK, null); }
  if (J) {
    if (!efcEscOn() || !J.b.alive || J.b.spawnAt !== J.life) { O.job = null; efcRtoShow(); return; }
    if ((O.hum -= dt || 0) <= 0) { O.hum = rand(0.7, 1.1); efcRtoNoise(J.b); }
    if (now >= J.at) { efcRtoDone(); efcRtoShow(); }
    return;
  }
  if (O.wait) { if (!efcCall('radio:jammed')) { O.job = O.wait; O.wait = null; efcRtoDone(); } return; }
  if (now < O.next && O.next - now < 1) return;
  O.next = now + 0.25; if (!efcEscOn() || efcRtoDeaf() || !efcRtoRoom() || efcCall('radio:jammed')) return;
  for (const b of efcRtoMen()) {
    if (b.efcRto.called || b.efcExec || b.efcTip) continue;
    const foe = efcRunFoe(b, now); if (!foe || (b.visible && b.pos.distanceTo(foe.pos) < O.close)) continue; // face to face he fights
    const R = b.efcRto, life = b.spawnAt; R.called = true;
    efcBarkAction(b, 'help', () => { if (b.efcRto !== R) return; if (O.job || O.wait || efcRtoDeaf() || !efcRtoRoom()) { R.called = false; return; } efcRtoStart(b, efcWardenPost(b) || null, null, true); }, () => b.efcRto === R && b.spawnAt === life, 'operator', { actionWarning: true });
    return;
  }
});
function efcRtoNoise(b) {
  if (!AU.ready || b.pos.distanceTo(PL.ent.pos) > EFC_RTO.hear) return;
  const o = auOut(b.pos.clone().setY(b.pos.y + 1.2), 0.2, EFC_HEAR.radio, 1.2, 4), t = AU.ctx.currentTime;
  efcRadioSquelch(o, t, 0.4); nz(o, t + 0.1, rand(0.3, 0.55), 'bandpass', 1900, 1400, 1.4, 0.55, 0.04);
}

/* ---------- On one knee, the handset at his ear ---------- */
function efcRtoSet() {
  const O = EFC_RTO;
  if (!O.set) { const g = new THREE.BoxGeometry(0.045, 0.2, 0.055); g.userData.efcKeep = true; O.set = new THREE.Mesh(g, csmMaterial(volumeLit(new THREE.MeshStandardMaterial({ color: 0x202120, roughness: 0.8 })))); O.set.name = 'handset'; }
  return O.set;
}
efcRaidWarm((W) => W.object(efcRtoSet())); // its shader is built on the loading screen
function efcRtoHands(b) {
  const O = EFC_RTO, k = smoothstep(0, 0.35, MATCH.time - O.job.t0), J = b.model.J, S = SIDE_B(-1);
  const f = new V3(-Math.sin(b.yaw), 0, -Math.cos(b.yaw)), l = new V3(-Math.cos(b.yaw), 0, Math.sin(b.yaw));
  efcUnseenLay(b.model); const ear = b.model.bones[SB.HEA].getWorldPosition(new V3()).addScaledVector(l, 0.15).addScaledVector(f, 0.05); ear.y -= 0.07;
  const H = J[S.jHa].clone().lerp(ear, k), pole = J[S.jSh].clone().addScaledVector(l, 0.25).addScaledVector(f, 0.3).add(new V3(0, -1.2, 0));
  ik2(J[S.jSh], H, SD.ua, SD.fa, pole, J[S.jEl], J[S.jHa]); layoutSoldier(b.model, true);
  efcRtoSet();
  if (O.set.parent !== scene) scene.add(O.set);
  O.set.visible = true; O.set.position.copy(J[S.jHa]).addScaledVector(l, -0.03); O.set.rotation.set(0.25, b.yaw, 0, 'YXZ');
}
function efcRtoShow() { if (EFC_RTO.set) EFC_RTO.set.visible = false; }
{ const base = EFC.services['runner:update']; efcProvide('runner:update', (b, dt, now) => {
  if (base && base(b, dt, now)) return true;
  const J = EFC_RTO.job; if (!J || J.b !== b) return false;
  if (b.efcExec || b.efcTip || b.efcStg || !b.onGround || NADES.some((n) => n.fuse < 2.6 && n.p.distanceTo(b.pos) < 6.5 && !allied(n.owner, b))) { efcRtoShow(); return false; } // he keeps talking on the run from a grenade
  b.senseT -= dt; if (b.senseT <= 0) { b.senseT = rand(0.12, 0.22); botSense(b, now); }
  const I = b.input, dx = b.lastKnown.x - b.pos.x, dz = b.lastKnown.z - b.pos.z;
  I.mx = 0; I.mz = 0; I.sprint = false; I.jump = false; I.fire = false; I.firePressed = false; I.ads = false; I.crouch = true;
  if (J.own && hyp(dx, dz) > 1) b.yaw += clamp(angDiff(b.yaw, Math.atan2(-dx, -dz)), -3 * dt, 3 * dt);
  b.pitch = damp(b.pitch, 0, 8, dt); b.lookYaw = b.yaw;
  ctlMove(b, dt); ctlWeapon(b, dt, now); animSoldier(b, dt); efcRtoHands(b); return true;
}); }

/* ---------- His pack's antenna (body and helmet: the Sentry's, 93i), and where he is while the player listens (hold 1) ---------- */
function efcRtoAntenna(B, skin, hi) {
  const G = skinGear(skin), CH = SB.CHE, P = [[0.09, 1.43, 0.24], [0.095, 1.75, 0.25], [0.1, 2.1, 0.275], [0.107, 2.45, 0.32], [0.115, 2.75, 0.385]].map((p) => new V3(...p)), w = hi ? 0.011 : 0.016;
  gBand(B, P, w, w, () => new V3(1, 0, 0), CH, G.handset, () => GEAR_TILE.rub, hi ? 6 : 3);
  gBox(B, 0.05, 0.07, 0.05, 0.01, gMat(0.09, 1.44, 0.24), CH, G.handset, 'poly'); // its foot
  gBox(B, 0.05, 0.12, 0.2, 0.003, gMat(0.112, 2.62, 0.445, 0.25), CH, G.badge, 'nyl'); // the tag
}
const _rtoP = new V3();
function efcRtoMark() {
  const O = EFC_RTO, me = PL.ent; let b = null;
  if (EFC_LISTEN.on && me.alive && !efcRtoDeaf()) b = efcRtoMen().filter((o) => o.pos.distanceTo(me.pos) < O.find).sort((p, q) => p.pos.distanceTo(me.pos) - q.pos.distanceTo(me.pos))[0];
  if (b) { _rtoP.set(b.pos.x, b.pos.y + 2.3, b.pos.z).project(camera); if (!(_rtoP.z < 1 && Math.abs(_rtoP.x) < 0.97 && Math.abs(_rtoP.y) < 0.95)) b = null; }
  if (!b) { if (O.mark) O.mark.style.display = 'none'; return; }
  if (!O.mark) {
    const css = document.createElement('style'); css.textContent = `body #hud.efc-raid.efc-hud-bodycam > #efcRtoMark { visibility: visible; }
#efcRtoMark { position: absolute; left: 0; top: 0; font: 600 calc(13 * var(--hu, 1px))/1.2 var(--hud, sans-serif); color: var(--paper, #eee); text-shadow: 0 1px 2px rgba(0,0,0,.85); text-align: center; pointer-events: none; }
#efcRtoMark::before { content: ''; display: block; width: .6em; height: .6em; margin: 0 auto .25em; border-radius: 50%; background: #f2d04b; }`; document.head.appendChild(css);
    O.mark = document.createElement('div'); O.mark.id = 'efcRtoMark'; $('hud').appendChild(O.mark);
  }
  O.mark.style.display = 'block'; O.mark.textContent = `Radio operator ${Math.round(b.pos.distanceTo(me.pos))} m`;
  O.mark.style.transform = `translate(calc(${((_rtoP.x + 1) * 50).toFixed(2)}vw - 50%), calc(${((1 - _rtoP.y) * 50).toFixed(2)}vh - 100%))`;
}
efcProvide('radio:operator', () => { if (!EFC_RTO.had) return null; const b = efcRtoMen()[0]; return b ? { alive: true, calling: !!EFC_RTO.job, x: b.pos.x, y: b.pos.y, z: b.pos.z } : { alive: false, calling: false }; });
