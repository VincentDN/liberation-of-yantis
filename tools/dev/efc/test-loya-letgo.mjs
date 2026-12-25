// What a map leaves behind when it goes (89l-efc-loya-letgo.js, sfxSleep in 05a-sfx.js; GREATEST.md W52): of all the guns ever built only the
// latest stay, those in somebody's hands always; a gun let go comes back point for point the same; sound takes woken two maps ago sleep again
// as MP3 and still play; nothing of the map's joined pieces stays. And a page left for the island is not kept by the browser (efcGoTo).
// Headless and muted, under a minute. The whole evening is tools/dev/loya/evening.mjs, by hand. node tools/dev/efc/test-loya-letgo.mjs
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
const { browser, page, errors } = await openGame({ browser: await launchEfcBrowser(['--mute-audio', '--autoplay-policy=no-user-gesture-required']), settings: { map: 'claudov' }, w: 320, h: 180 });
try {
  const g = await page.evaluate(async () => {
    window.requestAnimationFrame = () => 0; await EFC_LAZY.promise;
    const sum = (k) => { // every number of the gun's shapes, in the hand and in the world
      let h = 0, n = 0; const add = (geo) => { for (const a of [...Object.values(geo.attributes), geo.index]) if (a) { n += a.array.length; for (let i = 0; i < a.array.length; i += 7) h = (h * 31 + Math.round(a.array[i] * 1e4)) | 0; } };
      VM.models[k].group.traverse((o) => { if (o.isMesh) add(o.geometry); }); const G = WORLD_GUN_GEO[k]; for (const lv of ['hi', 'lo']) for (const q of Object.values(G[lv])) if (q) add(q); return [n, h];
    };
    const small = !!EFC_SMALL.root, joined = EFC_SCENE.map.length, keys = Object.values(WEAPONS).map((d) => d.key); for (const k of keys) gunPrebuild(weaponDefByKey(k));
    const held = [...efcLetGoHeld()], before = Object.fromEntries(keys.map((k) => [k, sum(k)])), all = Object.keys(WORLD_GUN_GEO).length, cur = VM.cur;
    EFC_GUNWARM.last = { keys: keys.slice(-5) }; mapRelease();
    const left = Object.keys(WORLD_GUN_GEO), gone = keys.filter((k) => !VM.models[k]); EFC_GUNWARM.last = { keys: gone.slice(0, 3) };
    const back = gone.slice(0, 6).map((k) => { gunPrebuild(weaponDefByKey(k)); lHandFrame(VM.models[k]); return [k, sum(k).join(), before[k].join()]; });
    return { small, joined, all, held, left, gone, back, budget: EFC_LETGO.guns, cur: VM.cur === cur && VM.models[VM.curDef.key] === cur, smallAfter: EFC_SMALL.root, joinedAfter: EFC_SCENE.map.length, map: MAPL.id };
  });
  assert.ok(g.all > g.budget + 10, `every gun was built (${g.all})`); assert.equal(g.map, null); assert.ok(g.small && g.joined, 'the map had joined pieces');
  assert.ok(g.left.length <= Math.max(g.budget, g.held.length), `${g.left.length} guns stay, ${g.budget} at most`); for (const k of g.held) assert.ok(g.left.includes(k), k + ' is in somebody\'s hands and stays');
  assert.ok(g.cur, 'the gun in your hands is the same one'); assert.ok(g.back.length > 3); for (const [k, a, b] of g.back) assert.equal(a, b, k + ' comes back the same');
  assert.deepEqual([g.smallAfter, g.joinedAfter], [null, 0]);
  const one = await page.evaluate(() => { // the one-piece guns (89o): men come and go, their guns are the same shapes each time, and nothing piles up on them
    const key = Object.keys(WORLD_GUN_GEO).find((k) => WORLD_GUN_GEO[k].mag.lo.dark || WORLD_GUN_GEO[k].mag.lo.steel) || Object.keys(WORLD_GUN_GEO)[0];
    const man = () => { EFC_ONE.building = true; try { return buildWorldGun(key).group; } finally { EFC_ONE.building = false; } };
    const geos = (g) => { const S = new Set(); g.traverse((m) => { if (m.isMesh) for (const x of [m.geometry, ...(m.userData.lite || []), ...(m.userData.efcAll || [])]) S.add(x); }); return [...S]; };
    const count = (g) => geos(g).reduce((n, x) => n + ((x._listeners && x._listeners.dispose) || []).length, 0), first = man(), a = count(first), ids = geos(first).map((x) => x.id).join();
    const body = efcOneKept(EFC_ONE.guns, geos(first)[0]); let same = true, n = a;
    for (let i = 0; i < 6; i++) { const g = man(); netDisposeModel({ root: g }); const h = man(); same = same && geos(h).map((x) => x.id).join() === ids; n = count(h); }
    geos(first)[0].dispose(); const again = efcOneKept(EFC_ONE.guns, geos(first)[0]) !== body; return { key, pieces: ids.split(',').length, same, a, n, again };
  });
  assert.ok(one.pieces > 2 && one.same, 'a gun is built once for all who carry it ' + JSON.stringify(one)); assert.ok(one.n <= one.a, `nothing piles up on its shapes (${one.a}, then ${one.n})`); assert.ok(one.again, 'what was made from a shape goes with it');
  const sky = await page.evaluate(() => { const n = () => renderer.info.memory.textures; buildEnvironment(); const a = n(); for (let i = 0; i < 3; i++) buildEnvironment(); return [a, n()]; });
  assert.equal(sky[1], sky[0], 'the light of a new sky replaces the last one on the graphics card');

  const s = await page.evaluate(async () => {
    initAudio(); await sfxLoad('armes'); await sfxLoad('impacts');
    const banks = () => [...SFX.bank].filter(([, a]) => a.length && !a.some((e) => e.b)).length;
    const e = [...SFX.bank.values()].flat().find((q) => q.z), id = [...SFX.bank].find(([, a]) => a.includes(e))[0];
    await sfxWake(e); const woken = SFX.woken.has(e), mp3 = e.z; sfxSleep(); const one = !!e.b; sfxSleep(); const asleep = !e.b && !!e.z && !SFX.woken.size;
    await sfxWake(e); return { woken, mp3, one, asleep, again: !!e.b, plays: !!sfxPlay(id, AU.master || AU.ctx.destination, AU.ctx.currentTime, { e }), empty: banks() };
  });
  assert.ok(s.woken); assert.equal(s.mp3, null, 'a decoded take shows no MP3 (45d asks e.z)'); assert.ok(s.one, 'it stays through the next map'); assert.ok(s.asleep, 'then sleeps'); assert.ok(s.again && s.plays, 'and wakes again'); assert.equal(s.empty, 0, 'every bank keeps a ready take');

  const h = await page.evaluate(() => history.length); await Promise.all([page.waitForURL(/version\.json/), page.evaluate(() => { PAGE_LEAVE.ok = true; setTimeout(() => efcGoTo('version.json'), 0); })]);
  assert.equal(await page.evaluate(() => history.length), h + 1, 'one step further, so Back comes here');
  assert.deepEqual(errors, []); console.log('test-loya-letgo ok', JSON.stringify({ built: g.all, left: g.left.length, held: g.held.length, gone: g.gone.length }));
} finally { await browser.close(); }
