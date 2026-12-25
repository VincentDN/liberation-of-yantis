/* LoYa: the moving picture of a fighter or a gun beside a panel (the inventory in a raid, the operator screen, the gun display) without making the
   game wait for the graphics card. Each of its pictures, up to 24 a second, was read back at once: the processor stood still until the card had
   finished everything it was asked so far, the raid's own picture included. Now the card copies it aside and it is put on the page one or two
   pictures later, the same to the last dot. EFC_BACK.off = true: the old way (for comparing).
   Only for a canvas on the page that was drawn less than EFC_BACK.live ms ago (and never with reduced motion, where the picture stands still): the first picture of a panel, and the small item pictures, are read
   at once as before. At most two are on their way per canvas; with a third, the oldest is waited for (a card that cannot keep up: the old way). */
const EFC_BACK = { off: false, live: 250, of: new WeakMap(), on: new Set(), frame: 0, late: 0, waited: 0, put: 0, now: 0 };
const efcBackDraw0 = vwDraw;
vwDraw = function (ctx, dw, dh, W, H) { // eslint-disable-line no-func-assign
  const B = EFC_BACK, t = performance.now(), cv = ctx.canvas; let q = B.of.get(ctx); if (!q) B.of.set(ctx, (q = { ctx, at: -1e9, w: 0, h: 0, jobs: [] }));
  const busy = efcKitSlow(); // a map is being built behind the kit screen (99zzb): the card has much to do, and a picture is rather left out than waited for
  const w = Math.max(2, Math.min(2048, Math.floor(W))), h = Math.max(2, Math.min(2048, Math.floor(H))), live = !B.off && !(EFC_FOX_STILL && EFC_FOX_STILL.matches) && t - q.at < (busy ? 5000 : B.live) && q.w === w && q.h === h && dw === w && dh === h && cv.isConnected;
  q.at = t; q.w = w; q.h = h;
  if (!live) { efcBackDrop(q); B.now++; return efcBackDraw0(ctx, dw, dh, W, H); }
  if (busy && q.jobs.length > 1) { B.skipped = (B.skipped | 0) + 1; return undefined; }
  if (q.jobs.length > 1) { B.waited++; efcBackPut(q, q.jobs.shift()); }
  const r = renderer, gl = r.getContext(), read = r.readRenderTargetPixels, put = ctx.putImageData;
  // the engine draws it as ever; only the reading and the putting are ours
  r.readRenderTargetPixels = (rt) => {
    const pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h * 4, gl.STREAM_READ); // a new one each time: Chrome warns about one that is written again, on a card that falls behind
    r.setRenderTarget(rt); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    q.jobs.push({ pbo, w, h, sync: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) }); gl.flush();
  };
  ctx.putImageData = () => {};
  try { efcBackDraw0(ctx, dw, dh, W, H); } finally { r.readRenderTargetPixels = read; delete ctx.putImageData; if (ctx.putImageData !== put) ctx.putImageData = put; }
  B.late++; B.on.add(q); if (!B.frame) B.frame = requestAnimationFrame(efcBackTick);
};
function efcBackFree(q, J) { const gl = renderer.getContext(); gl.deleteSync(J.sync); gl.deleteBuffer(J.pbo); }
function efcBackDrop(q) { for (const J of q.jobs.splice(0)) efcBackFree(q, J); EFC_BACK.on.delete(q); }
function efcBackPut(q, J) { const t = performance.now(); efcBackPut0(q, J); EFC_BACK.put += (performance.now() - t - EFC_BACK.put) * 0.1; } // put: what one takes, ms (89u)
function efcBackPut0(q, J) {
  const gl = renderer.getContext(), n = J.w * J.h * 4;
  if (!q.px || q.px.length !== n) { q.px = new Uint8Array(n); q.img = new ImageData(J.w, J.h); }
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, J.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, q.px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); efcBackFree(q, J);
  if (q.ctx.canvas.width !== J.w || q.ctx.canvas.height !== J.h || gl.isContextLost()) return;
  const d = q.img.data, row = J.w * 4; for (let y = 0; y < J.h; y++) d.set(q.px.subarray((J.h - 1 - y) * row, (J.h - y) * row), y * row); // (rows from the bottom up, as the card has them)
  q.ctx.putImageData(q.img, 0, 0);
}
function efcBackTick() {
  const B = EFC_BACK, gl = renderer && renderer.getContext(), t = performance.now(); B.frame = 0;
  for (const q of B.on) {
    if (!gl || gl.isContextLost()) { q.jobs.length = 0; B.on.delete(q); continue; }
    while (q.jobs.length && gl.getSyncParameter(q.jobs[0].sync, gl.SYNC_STATUS) === gl.SIGNALED) efcBackPut(q, q.jobs.shift());
    if (!q.jobs.length && t - q.at > 1000) { efcBackDrop(q); q.px = q.img = null; } // the panel is closed: nothing is kept
  }
  if (B.on.size) B.frame = requestAnimationFrame(efcBackTick);
}
