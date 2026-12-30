// U04: a Warden in a fight does not stand about. Two causes, both found by logging hunters who stood still for more than 5 s:
// 1. he calls out before he moves, the calls are shared by the whole garrison, and he waited for a free one without limit (45b);
// 2. the way to his cover can end a step short of it with something in between, and he walked to and fro there without ever looking out (07b).
// Headless, muted. node tools/dev/efc/test-loya-standing.mjs
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ noMap: true, w: 320, h: 180, settings: { map: 'givre' } });
try {
  const r = await page.evaluate(async () => {
    window.requestAnimationFrame = () => 0; GPUX.halt = true; LOCK.fallback = true; EFC.loya.test = true; await mapEnsure('givre'); startMatch({});
    const me = PL.ent, out = {}, run = (s, f) => { let i = 0; for (; i < s * 30; i++) { me.health = 100; EFC_RAID.hold = 0; if (f && f()) break; matchTick(1 / 30, false); } return +(i / 30).toFixed(2); };
    run(1); const b = entities.find((e) => e.squad === 'w' && !e.efcMarksman && e.alive && !e.weapon.ai.sniper); for (const e of entities) if (e !== b && e !== me && !e.off) { e.off = e.efcOff = true; e.alive = false; e.respawnT = Infinity; }
    // 1. every call is taken, over and over: he still goes within 1.5 s
    me.pos.copy(b.pos); me.pos.x += 6; out.waits = [];
    for (const kind of ['fall_back', 'move_up', 'flank_left', 'search', 'all_clear']) {
      efcBarkActions.clear(); let went = false; const busy = () => { efcBarkKinds.set(kind, MATCH.time); b.pos.distanceTo(me.pos) > 30 && b.pos.copy(me.pos); return went; };
      busy(); efcBarkAction(b, kind, () => { went = true; }, () => true, 'tactic'); out.waits.push([kind, run(6, busy)]);
    }
    // 2. a cover 1.2 m beyond the end of his way: he is there, and looks out. (his thinking is his own, so the cover is kept on him)
    let id = -1; for (let i = 0; i < NAV.count && id < 0; i++) if (NAV.comp[i] === NAV.mainComp && botSpotFree(NAV.nx[i], NAV.nz[i], NAV.ny[i], false) && hyp(NAV.nx[i] - me.pos.x, NAV.nz[i] - me.pos.z) > 12) id = i;
    const x = NAV.nx[id], y = NAV.ny[id], z = NAV.nz[id], C = { x: x + 1.2, y, z, nx: 1, nz: 0, low: true, owner: b, badT: -99 }; let at = false, peek = false; const decide0 = decideTactic; decideTactic = (o, n) => { if (o !== b) decide0(o, n); };
    b.pos.set(x, y, z); b.vel.set(0, 0, 0); b.health = 100; Object.assign(b, { tactic: 'cover', cover: C, coverGoal: new V3(x, y, z), atCover: false, inCoverT: 0, peeking: false, peekT: 0.5 });
    out.cover = run(5, () => { b.tactic = 'cover'; b.cover = C; b.suppr = 0; if (!b.atCover) { b.pos.set(x, y, z); b.vel.set(0, 0, 0); } at ||= b.atCover; peek ||= b.peeking; return at && peek; }); out.at = at; out.peek = peek;
    return out;
  });
  console.log(JSON.stringify(r));
  for (const [kind, s] of r.waits) assert.ok(s >= 1.4 && s < 1.7, `${kind}: he goes after 1.5 s, not ${s}`);
  assert.ok(r.at && r.peek && r.cover < 4, 'the end of the way is the cover, and he looks out');
  assert.deepEqual(errors, []); console.log('ok');
} finally { await browser.close(); }
