// W23: what five volunteers add to the biggest raid on Yantov, per district: where they start, how many bots are on the map, our own time
// per logic step (30 Hz) in a quiet half minute and in a full fight, and triangles and draw calls with everybody in view.
// Numbers from here compare with each other, not with a player's PC. Usage: python3 build.py; node tools/dev/efc/volunteer-load.mjs [map...]
import { openGame, launchEfcBrowser } from './harness.mjs';
const maps = process.argv.slice(2).length ? process.argv.slice(2) : ['embruns', 'meltem', 'floreal', 'givre', 'lotissement', 'tephra', 'sable'];
for (const map of maps) {
  const browser = await launchEfcBrowser(['--mute-audio']);
  try {
    const { page, errors } = await openGame({ browser, w: 320, h: 180, settings: { map } });
    for (const extra of [0, 5]) {
      const r = await page.evaluate(([map, extra]) => {
        EFC.loya.test = true; EFC_LOYA_RAID.test = true; efcSumHide(); EFC_LOYA_RAID.result = null;
        if (!window.SAFE) { window.SAFE = true; efcOn('damage', () => 0); }
        const allies = [['mila', 'Mila', 'marksman'], ['dragan', 'Dragan', 'machinegunner'], ['ivana', 'Ivana', 'insurgent'], ['petar', 'Petar', 'insurgent']].map(([id, name, c]) => ({ id, name, class: c, level: 3 }));
        const volunteers = ['Khorava', 'Velekha', 'Marezha', 'Myrtia', 'Ghoravi'].slice(0, extra).map((from, i) => ({ id: 'from-' + i, name: 'V' + i, from, class: 'volunteer', level: 1 }));
        const op = { id: 'l' + Math.random(), region: 'kastro', op: 'depot', map, force: 2.4, men: 260, intent: 'capture', target: 'Yantov', night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies, volunteers };
        efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({});
        const run = (s) => { const T = []; for (let i = 0; i < s * 30 && MATCH.state === 'playing'; i++) { const t = performance.now(); matchTick(1 / 30, false); T.push(performance.now() - t); } T.sort((a, b) => a - b); return { mean: +(T.reduce((a, b) => a + b, 0) / T.length).toFixed(2), p95: +T[Math.floor(T.length * 0.95)].toFixed(2), p99: +T[Math.floor(T.length * 0.99)].toFixed(2) }; };
        matchTick(1 / 30, false);
        const me = PL.ent, A = EFC_ALLY.on, foes = () => entities.filter((e) => !e.off && e.alive && !allied(e, me)), D = A.map((b) => b.pos.distanceTo(me.pos)); let gap = 99;
        for (const a of [me, ...A]) for (const b of A) if (a !== b) gap = Math.min(gap, a.pos.distanceTo(b.pos));
        const out = { map, extra, allies: A.filter((b) => b.alive).length, farthest: +Math.max(...D).toFixed(1), closest: +gap.toFixed(1), hostiles: foes().length, bots: efcWardenBots().length };
        run(3); out.quiet = run(30);
        // everybody at it, their reinforcements called in too: the hostiles know where you are and walk in, nobody dies
        const stir = () => { for (const e of foes()) { e.chaseE = me; e.lastKnown.copy(me.pos); e.lastSeenT = MATCH.time; e.aw.set(me, 1); } me.lastShotT = MATCH.time; efcAllyHeat('test'); };
        for (const b of entities) if (b.efcOff && !b.efcAlly && b.team === 1) { // as efcEscSquadArrive (96) sends them
          const P = EFC.wd.posts[entities.indexOf(b) % EFC.wd.posts.length], q = efcWardenSpot(P, b, 1); if (!q) continue;
          b.efcOff = false; b.off = false; b.efcStarted = true; b.efcPost = P.i; P.members.push(b); b.efcSpot = q; spawnEntity(b); initTactics(b);
        }
        stir(); run(10); stir(); out.most = foes().length; out.fight = run(30); out.shooting = A.filter((b) => b.visible).length;
        // the nine of them in front of you, against the same picture without them
        const draw = () => { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; renderer.info.autoReset = false; renderer.info.reset(); renderFrame(0); return [renderer.info.render.calls, Math.round(renderer.info.render.triangles / 1000)]; };
        A.forEach((b, i) => { const d = 5 + (i % 3) * 1.5, k = (i - (A.length - 1) / 2) * 0.7; b.pos.set(me.pos.x - Math.sin(PL.yaw) * d + Math.cos(PL.yaw) * k, me.pos.y, me.pos.z - Math.cos(PL.yaw) * d - Math.sin(PL.yaw) * k); });
        matchTick(1 / 30, true); draw(); const all = draw(); A.forEach((b) => { b.model.root.visible = false; }); const none = draw();
        out.allyCalls = all[0] - none[0]; out.allyKTris = all[1] - none[1]; out.sceneCalls = none[0]; out.sceneKTris = none[1]; out.textures = renderer.info.memory.textures;
        return out;
      }, [map, extra]);
      console.log(JSON.stringify(r));
    }
    if (errors.length) { console.log(errors.slice(0, 3).join('\n')); process.exitCode = 1; }
  } finally { await browser.close(); }
}
