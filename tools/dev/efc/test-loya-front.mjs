// The battle size Front (99z, 99za; docs/loya/LARGE-BATTLES.md SC6): offered only with the second core on; 60 rebels against at most 90 Occupiers at once, also
// in a defence; a Large battle when the second core does not start; far men, their shadows and the allies' marks drawn as groups (89s), the same men as before.
// node test-loya-front.mjs [draw|defence|alone]   (all three when nothing is named)
import { openGame } from './harness.mjs';
const only = process.argv.slice(2), want = (n) => !only.length || only.includes(n);
let bad = 0; const ok = (c, t, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + t, c ? '' : JSON.stringify(x)); if (!c) bad++; };
const start = async (id, c2) => {
  const G = await openGame({ noMap: true, w: 640, h: 360, settings: { quality: 'high' } });
  await G.page.evaluate(([id, c2]) => {
    window.OFF = [efcBattleMake(id, 'front').size, (EFC_BATTLE_MENU.size = 'large', efcBattleMenuDraw(), [...document.querySelectorAll('#efcBattles [data-size]')].map((b) => b.dataset.size).join())];
    EFC_CORE2.on = true; if (c2) efcC2Start = () => {}; // eslint-disable-line no-global-assign
    efcBattleMenuDraw(); window.ON = [...document.querySelectorAll('#efcBattles [data-size]')].map((b) => b.dataset.size).join();
    if (c2 === 2) EFC_C2P.w = { postMessage() {}, terminate() {} }; // the whole battle on this side, at full size: quicker to look into
    LOCK.fallback = true; EFC_BATTLE_FIGHT.wait = 5; efcBattleStart(id, 'front');
  }, [id, c2]);
  await G.page.waitForFunction(() => MATCH.state === 'playing', null, { timeout: 240000, polling: 200 });
  await G.page.evaluate(() => { window.requestAnimationFrame = () => 1; EFC_DEV.health = true; window.RUN = (s) => { for (let i = 0; i < s * 30 && MATCH.state === 'playing' && !EFC_LOYA_RAID.result; i++) matchTick(1 / 30, false); }; });
  return G;
};
if (want('draw')) {
  const { browser, page, errors } = await start('orion', 2);
  const r = await page.evaluate(() => {
    const men = (q) => entities.filter((e) => e.alive && !e.off && q(e)).length, n = [men((e) => e.squad !== 'w'), men((e) => e.squad === 'w')]; RUN(12);
    const L = entities.filter((e) => e.alive && !e.off && !e.isPlayer), me = PL.ent; let c = L[0], b = -1; for (const e of L) { const k = L.filter((o) => o.pos.distanceTo(e.pos) < 15).length; if (k > b) { b = k; c = e; } }
    camera.position.set(c.pos.x + 25, gy0(c.pos.x + 25, c.pos.z + 25) + 12, c.pos.z + 25); camera.updateMatrixWorld(); camera.lookAt(c.pos); camera.updateMatrixWorld(); me.pos.copy(camera.position);
    const draw = (off) => { EFC_CROWD.off = off; let k; for (let i = 0; i < 3; i++) { updateSoldierLods(); for (const l of csm.lights) l.shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true; renderer.info.reset(); renderFrame(0); k = renderer.info.render.calls; } allyMarksUpdate(); return k; };
    const mask = () => entities.map((e) => (e.model ? e.model.lod.lo.layers.mask + '/' + (e.model.gun ? e.model.gun.children.map((g) => g.layers.mask).join() : '') : '')).join(' ');
    const old = draw(true), dom = AM.shown, m0 = mask(), now = draw(false), m1 = mask(), D = { ...EFC_CROWD.drawn }, box = EFC_CMARK.box, gone = AM.shown, back = draw(true);
    return { n, old, now, back, D, dom, gone, box, clear: EFC_CMARK.box, same: m0 === m1, hidden: [...EFC_CROWD.groups.values(), ...EFC_CROWD.guns.values()].every((m) => !m.visible), off: window.OFF, on: window.ON, gl: renderer.getContext().getError() };
  });
  console.log(JSON.stringify(r));
  ok(r.off[0] === 'huge' && !/front/.test(r.off[1]) && /front/.test(r.on), 'Front is offered only with the second core on', [r.off, r.on]);
  ok(r.n[0] === 60 && r.n[1] >= 88 && r.n[1] <= 90, '60 rebels against 90 Occupiers', r.n);
  ok(r.D.men > 15 && r.D.groups < r.D.men * 1.5, 'far men are drawn as groups', r.D); ok(r.now < r.old * 0.85 && Math.abs(r.back - r.old) < 5, 'far fewer things are drawn, and the old way still works', [r.old, r.now, r.back]);
  ok(r.dom > 40 && r.gone === 0 && r.box && !r.clear, 'the marks over the allies are one drawing', [r.dom, r.gone, r.box, r.clear]); ok(r.same && r.hidden, 'after the picture every soldier is as he was'); ok(!r.gl, 'the graphics card has no complaint', r.gl);
  const left = await page.evaluate(async () => { EFC_C2P.w = null; pauseGame(); efcQuitAsk(); $('efcQuitGo').click(); await new Promise((g) => setTimeout(g, 600)); return [MATCH.state, EFC_CROWD.groups.size + EFC_CROWD.guns.size + EFC_CROWD.shade.size, scene.children.filter((o) => /^crowd/.test(o.name)).length]; });
  ok(left[0] === 'menu' && !left[1] && !left[2], 'nothing of it stays after the battle', left); ok(!errors.length, 'no errors', errors.slice(0, 3)); await browser.close();
}
if (want('defence')) {
  const { browser, page, errors } = await start('marezha', 2);
  const r = await page.evaluate(() => { let peak = 0, sent = 0; for (let i = 0; i < 160 && MATCH.state === 'playing'; i++) { RUN(1); peak = Math.max(peak, efcBattleFoes().length); if (i > 40 && i % 4 === 0) for (const b of efcBattleFoes().slice(0, 6)) { b.protT = 0; applyDamage(b, 9999, PL.ent, 'test'); } } sent = EFC_DEF.waves.filter((w) => w.out).reduce((n, w) => n + w.men.length, 0); return { peak, sent, men: EFC_DEF.men, phase: EFC_DEF.phase, t: MATCH.time | 0 }; });
  console.log(JSON.stringify(r)); ok(r.men === 180 && r.peak > 40 && r.peak <= 90, 'a defence never has more than 90 of them at once', r); ok(r.sent > 120, 'the others follow as soon as there is room', r); ok(!errors.length, 'no errors', errors.slice(0, 3)); await browser.close();
}
if (want('alone')) {
  const { browser, page, errors } = await start('suburbs', 1);
  const r = await page.evaluate(() => { const o = { size: EFC_LOYA_RAID.op.size, n: [EFC_ALLY.on.filter((b) => b.alive && !b.off).length, efcBattleFoes().length] }; RUN(10); o.peak = efcBattleFoes().length; return o; });
  ok(r.size === 'large' && r.n[0] === 19 && r.n[1] >= 31 && r.n[1] <= 32, 'without the second core it is a Large battle', r); ok(!errors.length, 'no errors', errors.slice(0, 3)); await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'front ok'); process.exit(bad ? 1 : 0);
