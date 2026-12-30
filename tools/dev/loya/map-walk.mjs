// Contact sheets of a whole map from a soldier's eyes: spots spread evenly over everything he can walk on (rooms, roofs, stairs), two or more
// looks each, no soldiers, no gun, no interface. Every picture is numbered; spots.json says where it stood, so a fault can be found again.
// node tools/dev/loya/map-walk.mjs <map> <out folder>    env: N=36 (spots) LOOKS=2 PART=0/3 (every third spot) TIME=dawn|dusk|night WEATHER=rain|fog
//   VIEWS='x,y,z,lx,ly,lz[,fov];...' (own views instead)  W=640 H=360 COLS=3 ROWS=3  PRE=code before the map loads  POST=code after
import { mkdirSync, writeFileSync } from 'node:fs';
import { openGame, launchEfcBrowser } from '../efc/harness.mjs';
const E = process.env, map = process.argv[2], dir = process.argv[3] || '/tmp/walk', W = +(E.W || 640), H = +(E.H || 360), COLS = +(E.COLS || 3), ROWS = +(E.ROWS || 3), tag = E.TAG || [E.TIME, E.WEATHER].filter(Boolean).join('-') || 'day';
const [part, of] = (E.PART || '0/1').split('/').map(Number), views = E.VIEWS ? E.VIEWS.split(';').map((v) => v.split(',').map(Number)) : null;
const browser = await launchEfcBrowser(['--mute-audio']);
try {
  const { page, errors } = await openGame({ browser, noMap: true, w: W, h: H, settings: { map, mode: 'raid', quality: E.QUALITY || 'high', dynres: false, eco: false } });
  const spots = await page.evaluate(async ([map, time, weather, N, LOOKS, part, of, views, pre, post]) => {
    window.requestAnimationFrame = () => 1; Math.random = efcRng(12345); EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; if (pre) (0, eval)(pre);
    const op = { id: 'walk', region: 'kastro', seed: 11, time, night: time === 'night', weather, response: 0, op: 'depot', level: 'compound', map, strength: 60, men: 60, force: 1, news: [], rebel: { id: 'player', name: 'Lead', level: 5, perks: {} }, allies: [] };
    efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = map; await mapEnsure(map);
    startMatch({}); for (let i = 0; i < 45; i++) matchTick(1 / 30, false); // (loose things come to rest)
    for (const e of entities) { e.off = true; if (e.model) e.model.root.visible = false; } vmScene.visible = false;
    document.querySelectorAll('body > *:not(canvas)').forEach((e) => { e.style.display = 'none'; });
    if (post) (0, eval)(post);
    let L = [];
    if (views) L = views.map((v) => ({ p: v.slice(0, 3), look: v.slice(3, 6), fov: v[6] || 75 }));
    else {
      const n = NAV.nx.length, d = new Float32Array(n).fill(1e9), pick = []; let k = 0; // farthest point first, a floor counts for more than a step
      for (let i = 0; i < N; i++) { pick.push(k); let b = -1, bd = -1; for (let j = 0; j < n; j++) { const q = Math.hypot(NAV.nx[j] - NAV.nx[k], (NAV.ny[j] - NAV.ny[k]) * 3, NAV.nz[j] - NAV.nz[k]); if (q < d[j]) d[j] = q; if (d[j] > bd) { bd = d[j]; b = j; } } k = b; }
      pick.sort((a, b) => Math.round(NAV.nz[a] / 12) - Math.round(NAV.nz[b] / 12) || NAV.nx[a] - NAV.nx[b]);
      pick.forEach((j, i) => {
        if (i % of !== part) return; const x = NAV.nx[j], y = NAV.ny[j] + 1.65, z = NAV.nz[j]; let best = 0, bl = -1; const len = (a) => { const h = rayWorld(x, y, z, Math.sin(a), 0, Math.cos(a), 30, 2); return h ? h.t : 30; };
        for (let a = 0; a < 16; a++) { const v = Math.min(14, len(a * Math.PI / 8)) + Math.min(6, len((a + 1) * Math.PI / 8)) + Math.min(6, len((a + 15) * Math.PI / 8)); if (v > bl) { bl = v; best = a * Math.PI / 8; } }
        for (let q = 0; q < LOOKS; q++) { const a = best + q * 2 * Math.PI / LOOKS; L.push({ i: i * LOOKS + q, p: [x, y, z], look: [x + Math.sin(a) * 5, y - 0.5, z + Math.cos(a) * 5], fov: 85 }); }
      });
    }
    window.WALK = L; return L.map((v, i) => ({ i: v.i ?? i, p: v.p.map((q) => +q.toFixed(1)), look: v.look.map((q) => +q.toFixed(1)) }));
  }, [map, E.TIME || '', E.WEATHER || 'clear', +(E.N || 36), +(E.LOOKS || 2), part, of, views, E.PRE, E.POST]);
  mkdirSync(dir, { recursive: true }); writeFileSync(`${dir}/${map}-${tag}-${part}.json`, JSON.stringify(spots));
  for (let s = 0; s * COLS * ROWS < spots.length; s++) {
    const url = await page.evaluate(async ([s, COLS, ROWS, W, H]) => {
      const c = document.createElement('canvas'); c.width = W * COLS; c.height = H * ROWS; const g = c.getContext('2d');
      for (let k = 0; k < COLS * ROWS; k++) {
        const v = WALK[s * COLS * ROWS + k]; if (!v) break;
        PL.ent.health = 100; camera.position.set(...v.p); camera.fov = v.fov; camera.updateProjectionMatrix(); camera.lookAt(new V3(...v.look)); camera.updateMatrixWorld();
        for (let i = 0; i < 2; i++) { waterUpdate(1); updateMapDetail(); updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderFrame(1 / 30); }
        g.drawImage(renderer.domElement, (k % COLS) * W, Math.floor(k / COLS) * H, W, H); g.font = 'bold 22px sans-serif'; g.fillStyle = '#000'; const t = `${v.i ?? s * COLS * ROWS + k}  ${v.p.map((q) => q.toFixed(0)).join(',')}`, x = (k % COLS) * W + 8, y = Math.floor(k / COLS) * H + 24; g.fillText(t, x + 1, y + 1); g.fillStyle = '#ff0'; g.fillText(t, x, y);
      }
      return c.toDataURL('image/jpeg', 0.85);
    }, [s, COLS, ROWS, W, H]);
    const f = `${dir}/${map}-${tag}-${part}-${s}.jpg`; writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log(f);
  }
  if (errors.length) console.log(errors.slice(0, 5));
} finally { await browser.close(); }
