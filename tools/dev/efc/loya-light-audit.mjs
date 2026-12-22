// Every raid map in every light (W77): pictures and numbers of one map at one time of day and in one weather, with one loading.
// Pictures: the starts and the map's art camera without anybody, then guards at their posts from 12 and 25 m. Numbers per picture: how bright the
// middle and the lower half are (0 to 255), the share of near-black pixels, and for a guard how far he stands out from what is behind him
// (mean difference in brightness over his own pixels, with and without him; under about 8 he is hard to make out). Muted.
// node tools/dev/efc/loya-light-audit.mjs <out folder> <map> <dawn|day|dusk|night> <clear|fog|rain>    W=960 H=540 QUALITY=medium
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, launchEfcBrowser } from './harness.mjs';
const [dir, map, time = 'day', sky = 'clear'] = process.argv.slice(2), out = path.resolve(dir);
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, noMap: true, w: +(process.env.W || 960), h: +(process.env.H || 540), settings: { map, minutes: 60, quality: process.env.QUALITY || 'medium' } });
try {
  await page.evaluate(([map, time, sky]) => { window.requestAnimationFrame = () => 0; EFC_NIGHT.time = time; EFC_NIGHT.map = map; EFC_WX.kind = sky; EFC_WX.map = map; return mapEnsure(map); }, [map, time, sky]);
  await startSolo(page);
  const n = await page.evaluate(() => {
    for (let i = 0; i < 20; i++) matchTick(1 / 30, false);
    const D = efcCall('map:data'), A = CURMAP.def.art, G = entities.filter((e) => !e.isPlayer && !e.efcAlly && e.alive && !e.off), V = [];
    window.auG = G;
    if (A) V.push({ n: 'art', cam: A.cam, look: A.look, fov: A.fov || 60 });
    for (const [i, p] of D.inserts.slice(0, 3).entries()) {
      const g = D.guards.slice().sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[1] || D.guards[0] || { x: 0, z: 0 };
      V.push({ n: 'start' + i, cam: [p.x, groundHeight(p.x, p.z, (p.y || gy0(p.x, p.z)) + 0.5) + 1.7, p.z], look: [g.x, (g.y || 0) + 4, g.z], fov: 75 });
    }
    // guards spread over the list; a standing place in sight of each, on his own floor
    let got = { 12: 0, 25: 0 };
    for (const far of [12, 25]) for (let k = 0; k < G.length && got[far] < 3; k++) {
      const e = G[(k * 7 + far) % G.length]; if (V.some((v) => v.g === e.id)) continue;
      for (let a = 0; a < 16; a++) {
        const x = e.pos.x + Math.cos(a * 0.3927) * far, z = e.pos.z + Math.sin(a * 0.3927) * far, y = groundHeight(x, z, e.pos.y + 0.6), c = new V3(x, y + 1.65, z);
        if (Math.abs(y - e.pos.y) > 3 || !lineClear(c, entHead(e, new V3())) || !lineClear(c, entChest(e, new V3())) || !lineClear(c, new V3(e.pos.x, e.pos.y + 0.4, e.pos.z))) continue;
        V.push({ n: `guard${far}m${got[far]++}`, cam: c.toArray(), look: [e.pos.x, e.pos.y + 1.1, e.pos.z], fov: far > 20 ? 45 : 60, g: e.id, in: ceilingAbove(e.pos.x, e.pos.z, e.pos.y + 1.5, 0.1) < e.pos.y + 12 }); break;
      }
    }
    return (window.auV = V).length;
  });
  await page.addStyleTag({ content: '#hud, .hud, #efcBodycam, #msg, #ringOut, #efcListen, .efcr-bar { visibility: hidden !important; }' });
  mkdirSync(out, { recursive: true });
  for (let i = 0; i < n; i++) {
    const r = await page.evaluate((i) => {
      const v = auV[i], e = v.g !== undefined && auG.find((q) => q.id === v.g), at = e && e.pos.clone();
      PL.ent.health = 100; PL.ent.pos.set(v.cam[0], v.cam[1] - 1.65, v.cam[2]); PL.ent.vel.set(0, 0, 0); matchTick(1 / 60, false);
      for (const q of auG) if (q.model) q.model.root.visible = !!e && q === e;
      if (PL.ent.model) PL.ent.model.root.visible = false; vmScene.visible = false;
      const draw = () => {
        camera.position.set(...v.cam); camera.lookAt(new V3(...v.look)); camera.fov = v.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
        waterUpdate(1); efcWxRainUpdate(1, 0); updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true; updatePostFx(); renderFrame(0); renderFrame(0);
        const c = renderer.domElement, g = document.createElement('canvas'); g.width = c.width; g.height = c.height; const x = g.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height).data, L = new Float32Array(c.width * c.height); for (let k = 0; k < L.length; k++) L[k] = 0.299 * d[k * 4] + 0.587 * d[k * 4 + 1] + 0.114 * d[k * 4 + 2];
        return { L, w: c.width, h: c.height, url: c.toDataURL('image/jpeg', 0.9) };
      };
      const lens = Settings.efcLens; Settings.efcLens = false; efcLensSync(); const wx = efcWxRainUpdate;
      const a = draw(), o = { n: v.n, in: v.in, url: a.url }, { w, h } = a; let s = 0, m = 0, b = 0, c = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = a.L[y * w + x]; if (y > h / 2) { s++; m += q; if (q < 14) b++; } }
      o.low = +(m / s).toFixed(0); o.black = +(b / s).toFixed(2);
      if (e) {
        e.model.root.visible = false; const z = draw(); e.model.root.visible = true;
        let k = 0, df = 0; const t = 100 / 25, P = 1.9 * h / (2 * Math.tan(v.fov * Math.PI / 360) * new V3(...v.cam).distanceTo(new V3(...v.look))); // his height in pixels
        for (let y = Math.max(0, h / 2 - P | 0); y < Math.min(h, h / 2 + P); y++) for (let x = Math.max(0, w / 2 - P / 2 | 0); x < Math.min(w, w / 2 + P / 2); x++) { const q = Math.abs(a.L[y * w + x] - z.L[y * w + x]); if (q > t) { k++; df += q; } }
        o.size = +(k / (P * P * 0.28)).toFixed(2); o.stand = +(df / Math.max(k, P * P * 0.2)).toFixed(1); // unseen parts of him count as nothing
      }
      Settings.efcLens = lens; return o;
    }, i);
    writeFileSync(path.join(out, `${map}_${time}_${sky}_${r.n}.jpg`), Buffer.from(r.url.split(',')[1], 'base64')); delete r.url;
    const line = JSON.stringify({ map, time, sky, ...r }); console.log(line); appendFileSync(path.join(out, 'numbers.jsonl'), line + '\n');
  }
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
