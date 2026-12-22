// W44 Every town that can be scouted unarmed (99d, 99e): you come in on safe ground, looking into the town; the buildings they took are shut and
// the streets are not; each post and the radio set can be seen from somewhere you may stand; the townspeople stand on open ground,
// can walk their rounds and are not all alike; one set of recognition numbers for all of them. The Suburbs late in the war: a full garrison and
// an armoured vehicle that does not fire on you.
// Usage: python3 build.py; node tools/dev/efc/test-loya-scout-towns.mjs [town ...]     (SHOTS=<prefix> for a picture of each)
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
const MAP = { 'agia-marina': 'claudov', 'fort-orion': 'outpost', myrtia: 'simoun', harbour: 'embruns', oldtown: 'meltem', centre: 'floreal', station: 'givre', suburbs: 'lotissement', quarry: 'tephra', outskirts: 'sable' };
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(MAP), shots = process.env.SHOTS, browser = await launchEfcBrowser(['--mute-audio']); let bad = 0;
const { page, errors } = await openGame({ browser, ...(shots ? { w: 1280, h: 720 } : {}), settings: { map: MAP[names[0]], quality: shots ? 'medium' : 'low', mode: 'raid' } });
await page.waitForFunction(() => EFC_LOYA_PART.ready && EFC_LOYA_WARD.ready, null, { timeout: 60000 });
async function town(name) {
  const t0 = Date.now(); errors.length = 0;
  try {
    await page.evaluate((m) => { if (MATCH.state === 'playing') efcCall('raid:leave'); efcSumHide(); Settings.map = m; return mapEnsure(m); }, MAP[name]);
    const r = await page.evaluate(([name, map, shoot]) => {
      window.requestAnimationFrame = () => 0; EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true;
      const op = { id: 's', region: ['agia-marina', 'fort-orion', 'myrtia'].includes(name) ? name : 'kastro', place: name, op: 'ambush', map, seed: 5, rebel: { id: 'player', name: 'Ana', level: 1, perks: {} }, allies: [], scout: true, free: true, cover: 1, known: 0, ...(name === 'suburbs' ? { men: 32, force: 2.4, response: 3 } : {}) };
      EFC.loya.op = op; efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); startMatch({}); const run = (s) => { for (let i = 0; i < s * 30; i++) matchTick(1 / 30, false); };
      const o = { map: MAPL.id, on: EFC_SCT.on }, T = efcSctTown(), me = PL.ent, L = T.start.towards, d = hyp(L[0] - me.pos.x, L[1] - me.pos.z); o.off = hyp(me.pos.x - T.start.x, me.pos.z - T.start.z);
      o.faces = (-Math.sin(PL.yaw) * (L[0] - me.pos.x) - Math.cos(PL.yaw) * (L[1] - me.pos.z)) / d; o.shutStart = efcSctShut(me.pos); o.out = +Math.min(...efcCall('map:data').extracts.map((x) => hyp(x.x - T.start.x, x.z - T.start.z) - x.r)).toFixed(1);
      const ground = []; for (let i = 0; i < NAV.nx.length; i++) if (NAV.comp[i] === NAV.mainComp) ground.push(new V3(NAV.nx[i], NAV.ny[i], NAV.nz[i]));
      const free = ground.filter((p) => !efcSctShut(p)); o.open = free.length / ground.length; o.halls = T.shut.map(([a, b, c, e]) => ground.filter((p) => p.x > a && p.x < b && p.z > c && p.z < e).length);
      const some = free.filter((p, i) => i % Math.ceil(free.length / 900) === 0), eye = new V3(), sees = (q, far) => (far > 30 ? some : free).filter((p) => hyp(p.x - q.x, p.z - q.z) < far).filter((p) => { eye.copy(p); eye.y += 1.65; const k = eye.distanceTo(q); return k < far && lineClear(eye, q); }).length, S = EFC_SCT;
      o.posts = efcCall('warden:posts').map((p) => Math.max(...[[p.x, p.y + 1.3, p.z], ...p.members.filter((b) => b.alive && !b.off).map((b) => [b.pos.x, b.pos.y + 1.4, b.pos.z])].map((q) => sees(new V3(...q), S.spyD))));
      const R = EFC_CUT.set; o.radio = R ? sees(new V3(R.x + Math.sin(R.yaw) * 0.4, R.y + 1.1, R.z + Math.cos(R.yaw) * 0.4), S.radioD) : 'none'; o.ways = efcSctWays().map((x) => free.filter((p) => hyp(p.x - x.x, p.z - x.z) < S.wayD).length);
      o.men = efcWardenBots().filter((b) => b.alive && !b.off).length; o.armour = EFC_ARM.V && [EFC_ARM.V.alive, efcVehFoe(me), !!EFC_ARM.crate]; const P = efcTownPlan(), spot = ([x, z]) => { const p = efcDefFloor(x, z), i = navNode(p.x, p.y, p.z); return hyp(p.x - x, p.z - z) < 1.6 && NAV.comp[i] === NAV.mainComp && !efcSctShut(p) ? null : [x, z, +p.x.toFixed(1), +p.z.toFixed(1), efcSctShut(p) ? 'shut' : '']; };
      o.badSpots = [...P.stand.map((q) => spot(q)), ...P.walk.flat().map((q) => spot(q))].filter(Boolean); o.badWalks = P.walk.filter((w) => w.some((q, i) => !findPath(efcDefFloor(...q), efcDefFloor(...w[(i + 1) % w.length])))).length;
      o.kinds = new Set(EFC_TOWN.on.map((F) => F.size + '/' + F.stoop + '/' + (F.M.lod && F.M.lod.skin))).size; o.sizes = new Set(EFC_TOWN.on.map((F) => F.size)).size; o.folk = EFC_TOWN.on.length;
      const at = EFC_TOWN.on.map((F) => [F.x, F.z]); run(12); o.moved = EFC_TOWN.on.filter((F, i) => F.round && hyp(F.x - at[i][0], F.z - at[i][1]) > 1).length; o.burnt = S.burnt; o.playing = MATCH.state === 'playing' && document.querySelector('#efcSum, .efcSum')?.offsetParent == null; o.top = +(S.top || 0).toFixed(2);
      if (shoot) { me.vel.set(0, 0, 0); const F = EFC_TOWN.on[0], c = [2.6, -2.6].map((a) => efcDefFloor(F.x + a * 0.8, F.z + a)).find((p) => lineClear(new V3(p.x, p.y + 1.6, p.z), new V3(F.x, F.y + 1.3, F.z))) || efcDefFloor(F.x + 2, F.z + 2.6);
        for (const [i, p, q] of [[0, efcDefFloor(T.start.x, T.start.z), new V3(L[0], me.pos.y + 1.2, L[1])], [1, c, new V3(F.x, F.y + 1.2, F.z)]]) window['view' + i] = () => { const aim = () => { me.pos.copy(p); me.vel.set(0, 0, 0); PL.yaw = me.yaw = Math.atan2(-(q.x - p.x), -(q.z - p.z)); PL.pitch = Math.atan2(q.y - p.y - 1.6, hyp(q.x - p.x, q.z - p.z)); };
          for (let k = 0; k < 6; k++) { aim(); matchTick(1 / 30, true); } aim(); for (let k = 0; k < 2; k++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); renderFrame(1 / 60); } }; }
      return o;
    }, [name, MAP[name], !!shots]);
    if (shots) for (const i of [0, 1]) { await page.evaluate((k) => window['view' + k](), i); await page.screenshot({ path: `${shots}_${name}_${i}.png`, timeout: 120000 }); }
    console.log(name, Math.round((Date.now() - t0) / 1000) + ' s', JSON.stringify(r));
    assert.ok(r.on && r.map === MAP[name] && r.off < 1.6 && !r.shutStart, 'comes in at its own place, on ground where nobody minds'); assert.ok(r.out > 1.5 && r.playing, 'standing still at the start walks nobody out again'); assert.ok(r.faces > 0.98, 'looks into the town'); assert.ok(r.open > 0.6 && r.halls.every((n) => n > 4), 'shut buildings, open streets');
    assert.ok(r.posts.every((n) => n >= 4), 'every post can be seen from the street'); assert.ok(r.radio === 'none' || r.radio >= 3, 'so can the radio set'); assert.ok(r.ways.length === 1 && r.ways[0] > 0, 'one shut way out to find');
    if (name === 'suburbs') { assert.ok(r.men >= 8, 'as many men as a raid would meet'); assert.deepEqual(r.armour, [true, false, false], 'an armoured vehicle leaves you alone, and there is no launcher to fetch'); } assert.deepEqual(r.badSpots, []); assert.equal(r.badWalks, 0); assert.equal(r.folk, 10); assert.ok(r.sizes >= 6 && r.kinds === 10, 'they are not all alike'); assert.ok(r.moved >= 3); assert.equal(r.burnt, false); assert.deepEqual(errors, []);
  } catch (e) { bad++; console.log('FAIL', name, String(e.message).slice(0, 400)); }
}
for (const n of names) await town(n);
await browser.close(); console.log(bad ? `${bad} of ${names.length} towns failed` : `test-loya-scout-towns ok (${names.length})`); process.exitCode = bad ? 1 : 0;
