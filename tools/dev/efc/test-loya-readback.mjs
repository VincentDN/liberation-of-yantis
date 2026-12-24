/* The fighter's moving picture beside the inventory (89q): the same to the last dot as read back at once, the last one asked for always arrives,
   nothing waits for the graphics card, small item pictures come at once, and a closed panel keeps nothing.  node tools/dev/efc/test-loya-readback.mjs */
import { openGame, startSolo } from './harness.mjs';
const { browser, page, errors } = await openGame({ w: 960, h: 540, settings: { map: 'claudov' } });
await startSolo(page);
const r = await page.evaluate(async () => {
  const raf = () => new Promise((r) => requestAnimationFrame(r)), out = {}; matchTick(1 / 30, false);
  const cv = document.createElement('canvas'); cv.width = 180; cv.height = 240; document.body.appendChild(cv); const ctx = cv.getContext('2d', { willReadFrequently: true });
  const skin = skinOf(PL.ent), key = skinPvGunKey(), get = () => ctx.getImageData(0, 0, 180, 240).data, diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; }, draw = (a) => efcLoyaOpDrawWaist(ctx, 180, 240, skin, a, key, null, 1);
  EFC_BACK.off = true; draw(0.9); const A = get(); draw(0.2); const B = get(); EFC_BACK.off = false; out.differ = diff(A, B) > 5000;
  let blocked = 0; const gl = renderer.getContext(), rp = gl.readPixels; gl.readPixels = function (...a) { if (typeof a[6] !== 'number') blocked++; return rp.apply(gl, a); };
  draw(0.2); draw(0.9); out.later = diff(get(), B) === 0; // (the old picture until the new one is there)
  for (let i = 0; i < 60 && EFC_BACK.of.get(ctx).jobs.length; i++) await raf(); out.same = diff(get(), A); out.blocked = blocked;
  for (let i = 0; i < 7; i++) draw(i / 7); draw(0.2); for (let i = 0; i < 60 && EFC_BACK.of.get(ctx).jobs.length; i++) await raf(); out.last = diff(get(), B); // asked for faster than it can come
  const off = document.createElement('canvas'); off.width = 180; off.height = 240; const c2 = off.getContext('2d'), n0 = EFC_BACK.now; vwDraw(c2, 180, 240, 180, 240); vwDraw(c2, 180, 240, 180, 240); out.small = EFC_BACK.now - n0;
  gl.readPixels = rp; const t = performance.now(); while (performance.now() - t < 1300) await raf(); const q = EFC_BACK.of.get(ctx); out.kept = q.jobs.length + q.free.length + (q.px ? 1 : 0) + EFC_BACK.on.size; cv.remove();
  // the inventory itself: it moves, and measures the page only when it draws
  LOCK.fallback = true; efcUirOpen('inv'); for (let i = 0; i < 40; i++) await raf(); const view = EFC_OPERATOR_VIEWS.get('efcOpRaid'), g = view.canvas.getClientRects.bind(view.canvas); let meas = 0; view.canvas.getClientRects = () => { meas++; return g(); };
  EFC_BACK.live = 5000; const l0 = EFC_BACK.late; let pics = 0; const t1 = performance.now(); while (performance.now() - t1 < 2500) { await raf(); pics++; } out.inv = { late: EFC_BACK.late - l0, meas, pics }; out.err = renderer.getContext().getError();
  return out;
});
await browser.close(); console.log(JSON.stringify(r), errors.slice(0, 2));
const ok = r.differ && r.later && r.same === 0 && r.last === 0 && r.blocked === 0 && r.small === 2 && r.kept === 0 && r.inv.late >= 2 && r.inv.meas <= r.inv.late + 2 && r.err === 0 && !errors.length;
console.log(ok ? 'ok' : 'FAILED'); process.exit(ok ? 0 : 1);
