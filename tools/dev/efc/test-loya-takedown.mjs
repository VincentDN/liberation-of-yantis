// LoYa raid: silent melee takedown (F from behind on an unaware hostile, 10-efc-raid-takedown.js). Checks: kill from behind, silent (no post
// alert, mates keep calm), a witness makes it loud, from the front F stays the engine's knife (no takedown), armour and elite cut do not save it.
import { openGame } from './harness.mjs';

const fails = [], ok = (c, m, i) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (i !== undefined ? ' ' + JSON.stringify(i) : '')); if (!c) fails.push(m); };
const { browser, page, errors } = await openGame({ settings: { map: 'claudov' } });
const r = await page.evaluate(() => {
  EFC.loya.test = true; EFC_LOYA_RAID.test = true;
  if (MATCH.state !== 'menu') toMenu('main');
  efcCall('loya:start', { op: { id: 'td', map: 'claudov', op: 'depot', seed: 7, rebel: { name: 'Teo' } } });
  LOCK.fallback = true; startMatch({});
  const tick = (s) => { for (let i = 0; i < Math.round(s * 30); i++) matchTick(1 / 30, false); };
  tick(1);
  EFC_TAKEDOWN.log = [];
  const me = PL.ent, ws = () => entities.filter((e) => e.squad === 'w' && e.alive && !e.off);
  const key = (type) => document.body.dispatchEvent(new KeyboardEvent(type, { code: 'KeyF', bubbles: true })) // from the page, like a real key (window capture runs first);
  // park every Warden far away and still, then stage one (or two) next to the player on open ground
  const park = () => ws().forEach((w, i) => { w.pos.set(500 + i * 40, me.pos.y, 500); w.vel.set(0, 0, 0); w.aw.clear(); w.visible = false; w.target = null; });
  const calm = (t) => { t.yaw = t.lookYaw = 0; t.vel.set(0, 0, 0); t.aw.clear(); t.visible = false; t.target = null; t.warnT = 0; t.decideT = 5; t.lookAtT = 0; };
  const stage = (t, behind, dist = 1.4) => {
    // t faces -z (yaw 0); the player stands behind (+z) or in front (-z) and looks at its chest (one frame to pose the body and the camera)
    t.pos.set(me.pos.x, me.pos.y, me.pos.z - (behind ? dist : -dist)); calm(t);
    const aim = () => {
      const c = entChest(t, new V3()), dx = c.x - camera.position.x, dz = c.z - camera.position.z, dy = c.y - camera.position.y;
      me.yaw = PL.yaw = Math.atan2(-dx, -dz); me.pitch = PL.pitch = Math.atan2(dy, Math.hypot(dx, dz));
    };
    me.yaw = PL.yaw = behind ? 0 : Math.PI; me.pitch = PL.pitch = -0.3;
    tick(2 / 30); t.pos.set(me.pos.x, me.pos.y, me.pos.z - (behind ? dist : -dist)); calm(t); aim(); tick(1 / 30); calm(t); aim();
  };
  const out = {};
  // (1) from behind, a mate 20 m away facing the other way: silent kill
  park();
  let [a, b] = ws(); a.efcElite = true; // elite cut must not save it
  stage(a, true); b.pos.set(me.pos.x + 20, me.pos.y, me.pos.z); b.yaw = b.lookYaw = -Math.PI / 2; // faces +x, away
  const post = efcWardenPost(a); if (post) post.alertT = -99; b.efcPost = a.efcPost;
  out.pick = !!efcTakedownPick();
  key('keydown'); tick(0.6); key('keyup');
  out.silentDead = !a.alive; out.bWarn = b.warnT > MATCH.time; out.bChase = b.chaseE === me; out.log1 = EFC_TAKEDOWN.log.slice();
  tick(3); out.bChaseLater = b.chaseE === me; out.bWarnLater = b.warnT > MATCH.time;
  // (2) from behind, a mate 8 m away looking at the victim: loud
  park(); EFC_TAKEDOWN.log = [];
  const [c, d] = ws();
  stage(c, true); d.pos.set(c.pos.x, me.pos.y, c.pos.z - 8); d.yaw = d.lookYaw = Math.PI; // faces +z, towards c
  if (efcWardenPost(c)) efcWardenPost(c).alertT = -99; d.efcPost = c.efcPost;
  key('keydown'); tick(0.6); key('keyup'); tick(3);
  out.loudDead = !c.alive; out.loudLog = EFC_TAKEDOWN.log.slice(); out.dAlerted = d.warnT > MATCH.time || d.chaseE === me;
  // (3) from the front: no takedown target
  park(); EFC_TAKEDOWN.log = [];
  const [f] = ws(); stage(f, false);
  out.frontPick = !!efcTakedownPick();
  // (4) behind but the hostile already knows him: no takedown
  stage(f, true); f.aw.set(me, 0.9);
  out.awarePick = !!efcTakedownPick();
  // (5) behind, out of reach
  stage(f, true, 3); out.farPick = !!efcTakedownPick();
  return out;
});
console.log(JSON.stringify(r));
ok(r.pick, '(1) a hostile in reach, from behind, unaware is a takedown target');
ok(r.silentDead, '(1) F kills it in one stab (elite cut included)');
ok(r.log1.some((x) => x.k === 'silent'), '(1) the kill is silent', r.log1);
ok(!r.bWarn && !r.bChase && !r.bChaseLater && !r.bWarnLater, '(1) the mate of its post stays calm', r);
ok(r.loudDead && r.loudLog.some((x) => x.k === 'hit' && !x.silent), '(2) with a witness the kill is loud', r.loudLog);
ok(r.dAlerted, '(2) the witness reacts');
ok(!r.frontPick, '(3) from the front: no takedown (F stays the engine knife)');
ok(!r.awarePick, '(4) an aware hostile: no takedown');
ok(!r.farPick, '(5) out of reach: no takedown');
await browser.close();
if (errors.length) fails.push(...errors.slice(0, 5));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-takedown ok');
