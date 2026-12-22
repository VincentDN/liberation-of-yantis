// LoYa W102 (97n-efc-loya-post-music.js): one post plays the Occupier's own music from a small speaker. Every raid map has a place for it, it
// stops when a soldier notices something and comes back after the calm, ends for good when the post's men are dead, a bullet breaks it, the
// switch in Settings silences it, and no soldier hears it. Headless and muted:
//   node tools/dev/efc/test-loya-post-music.mjs [map ...]     SHOTS=<dir> also takes a picture of the speaker on each map
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { openGame, launchEfcBrowser } from './harness.mjs';

const only = process.argv.slice(2), shots = process.env.SHOTS; if (shots) mkdirSync(shots, { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: shots ? 960 : 320, h: shots ? 540 : 180, settings: { map: 'claudov', quality: shots ? 'medium' : 'low' } });
const ev = (f, a) => page.evaluate(f, a);
try {
  await ev(() => {
    window.requestAnimationFrame = () => 0; EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; initAudio(); sfxLoad('handling');
    window.TS = {
      calm() { for (const e of entities) if (!e.isPlayer) { e.visible = false; e.target = null; e.tactic = 'roam'; e.warnT = 0; e.lastSeenT = -99; e.senseT = 9; } },
      run(s, f) { for (let i = 0; i < s * 30 && MATCH.state === 'playing'; i++) { if (TS.quiet) TS.calm(); PL.ent.health = 100; matchTick(1 / 30, false); if (f && f()) return true; } return false; },
      async start(map, op) {
        if (MATCH.state !== 'menu') toMenu(); Settings.map = map; await mapEnsure(map); efcSumHide(); EFC_LOYA_RAID.result = null; TS.quiet = true;
        const o = Object.assign({ id: 's-' + map, region: 'oros', op: 'checkpoint', map, night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies: [] }, op);
        efcCall('loya:start', { op: o, rebel: o.rebel }); startMatch({}); TS.run(0.5);
      },
      took() { return EFC_PMU.log.splice(0).map((e) => e.k + (e.why ? ' ' + e.why : '')); },
    };
  });
  const maps = await ev(() => Object.keys(EFC_CUT_AT));
  for (const map of only.length ? only : maps) {
    const r = await ev(async (map) => {
      await TS.start(map); const S = EFC_PMU.set, P = efcCall('warden:posts') || []; if (!S) return null;
      const posts = P.filter((p) => p.members.length), spots = posts.map((p) => efcPmuSpot(p)).filter(Boolean).length;
      return { posts: posts.length, spots, post: S.p.i, off: +hyp(S.x - S.p.x, S.z - S.p.z).toFixed(1), r: S.p.r, roof: ceilingAbove(S.x, S.z, S.y + 1, 0.1) < 98, away: Math.round(Math.min(...EFC.wd.used.map((u) => hyp(u.x - S.p.x, u.z - S.p.z)))), log: TS.took() };
    }, map);
    console.log(map, JSON.stringify(r));
    assert.ok(r, map + ': no place for the speaker'); assert.deepEqual(r.log, ['on'], map); assert.ok(r.off <= r.r + 1.5, map + ': inside the post');
    if (shots) {
      await ev(() => {
        const S = EFC_PMU.set, me = PL.ent, f = [Math.sin(S.yaw), Math.cos(S.yaw)]; let d = 2.3; while (d > 1.2 && !lineClear(S.at, new V3(S.x + f[0] * d, S.y + 1.2, S.z + f[1] * d))) d -= 0.1;
        me.pos.set(S.x + f[0] * d + f[1] * 0.5, S.y, S.z + f[1] * d - f[0] * 0.5); PL.yaw = me.yaw = Math.atan2(me.pos.x - S.x, me.pos.z - S.z); PL.pitch = -0.38; for (const e of entities) if (!e.isPlayer && e.model) { e.off = true; e.alive = false; e.model.root.visible = false; }
        for (let i = 0; i < 8; i++) { me.vel.set(0, 0, 0); matchTick(1 / 30, true); } for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); renderFrame(1 / 30); }
      });
      await page.screenshot({ path: `${shots}/${map}.png`, timeout: 90000 });
    }
  }
  if (!shots) {
    const a = await ev(async () => {
      await TS.start('claudov'); const S = EFC_PMU.set, out = {}, men = S.p.members, b = entities.find((e) => e.squad === 'w' && e.alive && !e.off); out.start = TS.took(); out.events = soundEvents.length;
      camera.position.set(S.x + Math.sin(S.yaw) * 2, S.at.y, S.z + Math.cos(S.yaw) * 2); efcPmuSound(); await new Promise((r) => setTimeout(r, 1500)); out.sounds = !S.el.paused && S.el.currentTime > 0.3;
      MATCH.state = 'paused'; efcPmuPause(); out.paused = S.el.paused; MATCH.state = 'playing'; efcPmuPause(); efcPmuSound(); out.resumed = !S.el.paused;
      efcPmuEnded(); TS.run(EFC_PMU.gap[1] + 1); out.next = TS.took();
      TS.quiet = false; TS.calm(); b.warnT = MATCH.time + 3; TS.run(0.3); out.alert = TS.took(); out.silent = S.el.paused; TS.quiet = true; TS.run(EFC_PMU.calm - 5); out.wait = TS.took(); TS.run(8); out.back = TS.took();
      Settings.efcPostMusic = false; TS.run(0.5); out.off = TS.took(); Settings.efcPostMusic = true; TS.run(0.5); out.again = TS.took();
      for (const m of men) { m.off = true; m.alive = false; m.respawnT = Infinity; } TS.run(3); out.dead = TS.took(); out.playsOn = S.on; efcPmuEnded(); TS.run(12); out.nobody = TS.took(); return out;
    });
    console.log(JSON.stringify(a));
    assert.deepEqual(a, { start: ['on'], events: a.events, sounds: true, paused: true, resumed: true, next: ['ended', 'on'], alert: ['off alert'], silent: true, wait: [], back: ['on'], off: ['off settings'], again: ['on'], dead: [], playsOn: true, nobody: ['ended', 'nobody'] });
    const b = await ev(async () => {
      const out = {}, W = WEAPONS.ak47, shoot = (h) => { const S = EFC_PMU.set, f = new V3(Math.sin(S.yaw), 0, Math.cos(S.yaw)), o = new V3(S.x, S.y + h, S.z).addScaledVector(f, 1); fireRay(PL.ent, o, f.clone().negate(), W, o, false); };
      await TS.start('claudov'); TS.took(); shoot(0.2); out.crate = TS.took(); shoot(0.55); out.shot = TS.took(); TS.run(5); out.after = TS.took(); out.dark = !EFC_PMU.set.lit.visible;
      await TS.start('claudov'); TS.took(); const S = EFC_PMU.set; explode(new V3(S.x + Math.sin(S.yaw), S.y + 0.1, S.z + Math.cos(S.yaw)), PL.ent, 'Grenade', 6, 100); out.blast = TS.took();
      await TS.start('claudov', { seed: 7 }); const p = EFC_PMU.set.p.i; await TS.start('claudov', { seed: 7 }); out.same = EFC_PMU.set.p.i === p;
      const el = EFC_PMU.set.el; toMenu(); out.left = !EFC_PMU.set && !EFC_RUNTIME_BOXES.has('post-music') && (!el || el.paused); return out;
    });
    console.log(JSON.stringify(b));
    assert.deepEqual(b, { crate: [], shot: ['off broken', 'broken'], after: [], dark: true, blast: ['off broken', 'broken'], same: true, left: true });
  }
  assert.deepEqual(errors, []); console.log('PASS post music');
} catch (e) { console.error('FAIL post music', e.message, errors.slice(0, 4).join('\n')); process.exitCode = 1; } finally { await browser.close(); }
