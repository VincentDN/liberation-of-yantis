// Top-down sheet of a LoYa mission map's raid layout (94a outpost, 94b convoy): a real render from straight above (+z at the top) with the
// posts, inserts, extracts and loot drawn over it. Optional eye-level shots: SHOTS='x,y,z,lx,ly,lz;...' adds OUT-<n>.png files.
// PRE='js' runs before the eye-level shots (for example a blast: explosionFx). FRAMES=n frames waited per shot (default 4).
// MAP=outpost S=900 OUT=/tmp/outpost-sheet.png node tools/dev/efc/loya-map-sheet.mjs
import { launchEfcBrowser } from './harness.mjs';
const MAP = process.env.MAP || 'outpost', GAME = process.env.EFC_TEST_URL || new globalThis.URL('../../../dist/index.html', import.meta.url).href, S = +(process.env.S || 1000), OUT = process.env.OUT || `/tmp/${MAP}-sheet.png`;
const browser = await launchEfcBrowser(['--mute-audio']);
const page = await browser.newPage({ viewport: { width: S, height: S }, deviceScaleFactor: +(process.env.DSF || 2), bypassCSP: true });
const settings = { quality: process.env.Q || 'medium', sv: 2, dynres: false, eco: false, map: MAP, mode: 'raid', difficulty: 1 };
await page.addInitScript(`localStorage.setItem('dc_settings', ${JSON.stringify(JSON.stringify(settings))}); window.MATCH_COUNTDOWN = 0; window.EFC_TEST = true;`);
page.on('pageerror', (e) => console.log('pageerror', e.message));
page.on('console', (m) => { if (m.type() === 'warning' && !/GPU stall|GL Driver|preload/.test(m.text())) console.log('warning', m.text().slice(0, 200)); });
await page.goto(GAME);
await page.waitForFunction(() => typeof MATCH !== 'undefined' && MATCH.state === 'menu', null, { timeout: 300000, polling: 300 });
await page.evaluate((m) => mapEnsure(m), MAP);
await page.evaluate(() => { document.querySelectorAll('body > *:not(canvas)').forEach((e) => { e.style.display = 'none'; }); for (const e of entities) if (e.model) e.model.root.visible = false; VM.root.visible = false; MATCH.state = 'capture'; });
const pts = await page.evaluate(async (MAP) => {
  const H = 420, half = 72;
  camera.position.set(0, H, 0); camera.up.set(0, 0, 1); camera.lookAt(0, 0, 0);
  camera.fov = 2 * Math.atan(half / (H - 3)) * 180 / Math.PI; camera.far = 3000; camera.near = 50; camera.updateProjectionMatrix();
  if (scene.fog) { scene.fog.near = 1e5; scene.fog.far = 1e6; }
  for (const l of csm.lights) l.shadow.needsUpdate = true;
  const wait = async (k) => { const n0 = frameN; while (frameN < n0 + k) await new Promise((r) => setTimeout(r, 30)); };
  await wait(4);
  const D = MAP_DEFS[MAP].efc, W = innerWidth, Hh = innerHeight;
  const pj = (x, z, y) => { const v = new V3(x, y !== undefined ? y : gy0(x, z), z).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * Hh]; };
  const rpx = (r, x, z) => Math.abs(pj(x + r, z)[0] - pj(x, z)[0]);
  return { W, Hh,
    guards: D.guards.map((g) => ({ p: pj(g.x, g.z), r: rpx(g.r, g.x, g.z), n: g.n, elite: g.elite })),
    inserts: D.inserts.map((p) => ({ p: pj(p.x, p.z), yaw: p.yaw })),
    extracts: D.extracts.map((e) => ({ p: pj(e.x, e.z), r: rpx(e.r, e.x, e.z), name: e.name, openAt: e.openAt })),
    containers: D.containers.map((c) => ({ p: pj(c.x, c.z, c.y), table: c.table })),
    zones: (MAP_DEFS[MAP].zones || []).map(([n, x0, x1, z0, z1]) => ({ n, p: pj((x0 + x1) / 2, (z0 + z1) / 2) })), N: pj(0, 68), name: MAP_DEFS[MAP] && (MAPS.find((m) => m.id === MAP) || {}).name };
}, MAP);
await page.screenshot({ path: OUT.replace(/\.png$/, '-raw.png'), timeout: 900000 });
await page.evaluate((P) => {
  const c = document.createElement('canvas'); c.width = P.W * 2; c.height = P.Hh * 2;
  Object.assign(c.style, { position: 'fixed', left: 0, top: 0, width: P.W + 'px', height: P.Hh + 'px', zIndex: 99999, pointerEvents: 'none' });
  document.body.appendChild(c); const g = c.getContext('2d'); g.scale(2, 2);
  g.font = '600 13px system-ui, sans-serif'; g.lineJoin = 'round';
  const label = (t, x, y, col) => { if (x + g.measureText(t).width > P.W - 6) x = Math.max(6, x - g.measureText(t).width - 40); if (y > P.Hh - 6) y = P.Hh - 8; x = Math.max(6, x); g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
  P.zones.forEach((z) => label(z.n, z.p[0] - g.measureText(z.n).width / 2, z.p[1], 'rgba(255,255,255,.8)'));
  const gn = [];
  P.guards.forEach((q, i) => { g.fillStyle = q.elite ? 'rgba(220,40,40,.22)' : 'rgba(255,120,40,.2)'; g.strokeStyle = q.elite ? '#ff4040' : '#ff8a3c'; g.lineWidth = 2.5; g.beginPath(); g.arc(q.p[0], q.p[1], q.r, 0, 6.283); g.fill(); g.stroke(); label(`P${i} ${gn[i] || ''} ×${q.n}`, q.p[0] + q.r + 4, q.p[1] + 4, q.elite ? '#ff6b6b' : '#ffb07a'); });
  P.extracts.forEach((e) => { g.fillStyle = 'rgba(60,220,90,.3)'; g.strokeStyle = '#3cff6a'; g.lineWidth = 3; g.beginPath(); g.arc(e.p[0], e.p[1], Math.max(e.r, 8), 0, 6.283); g.fill(); g.stroke(); label(`EXIT ${e.name}${e.openAt ? ' (opens 10:00)' : ''}`, e.p[0] + 14, e.p[1] + 4, '#7dff9a'); });
  const tc = { weapons: '#ff4d4d', medical: '#5fd0ff', locker: '#ffd84d', bag: '#d9a3ff', crate: '#ffffff' };
  P.containers.forEach((c) => { g.fillStyle = tc[c.table] || '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1.5; g.fillRect(c.p[0] - 4, c.p[1] - 4, 8, 8); g.strokeRect(c.p[0] - 4, c.p[1] - 4, 8, 8); });
  P.inserts.forEach((q, i) => { const [x, y] = q.p; g.fillStyle = '#29a3ff'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 8, y + 7); g.lineTo(x - 8, y + 7); g.closePath(); g.fill(); g.stroke(); label(`I${i}`, x + 10, y - 6, '#8fd0ff'); });
  // north arrow
  g.fillStyle = '#fff'; label('N (+z)', P.N[0] - 22, P.N[1] - 22, '#fff');
  // legend
  const L = [['#29a3ff', '▲ hidden insert (hut)'], ['#3cff6a', '● extract'], ['#ff8a3c', '○ Warden post (×max)'], ['#ff4d4d', '■ weapons crate'], ['#5fd0ff', '■ medical'], ['#ffd84d', '■ locker'], ['#d9a3ff', '■ bag'], ['#ffffff', '■ crate']];
  g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(0, P.Hh - 46, P.W, 46);
  label(String(P.name).toUpperCase() + ' raid layout, top-down', 10, P.Hh - 28, '#fff');
  let lx = 260, row = 0; L.forEach(([c, t]) => { const w = g.measureText(t).width + 22; if (lx + w > P.W) { row++; lx = 10; } label(t, lx, P.Hh - 28 + row * 18, c); lx += w; });
  g.fillStyle = 'rgba(80,80,80,.9)';
}, pts);
await page.screenshot({ path: OUT, timeout: 900000 });
console.log('done', OUT);
const shots = (process.env.SHOTS || '').split(';').filter(Boolean).map((q) => q.split(',').map(Number));
if (shots.length) {
  await page.evaluate(() => { document.querySelectorAll('canvas').forEach((c, i) => { if (i > 0 || c.style.zIndex === '99999') c.remove(); }); });
  await page.setViewportSize({ width: 960, height: 540 });
  if (process.env.PRE) await page.evaluate((code) => { (0, eval)(code); }, process.env.PRE);
  const frames = +(process.env.FRAMES || 4);
  for (const [i, sh] of shots.entries()) {
    await page.evaluate(async ([sh, frames]) => {
      camera.up.set(0, 1, 0); camera.position.set(sh[0], sh[1], sh[2]); camera.lookAt(sh[3], sh[4], sh[5]); camera.fov = 62; camera.near = 0.1; camera.far = 1500; camera.updateProjectionMatrix();
      const n0 = frameN; while (frameN < n0 + frames) await new Promise((r) => setTimeout(r, 30));
    }, [sh, frames]);
    await page.screenshot({ path: OUT.replace(/\.png$/, `-${i + 1}.png`), timeout: 900000 });
    console.log('shot', i + 1);
  }
}
await browser.close();
