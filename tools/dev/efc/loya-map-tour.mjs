// A walk round a raid map in pictures: at every start, exit, post, loot spot and point of interest the camera stands at eye height and looks the way
// that is open furthest (rooms from the inside too), all in one loading and on one or more contact sheets. Muted, nobody on the map.
// node tools/dev/efc/loya-map-tour.mjs <out folder> <map> [dawn|day|dusk|night] [clear|fog|rain]    W=640 H=360 EVERY=1 (every n-th place)
//   AT='x,y,z,lookx,looky,lookz;...' these views instead (y above the ground when it starts with +, as in 3,+1.6,4)    FAN=1 four ways from each place
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, launchEfcBrowser } from './harness.mjs';
const [dir, map, time = 'day', sky = 'clear'] = process.argv.slice(2), out = path.resolve(dir), W = +(process.env.W || 640), H = +(process.env.H || 360);
mkdirSync(out, { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, noMap: true, w: W, h: H, settings: { map, minutes: 60, quality: process.env.QUALITY || 'medium' } });
try {
  await page.evaluate(([map, time, sky]) => { window.requestAnimationFrame = () => 0; EFC_NIGHT.time = time; EFC_NIGHT.map = map; EFC_WX.kind = sky; EFC_WX.map = map; return mapEnsure(map); }, [map, time, sky]);
  await startSolo(page);
  const n = await page.evaluate(([at, fan, every]) => {
    for (let i = 0; i < 20; i++) matchTick(1 / 30, false);
    const D = efcCall('map:data'), V = [], P = [];
    if (at) for (const s of at.split(';')) { const q = s.split(','), g = (x, y, z) => (y[0] === '+' ? gy0(+x, +z) + +y.slice(1) : +y); V.push({ n: s, cam: [+q[0], g(q[0], q[1], q[2]), +q[2]], look: [+q[3], g(q[3], q[4], q[5]), +q[5]], fov: 70 }); }
    else {
      const add = (n, x, z, y) => P.push([n, x, z, y ?? gy0(x, z)]);
      D.inserts.forEach((p, i) => add('start ' + i, p.x, p.z, p.y)); D.extracts.forEach((p) => add(p.name, p.x, p.z, p.y)); D.guards.forEach((p, i) => add('post ' + i, p.x, p.z, p.y));
      D.containers.forEach((p, i) => add(`${p.kind} ${i}`, p.x, p.z, p.y)); (CURMAP.def.poi || []).forEach((p, i) => add('poi ' + i, p[0], p[2], gy0(p[0], p[2]) + (p[1] || 0)));
      P.forEach(([n, x, z, y], i) => {
        if (i % every) return; const e = groundHeight(x, z, y + 0.6) + 1.62, L = [];
        for (let a = 0; a < 16; a++) { const dx = Math.cos(a * 0.3927), dz = Math.sin(a * 0.3927), h = rayWorld(x, e, z, dx, 0, dz, 40, 1); L.push([h ? h.t : 40, dx, dz, a]); }
        const ways = fan ? L.filter((l) => l[3] % 4 === 0) : [L.slice().sort((a, b) => b[0] - a[0])[0]];
        for (const [t, dx, dz] of ways) { const [bt] = [L.find((l) => l[1] === -dx || Math.hypot(l[1] + dx, l[2] + dz) < 0.01)[0]], b = Math.min(1.6, Math.max(0, bt - 0.35)); V.push({ n, cam: [x - dx * b, e, z - dz * b], look: [x + dx * 6, e - 0.7, z + dz * 6], fov: 80 }); }
      });
    }
    return (window.auV = V).length;
  }, [process.env.AT || '', !!process.env.FAN, +(process.env.EVERY || 1)]);
  await page.addStyleTag({ content: '#hud, .hud, #efcBodycam, #msg, #ringOut, #efcListen, .efcr-bar { visibility: hidden !important; }' });
  const shots = [];
  for (let i = 0; i < n; i++) shots.push(await page.evaluate((i) => {
    const v = auV[i]; Settings.efcLens = false; efcLensSync();
    PL.ent.health = 100; PL.ent.pos.set(v.cam[0], v.cam[1] - 1.62, v.cam[2]); PL.ent.vel.set(0, 0, 0); matchTick(1 / 60, false);
    for (const q of entities) if (q.model) q.model.root.visible = false;
    vmScene.visible = false; camera.position.set(...v.cam); camera.lookAt(new V3(...v.look)); camera.fov = v.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    waterUpdate(1); efcWxRainUpdate(1, 0); updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true; updatePostFx(); renderFrame(0); renderFrame(0);
    return { n: `${i} ${v.n} (${v.cam.map((c) => c.toFixed(1)).join(', ')})`, url: renderer.domElement.toDataURL('image/jpeg', 0.88) };
  }, i));
  const tag = `${map}_${time}_${sky}${process.env.TAG ? '_' + process.env.TAG : ''}`, per = +(process.env.PER || 16), cols = +(process.env.COLS || 4), sheet = await browser.newPage({ viewport: { width: cols * 480 + 8, height: 600 }, deviceScaleFactor: +(process.env.DSF || 1) });
  for (let k = 0; k * per < shots.length; k++) {
    await sheet.setContent(`<body style="margin:4px;background:#111;color:#ddd;font:12px sans-serif;display:grid;grid-template-columns:repeat(${cols},476px);gap:4px">${shots.slice(k * per, k * per + per).map((s) => `<div>${s.n.replace(/</g, '')}<img src="${s.url}" style="width:476px;display:block"></div>`).join('')}`);
    const f = path.join(out, `${tag}_${k}.jpg`); writeFileSync(f, await sheet.screenshot({ fullPage: true, type: 'jpeg', quality: 85 })); console.log(f);
  }
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
