// Every room of a map from a player's eyes, and how dark it is (U31). Rooms are found on the path network: places under a roof that hang together.
// Two pictures a room (the longest view and the way back) with the brightness of the lower half (0 to 255) and its share of near-black pixels,
// then OUT places in the open, spread over the map. No soldiers, no HUD, no gun; muted.
// node tools/dev/efc/map-rooms.mjs <out folder> <map> [dawn|day|dusk|night] [clear|fog|rain]    W=640 H=360 QUALITY=medium OUT=12 HALF=1 (z >= 0 only: mirrored maps)
//   AT='x,y,z,tx,ty,tz;...' only these views (eye, target)
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, launchEfcBrowser } from './harness.mjs';
const [dir, map, time = 'day', sky = 'clear'] = process.argv.slice(2), out = path.resolve(dir), E = process.env;
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, noMap: true, w: +(E.W || 640), h: +(E.H || 360), init: E.INIT, settings: { map, minutes: 60, quality: E.QUALITY || 'medium' } });
try {
  await page.evaluate(([map, time, sky]) => { window.requestAnimationFrame = () => 0; EFC_NIGHT.time = time; EFC_NIGHT.map = map; EFC_WX.kind = sky; EFC_WX.map = map; return mapEnsure(map); }, [map, time, sky]);
  await startSolo(page);
  const views = await page.evaluate(([nOut, half, at]) => {
    for (let i = 0; i < 10; i++) matchTick(1 / 30, false);
    for (const e of entities) if (!e.isPlayer) { e.alive = false; e.off = true; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; }
    if (at) return at.split(';').map((q, i) => { const v = q.split(',').map(Number); return { n: 'at' + i, cam: v.slice(0, 3), look: v.slice(3) }; });
    const N = [], id = new Map(); // places a man can stand, under a roof or not
    for (let i = 0; i < NAV.count; i++) { if (NAV.comp[i] !== NAV.mainComp || (half && NAV.nz[i] < -1)) continue; const x = NAV.nx[i], y = NAV.ny[i], z = NAV.nz[i]; id.set(i, N.length); N.push({ i, x, y, z, in: ceilingAbove(x, z, y + 1.5, 0.1) < y + 9, r: -1 }); }
    const rooms = [];
    for (const s of N) { if (!s.in || s.r >= 0) continue; const R = [s], k = rooms.push(R) - 1; s.r = k; for (let q = 0; q < R.length; q++) for (let j = NAV.adjStart[R[q].i]; j < NAV.adjStart[R[q].i + 1]; j++) { const m = N[id.get(NAV.adj[j])]; if (m && m.in && m.r < 0 && Math.abs(m.y - R[q].y) < 0.4 && Math.hypot(m.x - s.x, m.z - s.z) < 9) { m.r = k; R.push(m); } } }
    const far = (x, y, z, a) => { const h = rayWorld(x, y, z, Math.sin(a), -0.02, Math.cos(a), 30); return h ? h.t : 30; }, V = [];
    const best = (p, not) => { let b = 0, bd = -1; for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; if (not !== undefined && Math.cos(a - not) > -0.3) continue; const d = Math.min(far(p.x, p.y + 1.6, p.z, a), far(p.x, p.y + 1.6, p.z, a + 0.3) + 2, far(p.x, p.y + 1.6, p.z, a - 0.3) + 2); if (d > bd) { bd = d; b = a; } } return b; };
    const view = (n, p, a) => V.push({ n, cam: [p.x, p.y + 1.62, p.z], look: [p.x + Math.sin(a) * 5, p.y + 1.35, p.z + Math.cos(a) * 5] });
    rooms.filter((R) => R.length >= 4).sort((a, b) => a[0].x - b[0].x).forEach((R, k) => { const c = [0, 0]; for (const p of R) { c[0] += p.x / R.length; c[1] += p.z / R.length; } const p = R.slice().sort((a, b) => Math.hypot(a.x - c[0], a.z - c[1]) - Math.hypot(b.x - c[0], b.z - c[1]))[0], a = best(p); view('room' + String(k).padStart(2, '0') + 'a', p, a); view('room' + String(k).padStart(2, '0') + 'b', p, best(p, a)); });
    const O = N.filter((p) => !p.in), pick = O.length ? [O[0]] : []; while (pick.length < nOut && pick.length < O.length) { let b = null, bd = -1; for (const p of O) { const d = Math.min(...pick.map((q) => Math.hypot(p.x - q.x, p.z - q.z, (p.y - q.y) * 3))); if (d > bd) { bd = d; b = p; } } pick.push(b); }
    pick.slice(0, nOut).forEach((p, k) => view('open' + String(k).padStart(2, '0'), p, best(p)));
    return V;
  }, [+(E.OUT || 12), !!E.HALF, E.AT]);
  await page.addStyleTag({ content: '#hud, .hud, #efcBodycam, #msg, #ringOut, #efcListen, .efcr-bar { visibility: hidden !important; }' });
  mkdirSync(out, { recursive: true }); const rows = [];
  for (const v of views) {
    const r = await page.evaluate((v) => {
      PL.ent.health = 100; PL.ent.pos.set(v.cam[0], v.cam[1] - 1.6, v.cam[2]); PL.ent.vel.set(0, 0, 0); matchTick(1 / 60, false);
      if (PL.ent.model) PL.ent.model.root.visible = false; vmScene.visible = false; Settings.efcLens = false; efcLensSync();
      camera.position.set(...v.cam); camera.lookAt(new V3(...v.look)); camera.fov = 72; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      waterUpdate(1); efcWxRainUpdate(1, 0); updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true; updatePostFx(); renderFrame(0); renderFrame(0);
      const c = renderer.domElement, g = document.createElement('canvas'); g.width = c.width; g.height = c.height; const x = g.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0);
      const d = x.getImageData(0, c.height >> 1, c.width, c.height >> 1).data; let m = 0, b = 0; const n = d.length / 4; for (let k = 0; k < n; k++) { const q = 0.299 * d[k * 4] + 0.587 * d[k * 4 + 1] + 0.114 * d[k * 4 + 2]; m += q; if (q < 14) b++; }
      return { low: Math.round(m / n), black: +(b / n).toFixed(2), url: c.toDataURL('image/jpeg', 0.9) };
    }, v);
    writeFileSync(path.join(out, `${map}_${time}_${sky}_${v.n}.jpg`), Buffer.from(r.url.split(',')[1], 'base64')); delete r.url;
    rows.push({ map, time, sky, n: v.n, at: v.cam.map((q) => +q.toFixed(1)), look: v.look.map((q) => +q.toFixed(1)), ...r }); console.log(JSON.stringify(rows[rows.length - 1]));
  }
  writeFileSync(path.join(out, `${map}_${time}_${sky}.json`), JSON.stringify(rows));
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
