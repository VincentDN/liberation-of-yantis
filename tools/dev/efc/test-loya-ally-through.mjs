// An ally you stand in is left out of the picture, and only of the picture (98t): his hat hung in the air as dark panels. One beside you, and an
// enemy, are always drawn. node test-loya-ally-through.mjs [picture.jpg]
import { openGame } from './harness.mjs';
const { browser, page, errors } = await openGame({ noMap: true, w: 640, h: 360 });
let bad = 0; const ok = (c, t, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + t, c ? '' : x); if (!c) bad++; };
await page.evaluate(() => { LOCK.fallback = true; efcBattleStart('marezha', 'heavy'); });
await page.waitForFunction(() => MATCH.state === 'playing', null, { timeout: 300000, polling: 300 });
const r = await page.evaluate(() => {
  window.__raf = 1; EFC_DEV.health = true; for (let i = 0; i < 30; i++) matchTick(1 / 30, false);
  const me = PL.ent, a = EFC_ALLY.on.find((b) => b.alive), out = {}; let who = a, seen = [];
  const draw0 = renderer.render; renderer.render = function (s, c) { if (s === scene && c === camera) seen.push(who.model.root.visible); return draw0.call(this, s, c); };
  const look = (d, e = a) => { who = e; seen = []; camera.position.set(e.pos.x + d, e.pos.y + 1.62, e.pos.z); renderFrame(0); return { drawn: seen.some(Boolean), n: seen.length, after: e.model.root.visible }; };
  out.inside = look(0); out.brim = look(0.35); out.beside = look(0.7);
  EFC_THRU.off = true; out.off = look(0); EFC_THRU.off = false;
  const sq = a.squad; a.squad = 'w'; out.enemy = look(0); a.squad = sq; // the same man on the other side
  a.model.root.visible = false; out.gone = look(0); a.model.root.visible = true;
  const at = me.pos.clone(); a.pos.copy(at); for (let i = 0; i < 20; i++) { a.goal = null; a.path = null; matchTick(1 / 30, false); } // U21: he gives way, you don't
  out.gap = Math.hypot(a.pos.x - me.pos.x, a.pos.z - me.pos.z); out.moved = Math.hypot(me.pos.x - at.x, me.pos.z - at.z);
  renderer.render = draw0; camera.position.set(a.pos.x, a.pos.y + 1.62, a.pos.z); renderFrame(0); return out;
});
if (process.argv[2]) await page.screenshot({ path: process.argv[2], type: 'jpeg', quality: 85, timeout: 300000 });
ok(r.inside.n > 0 && !r.inside.drawn && !r.brim.drawn, 'an ally round your eyes is not drawn', JSON.stringify(r));
ok(r.inside.after && r.brim.after, 'after the picture he is as he was', JSON.stringify(r));
ok(r.beside.drawn && r.off.drawn, 'beside you he is drawn, and with the switch off', JSON.stringify(r));
ok(r.enemy.drawn, 'an enemy is always drawn', JSON.stringify(r));
ok(!r.gone.drawn && !r.gone.after, 'one who was hidden already stays hidden', JSON.stringify(r));
ok(r.gap > 0.55 && r.moved < 0.05, 'an ally put in your place steps out of you', JSON.stringify([r.gap, r.moved]));
ok(!errors.length, 'no errors', errors.slice(0, 3).join('\n')); console.log(bad ? bad + ' FAILED' : 'ally through ok'); await browser.close(); process.exit(bad ? 1 : 0);
