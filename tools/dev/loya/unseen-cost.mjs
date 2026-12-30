// LoYa: what the men the player cannot see still cost, headless (nothing is drawn, the graphics calls are empty; ms are this machine's: compare shares, not frame rates).
// node unseen-cost.mjs [battle|raid] [place] [size]   raid = the heaviest ordinary raid (map id: lotissement, elatos, ...), battle = a large test battle (99z)   env: SECS=20 FROM=20 QUALITY=high SEED=777 FPS=60 (the game's own step)
// Every living man is one of: seen (in the picture, some part of him in a clear line), hidden (in the picture, all of him behind something), near (outside it, under 12 m), away (outside it, further). calm = those of the unseen who are over 25 m away and have not seen or heard an enemy or been hit for 4 s.
// Prints per kind: how many, ms a picture for thinking and for posing. Then whole pictures with kinds taken away in turns, 20 pictures each: the most that leaving them out could ever save, and what 89y does save.
import { openGame } from '../efc/harness.mjs';
const [kind = 'battle', id = 'suburbs', size = 'huge'] = process.argv.slice(2), E = process.env;
const { browser, page, errors } = await openGame({ noMap: true, w: 1920, h: 1080, settings: { quality: E.QUALITY || 'high', dynres: false, fpsMax: '0' } });
await page.evaluate(async ([kind, id, size, seed]) => {
  window.NOW = performance.now.bind(performance); let s = seed | 0;
  Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  LOCK.fallback = true; EFC_CORE2.on = false;
  if (kind === 'battle') { EFC_BATTLE_FIGHT.wait = 5; efcBattleStart(id, size); return; }
  const ally = (n, c) => ({ id: n, name: n, class: c, level: 5 });
  const op = { id: 'op-worst', region: 'kastro', seed: 11, night: true, weather: 'rain', allies: [ally('mila', 'marksman'), ally('dragan', 'machinegunner'), ally('ivana', 'medic'), ally('petar', 'grenadier')], rebel: { id: 'player', name: 'Lead', level: 5, perks: { slowmo: 1 } }, news: [], response: 3, op: 'depot', level: 'compound', map: id,
    volunteers: ['Khorava', 'Velekha', 'Marezha', 'Myrtia', 'Ghoravi'].map((from, i) => ({ id: 'from-' + i, name: from, from, class: 'volunteer', level: 1 })), strength: 260, men: 260, force: 2.29 };
  EFC.loya.test = true; EFC_LOYA_RAID.test = true; efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = id; await mapEnsure(id); startMatch({});
}, [kind, id, size, +(E.SEED || 777)]);
await page.waitForFunction(() => MATCH.state === 'playing', null, { timeout: 300000, polling: 300 });
const r = await page.evaluate(([secs, from, STEP]) => {
  window.requestAnimationFrame = () => 1; const gl = renderer.getContext(); for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'blitFramebuffer', 'generateMipmap']) gl[n] = () => {};
  EFC_DEV.health = true; if (efcConvoyMap()) EFC_AMB.goAt = 0; const me = PL.ent, men = () => entities.filter((e) => !e.isPlayer && e.alive && !e.off && e.model);
  // stand by the friend nearest to the enemy, and look at that enemy
  const look = () => { const l = men(), foes = l.filter((e) => !allied(e, me)), R = l.filter((e) => allied(e, me)); if (!foes.length) return; const near = (b) => Math.min(...foes.map((f) => f.pos.distanceTo(b.pos))), b = R.length ? R.reduce((a, c) => (near(c) < near(a) ? c : a)) : me; me.pos.copy(b.pos); me.vel.set(0, 0, 0); const f = foes.reduce((a, c) => (c.pos.distanceTo(me.pos) < a.pos.distanceTo(me.pos) ? c : a)); PL.yaw = me.yaw = Math.atan2(-(f.pos.x - me.pos.x), -(f.pos.z - me.pos.z)); PL.pitch = me.pitch = 0; };
  while (MATCH.time < from && MATCH.state === 'playing') matchTick(1 / 30, false);
  let T = performance.now(); look(); for (let i = 0; i < 20; i++) frame(T += 25);
  const F = new THREE.Frustum(), m4 = new THREE.Matrix4(), ball = new THREE.Sphere(new V3(), 1.2), p = new V3(), of = new Map(), KINDS = ['seen', 'hidden', 'near', 'away'], st = {}; for (const k of [...KINDS, 'calm']) st[k] = { men: 0, think: 0, pose: 0 };
  const sort = () => { F.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); of.clear();
    for (const e of men()) { ball.center.copy(e.pos); ball.center.y += 1; if (!F.intersectsSphere(ball)) { of.set(e, ball.center.distanceTo(camera.position) < 12 ? 'near' : 'away'); continue; }
      const dx = e.pos.x - camera.position.x, dz = e.pos.z - camera.position.z, d = Math.hypot(dx, dz) || 1; let c = false;
      for (const [y, w] of [[1.65, 0], [1.2, 0], [1.2, 0.3], [1.2, -0.3], [0.3, 0], [0.8, 0.25], [0.8, -0.25]]) { p.set(e.pos.x - dz / d * w, e.pos.y + y, e.pos.z + dx / d * w); if (lineClear(camera.position, p)) { c = true; break; } } of.set(e, c ? 'seen' : 'hidden'); } };
  let deep = 0, posed = 0, mode = 0, count = false; const drop = [null, ['hidden'], ['hidden', 'near', 'away'], KINDS, 'still', 'both', null, null, null, null], away = (e) => { const k = of.get(e); return k && k !== 'seen'; };
  const calm = (e) => away(e) && e.pos.distanceTo(camera.position) > 25 && MATCH.time - Math.max(e.lastSeenT || -99, e.lastHitT || -99) > 4 && !e.visible && !(e.suppr > 0.05) && !e.input.fire;
  const anim = animSoldier, bot = updateBot, draw = renderFrame;
  animSoldier = function (e, dt) { const t = NOW(); try { return anim(e, dt); } finally { const d = NOW() - t, k = of.get(e); if (count && k) { st[k].pose += d; if (calm(e)) st.calm.pose += d; } if (deep) posed += d; } };
  updateBot = function (b, dt, now) { if (((mode === 4 || mode === 5) && away(b)) || (mode === 8 && calm(b))) return undefined; const t = NOW(); deep++; posed = 0; try { return bot(b, dt, now); } finally { deep--; const k = of.get(b); if (count && k) { const d = NOW() - t - posed; st[k].think += d; if (calm(b)) st.calm.think += d; } } };
  let drawn = 0; renderFrame = function (dt) { const L = drop[mode] === 'both' ? drop[2] : Array.isArray(drop[mode]) ? drop[mode] : null, hid = []; if (L) for (const [e, k] of of) if (L.includes(k) && e.model.root.visible) { e.model.root.visible = false; hid.push(e.model.root); } const t = NOW(); try { return draw(dt); } finally { drawn = NOW() - t; for (const o of hid) o.visible = true; } };
  const names = ['as it is', 'hidden not drawn', 'all unseen not drawn', 'no men drawn', 'unseen do not think or move', 'unseen: nothing at all', 'with 89y on', '89y: bones wait only', 'unseen, far and in no fight: frozen', 'with 89y and 89z on'], WAYS = names.length, out = names.map(() => ({ ms: [], draw: [], calls: 0 })); let n0 = 0;
  const N = secs * (1000 / STEP); for (let i = 0; i < N && MATCH.state === 'playing'; i++) {
    if (i % 240 === 0) look(); if (i % 5 === 0) sort();
    if (i % 20 === 0) { const c = (i / 20) | 0; mode = ((c / WAYS | 0) % 2 ? WAYS - 1 - c % WAYS : c % WAYS); EFC_UNSEEN.on = mode === 6 || mode === 7 || mode === 9; EFC_CALM.on = mode === 9; EFC_UNSEEN.walls = EFC_UNSEEN.shade = mode !== 7; }
    count = mode === 0; if (count) { n0++; for (const [e, k] of of) { st[k].men++; if (calm(e)) st.calm.men++; } }
    const a = NOW(); frame(T += STEP); const d = NOW() - a; if (i % 20 > 1) { out[mode].ms.push(d); out[mode].draw.push(drawn); out[mode].calls += renderer.info.render.calls; }
  }
  const avg = (l) => { l.sort((a, b) => a - b); const c = l.slice(l.length * 0.05 | 0, Math.ceil(l.length * 0.95)); return +(c.reduce((a, b) => a + b, 0) / c.length).toFixed(2); };
  return { kinds: Object.fromEntries([...KINDS, 'calm'].map((k) => [k, { men: +(st[k].men / n0).toFixed(1), think: +(st[k].think / n0).toFixed(2), pose: +(st[k].pose / n0).toFixed(2) }])), ways: names.map((n, i) => ({ way: n, picture: avg(out[i].ms), drawing: avg(out[i].draw), calls: Math.round(out[i].calls / out[i].ms.length), pictures: out[i].ms.length })), state: MATCH.state };
}, [+(E.SECS || 24), +(E.FROM || 20), 1000 / +(E.FPS || 60)]);
console.log(kind, id, kind === 'battle' ? size : ''); console.table(r.kinds); console.table(r.ways); if (r.state !== 'playing') console.log('ended:', r.state); if (errors.length) console.log(errors.slice(0, 3)); await browser.close();
