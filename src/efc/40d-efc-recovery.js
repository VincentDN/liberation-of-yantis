/* Body recovery (BD-28, C39; plan docs/plans/2026-12-08-body-recovery-raid.md): after the first death of a solo raid, "Recovery raid" on
   the summary sends the player back into the same raid with the free kit, at the insert farthest from the body, to loot it. The timer keeps
   running with a floor of EFC.cfg.recoverFloor seconds; the Wardens killed before the death stay dead; two extra squads of three regular
   Wardens patrol a ring around the body. One recovery per raid: a second death ends the raid. Services raid:recoverable, raid:recover,
   recovery:state; event raid:recover. The summary button is wired in 91-efc-loya-raid.js (after the summary package). */
EFC.cfg.recoverFloor = 600; // D1: at least 10 minutes left after a recovery
EFC.cfg.recoverSquads = 2; EFC.cfg.recoverSquadN = 3; // D4: 2 squads of 3 regular Wardens
EFC.cfg.recoverRing = [20, 50]; // they patrol 20 to 50 m from the body
EFC.cfg.recoverInsertMin = 150; // the recovery insert is at least this far from the body when the map has one
const EFC_RECOVERY_TIP = 'Recovery raid. Go back in with a free kit and loot your body to get your gear back. The Wardens you killed stay dead, but extra squads now patrol around your body.';
const EFC_RECOVERY = { used: false, body: null, offer: false, squads: [], insert: -1 };

function efcRecoveryReset() { Object.assign(EFC_RECOVERY, { used: false, body: null, offer: false, squads: [], insert: -1 }); }
efcOn('raid:placed', efcRecoveryReset); // a new raid (efcRaidModeStart)

efcOn('died', (v) => {
  if (typeof PL === 'undefined' || v !== PL.ent || !efcRaidMode()) return;
  EFC_RECOVERY.body = { x: v.pos.x, y: v.pos.y, z: v.pos.z };
});
/* True while the summary of a first solo death may offer the recovery */
function efcRecoverable() {
  const R = EFC_RECOVERY;
  return !!(efcRaidMode() && !MATCH.online && !R.used && R.body && EFC_RAID.state === 'dead' && !EFC_RAID.ended && MATCH.state === 'playing');
}
efcOn('raid:over', (S) => { EFC_RECOVERY.offer = !!(S && S.result === 'dead') && efcRecoverable(); });

/* The insert farthest from the body (at least recoverInsertMin when there is one that far) */
function efcRecoveryInsert(body) {
  const md = efcCall('map:data'), L = (md && Array.isArray(md.inserts) && md.inserts) || [];
  let best = -1, bd = -1;
  L.forEach((p, i) => { const d = Math.hypot(p.x - body.x, p.z - body.z); if (d > bd) { bd = d; best = i; } });
  return best;
}
/* Two ring posts across the body, each with recoverSquadN Wardens taken from the bots out of play this raid */
function efcRecoverySquads(body) {
  const W = EFC.wd, C = EFC.cfg, out = [];
  if (!W || !Array.isArray(W.posts)) return out;
  const spare = efcWardenBots().filter((b) => b.efcOff && !b.alive && !b.efcMarksman && !b.efcShield);
  const need = C.recoverSquads * C.recoverSquadN, team = (efcWardenBots().find((b) => b.squad === 'w') || { team: 1 }).team;
  // the engine roster has 11 bots: add the missing ones (they stay in the roster and are the spares of later raids)
  for (let k = 0; spare.length < need && k < need; k++) { const b = makeBot(team, k % 6); b.efcOff = true; spare.push(b); }
  const a0 = Math.random() * TAU, mid = (C.recoverRing[0] + C.recoverRing[1]) / 2, r = (C.recoverRing[1] - C.recoverRing[0]) / 2;
  for (let s = 0; s < C.recoverSquads && spare.length; s++) {
    const a = a0 + (s * TAU) / C.recoverSquads;
    const x = body.x + Math.sin(a) * mid, z = body.z + Math.cos(a) * mid;
    const p = { i: W.posts.length, x, z, r, n: 0, elite: false, y: gy0(x, z), nodes: null, members: [], patrolT: MATCH.time + rand(6, 14), alertT: -99, recovery: true };
    W.posts.push(p);
    if (!efcPostNodes(p).length) { p.x = body.x; p.z = body.z; p.r = C.recoverRing[1]; p.nodes = null; } // ring off the nav mesh: the whole disc
    const squad = [];
    for (let k = 0; k < C.recoverSquadN && spare.length; k++) {
      const b = spare.shift();
      b.efcOff = false; b.off = false; b.efcPost = p.i; b.efcElite = false; b.efcStarted = true; b.efcDeaths = -1; b.efcWaitAt = 0; b.efcPatrol = null;
      b.squad = 'w'; b.efcRecovery = true;
      if (!b.efcName) b.efcName = b.name;
      b.name = 'Warden ' + EFC_WARDEN_NAMES[(W.n + out.length * C.recoverSquadN + k) % EFC_WARDEN_NAMES.length];
      const look = efcWardenOutfitFor(b, k); if (look && b.skin !== look) { b.skin = look; if (b.model) soldierLook(b.model, look, skinRel(b)); }
      p.members.push(b); p.n++;
      b.efcSpot = efcWardenSpot(p, b, 1);
      spawnEntity(b); initTactics(b);
      squad.push(b);
    }
    out.push(squad);
  }
  return out;
}
/* "Recovery raid": back into the same raid. false when it is not offered. */
function efcRecoveryStart() {
  const R = EFC_RECOVERY, RD = EFC_RAID;
  if (!R.offer || !efcRecoverable()) return false;
  R.used = true; R.offer = false;
  if (typeof efcSumHide === 'function') efcSumHide();
  // R2: the Wardens dead now stay dead (efcWardenCanRespawn reads efcStayDead)
  for (const b of efcWardenBots()) if (!b.alive && !b.efcOff) b.efcStayDead = true;
  // D1: the clock keeps running, with a floor; raid time elapsed is unchanged (extracts keep their opening times)
  const add = Math.max(0, EFC.cfg.recoverFloor - Math.max(0, MATCH.timeLeft));
  MATCH.timeLeft += add; RD.len += add;
  Object.assign(RD, { state: 'live', hold: 0, holdId: '', extract: '', overAt: -1, overSent: false, ended: false, summary: null, killer: '' });
  MATCH.over = false;
  // D5: the free kit, at the insert farthest from the body
  EFC.inv = efcCall('raid:freeKit');
  efcRaidKitReset();
  R.insert = efcRecoveryInsert(R.body);
  const sq = efcSquadOf(PL.ent), s = typeof sq === 'number' ? sq : 0;
  if (R.insert >= 0) EFC_INS.by[s] = R.insert;
  PL.ent.efcDowned = null; PL.efcKiller = '';
  if (typeof efcMedCancel === 'function') efcMedCancel();
  if (typeof KC !== 'undefined') KC.pending = null;
  respawnPlayer();
  PL.yaw = PL.ent.yaw = PL.ent.efcYaw || PL.ent.yaw;
  if (typeof EFC_UIR !== 'undefined') { EFC_UIR.on = true; EFC_UIR.hold = null; EFC_UIR.near = null; } // the loot prompts work again (50-efc-ui-raid.js)
  R.squads = efcRecoverySquads(R.body);
  if (!document.pointerLockElement && typeof requestLock === 'function') try { requestLock(); } catch (e) { /* the click prompt asks */ }
  hudMsg('Recovery raid: your body is ' + Math.round(Math.hypot(PL.ent.pos.x - R.body.x, PL.ent.pos.z - R.body.z)) + ' m away', 'ally', 4);
  efcEmit('raid:recover', { body: R.body, insert: R.insert, squads: R.squads.map((q) => q.length) });
  return true;
}
efcProvide('raid:recoverable', () => EFC_RECOVERY.offer && efcRecoverable());
efcProvide('raid:recover', efcRecoveryStart);
efcProvide('recovery:state', () => ({ used: EFC_RECOVERY.used, offer: EFC_RECOVERY.offer, body: EFC_RECOVERY.body, insert: EFC_RECOVERY.insert,
  squads: EFC_RECOVERY.squads.map((q) => q.map((b) => b.name)), tip: EFC_RECOVERY_TIP }));

/* Where the body lies, as long as it holds something: without a mark nobody found it again (playtest of 23 Dec 2026, 9) */
efcOn('tick', () => {
  const R = EFC_RECOVERY; let el = R.mark;
  const at = R.used && R.body && efcRaidLive() && PL.ent.alive ? (efcCall('world:list') || []).find((c) => c.kind === 'body' && c.items.length && hyp(c.x - R.body.x, c.z - R.body.z) < 3) : null;
  const d = at ? hyp(at.x - PL.ent.pos.x, at.z - PL.ent.pos.z) : 0;
  if (!at || d < 2.5) { if (el) el.style.display = 'none'; return; }
  if (!el) {
    const css = document.createElement('style'); css.textContent = `body #hud.efc-raid.efc-hud-bodycam > #efcBodyMark { visibility: visible; }
#efcBodyMark { position: absolute; left: 0; top: 0; font: 600 calc(13 * var(--hu, 1px))/1.2 var(--hud, sans-serif); color: var(--paper, #eee); text-shadow: 0 1px 2px rgba(0,0,0,.85); text-align: center; pointer-events: none; white-space: nowrap; }
#efcBodyMark::before { content: ''; display: block; width: .6em; height: .6em; margin: 0 auto .25em; border-radius: 50%; background: var(--ally, #8fd06b); }`; document.head.appendChild(css);
    el = R.mark = document.createElement('div'); el.id = 'efcBodyMark'; $('hud').appendChild(el);
  }
  efcEdgeMark(el, { x: at.x, y: at.y + 1, z: at.z }, `Your body ${Math.round(d)} m`);
});
