/* The raid behind the open inventory (89t): drawn ten times a second instead of at every picture, the last one stays up in between, the raid itself goes on,
   soldiers' guns keep their places, a new picture comes the moment the panel closes, and the panel really hides 98 % of it at every window size.
   node tools/dev/efc/test-loya-behind.mjs */
import { openGame, startSolo, simRun } from './harness.mjs';
const { browser, page, errors } = await openGame({ w: 960, h: 540, settings: { map: 'claudov' } }), out = {}, bad = [];
const ok = (v, what) => { console.log((v ? 'ok   ' : 'FAIL ') + what); if (!v) bad.push(what); };
await startSolo(page); await page.evaluate(() => { GPUX.halt = true; setInterval(() => { PL.ent.health = 100; }, 20); }); await simRun(page, 1, 'PL.ent.health = 100;');

// what shows through: the window is covered to its edges, 2 % at most comes through
for (const [w, h] of [[480, 270], [1024, 640], [1920, 1080], [3440, 1440]]) {
  await page.setViewportSize({ width: w, height: h });
  const s = await page.evaluate(() => ['inv', 'loot'].map((k) => {
    efcUirOpen(k, (efcCall('world:list') || [])[0]?.id); const root = $(k === 'inv' ? 'efcInv' : 'efcLoot'); let through = 1;
    for (const e of [root, root.querySelector('.efc-op-box')]) { const r = e.getBoundingClientRect(), c = getComputedStyle(e), a = /rgba\(.*, ([\d.]+)\)/.exec(c.backgroundColor); if (r.left > 0 || r.top > 0 || r.right < innerWidth || r.bottom < innerHeight || c.opacity !== '1') return 1; through *= 1 - (a ? +a[1] : 1); }
    efcUirClose(true); return through;
  }));
  ok(Math.max(...s) <= 0.02, `${w}x${h}: at most 2 % of the raid shows through (${s.map((v) => (v * 100).toFixed(1)).join(', ')})`);
}
// the firing range's workbench: a solid screen from edge to edge
for (const [w, h] of [[1024, 640], [1920, 1080], [3440, 1440]]) {
  await page.setViewportSize({ width: w, height: h });
  const s = await page.evaluate(() => {
    const d = efcBenchDialog(), before = efcBehindCovered(); d.showModal(); const r = d.getBoundingClientRect(), c = getComputedStyle(d).backgroundColor, on = efcBehindCovered(); d.close();
    return { full: r.left <= 0 && r.top <= 0 && r.right >= innerWidth && r.bottom >= innerHeight, solid: /^rgb\(/.test(c), before, on, after: efcBehindCovered() };
  });
  ok(s.full && s.solid && s.on && !s.before && !s.after, `${w}x${h}: the workbench covers the range, which waits only while it is open ${JSON.stringify(s)}`);
}
await page.setViewportSize({ width: 960, height: 540 }); await page.waitForTimeout(300);

// the game's own loop, stepped by hand
Object.assign(out, await page.evaluate(() => {
  GPUX.halt = false; const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 1; const B = EFC_BEHIND, o = {}; let t = performance.now() + 500, passes = 0, sm = 0;
  const c = composer.render; composer.render = function (d) { passes++; return c.call(this, d); }; const csmu = csm && csm.update; if (csm) csm.update = function () { sm++; return csmu.apply(this, arguments); };
  const run = (n) => { passes = sm = 0; const m = MATCH.time; for (let i = 0; i < n; i++) { t += 1000 / 60; frame(t); } return { passes, sm, time: +(MATCH.time - m).toFixed(2) }; };
  o.open = run(6); efcUirOpen('inv'); run(1); const scale = RQ.scale, tier = RQ.tier; o.inv = run(60);
  // a man moves while nothing is drawn: his gun is where his hands are
  B.at = t + 1e6; const e = entities.find((x) => !x.isPlayer && x.alive && x.model && x.model.gun); e.efcAnimOwed = e.efcBotOwed = 0; const g = e.model.gun, was = g.matrixWorld.clone(); let off = 0, moved = 0;
  for (let i = 0; i < 8; i++) { run(1); const a = g.matrixWorld.clone(); g.updateWorldMatrix(true, false); for (let k = 0; k < 16; k++) { off = Math.max(off, Math.abs(a.elements[k] - g.matrixWorld.elements[k])); moved = Math.max(moved, Math.abs(a.elements[k] - was.elements[k])); } }
  o.gun = { off, moved }; o.held = run(30).passes; o.same = RQ.scale === scale && RQ.tier === tier; o.direct = (passes = 0, renderFrame(0), passes);
  B.at = t + 1e6; run(2); efcUirClose(true); o.closed = run(1); o.after = run(5);
  efcUirOpen('inv'); B.off = true; o.old = run(6); B.off = false; B.at = t + 1e6; const st = MATCH.state; MATCH.state = 'paused'; o.paused = run(2).passes; MATCH.state = st;
  composer.render = c; if (csm) csm.update = csmu; window.requestAnimationFrame = raf; o.err = renderer.getContext().getError(); return o;
}));
console.log(JSON.stringify(out));
ok(out.open.passes === 6, 'no panel: every picture is drawn');
ok(out.inv.passes >= 8 && out.inv.passes <= 11 && out.inv.sm === out.inv.passes, 'inventory open: about ten of sixty, shadows with them');
ok(Math.abs(out.inv.time - 1) < 0.05, 'the raid runs on at the same speed');
ok(out.gun.off < 1e-4 && out.gun.moved > 1e-4 && out.held === 0, 'a soldier who is not drawn still has his gun in his hands');
ok(out.same && out.direct === 1, 'quality stays as it was; a picture asked for elsewhere is always drawn');
ok(out.closed.passes === 1 && out.after.passes === 5, 'closed: drawn at once, and every time again');
ok(out.old.passes === 6 && out.paused === 2, 'switched off, or paused: as before');

// on the page: the last picture stays up while the fighter beside the panel keeps moving (he is drawn by the same card)
const eye = (on) => page.evaluate((on) => { let s = document.getElementById('tEye'); if (!s) { s = document.createElement('style'); s.id = 'tEye'; document.head.appendChild(s); } s.textContent = on ? 'body > :not(#game) { opacity: 0 !important; } #hud { visibility: hidden !important; }' : ''; }, on);
const pic = async () => { const b = (await page.screenshot()).toString('base64'); return page.evaluate(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return [...x.getImageData(0, 0, c.width, c.height).data]; }, b); };
await page.evaluate(async () => { for (const v of EFC_OPERATOR_VIEWS.values()) v.frame = 0; efcUirOpen('inv'); EFC_BEHIND.at = -1e9; const n = EFC_BEHIND.drawn; while (EFC_BEHIND.drawn === n) await new Promise((r) => setTimeout(r, 30)); EFC_BEHIND.hz = 1e-6; });
await eye(true); await page.waitForTimeout(400); const d0 = await page.evaluate(() => [EFC_BEHIND.drawn, EFC_BEHIND.kept, EFC_BACK.now + EFC_BACK.late]), A = await pic(); await page.waitForTimeout(1500);
const C = await pic(), d1 = await page.evaluate(() => [EFC_BEHIND.drawn, EFC_BEHIND.kept, EFC_BACK.now + EFC_BACK.late]); let diff = 0, sum = 0; for (let i = 0; i < A.length; i++) { diff = Math.max(diff, Math.abs(A[i] - C[i])); if (i % 4 < 3) sum += A[i]; }
console.log(JSON.stringify({ d0, d1, diff, mean: +(sum / (A.length * 0.75)).toFixed(1) }));
ok(d1[0] === d0[0] && d1[1] > d0[1] && d1[2] > d0[2], 'nothing of the raid drawn meanwhile, the fighter was');
ok(diff === 0 && sum / (A.length * 0.75) > 8, 'the last picture of the raid stays on the page');
await browser.close(); if (errors.length) { console.log(errors.slice(0, 3)); bad.push('page errors'); }
console.log(bad.length ? 'FAILED: ' + bad.join('; ') : 'all ok'); process.exit(bad.length ? 1 : 0);
