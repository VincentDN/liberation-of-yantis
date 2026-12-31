// Captions are measured when the browser has just laid the page out, so measuring never makes it do that work again: in real drawn pictures nothing is read at the start or in the
// middle of one, a new caption shows after one unseen picture and in its place, and it follows its man.
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
const { browser, page, errors } = await openGame({ browser: await launchEfcBrowser(['--mute-audio']), noMap: true, w: 640, h: 360, settings: { map: 'claudov', quality: 'low' } });
try {
  const r = await page.evaluate(async () => {
    const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = () => 1; EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; Math.random = efcRng(5);
    const op = { id: 's', op: 'depot', map: 'claudov', seed: 5, night: false, rebel: { id: 'player', name: 'Ana', level: 1, perks: {} }, allies: [{ id: 'mila', name: 'Mila', class: 'marksman', level: 2 }] };
    efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = 'claudov'; await mapEnsure('claudov'); startMatch({});
    renderFrame = () => {}; lineClear = () => true; // eslint-disable-line no-global-assign
    let T = performance.now(), inside = false; const n = { early: 0, laid: 0 }, R = Element.prototype.getBoundingClientRect, V = Element.prototype.checkVisibility, own = () => new Error().stack.includes('efcCap');
    Element.prototype.getBoundingClientRect = function () { if (own()) n[inside ? 'early' : 'laid']++; return R.call(this); }; Element.prototype.checkVisibility = function (o) { if (own()) n[inside ? 'early' : 'laid']++; return V.call(this, o); };
    const pic = () => new Promise((ok) => raf(() => { inside = true; try { frame(T += 16.7); } finally { inside = false; } ok(); }));
    for (let i = 0; i < 3; i++) await pic();
    const W = efcWardenBots().find((b) => b.alive), at = camera.position.clone(), f = camera.getWorldDirection(new V3()), put = () => W.pos.set(at.x + f.x * 6, camera.position.y - 1.5, at.z + f.z * 6);
    put(); efcBarkCaptionShow({ id: W.id, kind: 't', line: 'Contact!', pos: [at.x + f.x * 6, at.y, at.z + f.z * 6], at: MATCH.time });
    const el = EFC_BARK_CAPTIONS.rows[0].element, S = [], off = [];
    for (let i = 0; i < 40; i++) { put(); await pic(); S.push(el.dataset.mode + ' ' + el.style.visibility); if (el.isConnected && el.__rect && el.style.visibility !== 'hidden') { const q = R.call(el), c = efcCapRectOf(el); if (c) off.push(Math.hypot(q.left - c.l, q.top - c.t)); } }
    function efcCapRectOf(e) { EFC_CAP.live = true; try { const c = efcCapRect(e), [x, y] = e.__cap || [0, 0]; return c && { l: c.l + x, t: c.t + y }; } finally { EFC_CAP.live = false; } }
    const i0 = S.findIndex((x) => x.startsWith('speaker')); return { n, first: S[i0], then: S[i0 + 1], off: Math.max(...off), count: off.length };
  });
  console.log(JSON.stringify(r));
  assert.equal(r.n.early, 0, 'nothing measured before or in a picture'); assert.ok(r.n.laid > 5, 'measured after it');
  assert.equal(r.first, 'speaker hidden'); assert.equal(r.then.trim(), 'speaker'); assert.ok(r.count > 10 && r.off < 1.5, 'where it is thought to be: ' + r.off + ' px off');
  assert.deepEqual(errors, []); console.log('ok');
} finally { await browser.close(); }
