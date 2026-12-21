// Mosin-Nagant pictures (src/efc/18i-efc-loya-mosin.js), headless on the range: side views (bolt closed, open, clip), then hip, aim,
// frames of the bolt cycle and of the clip reload. Needs python3 build.py; serves dist/ itself.
// node tools/dev/efc/mosin-shots.mjs out.png [side|fps|all]
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { REPO } from './harness.mjs';

const [out = '/tmp/mosin.png', what = 'all'] = process.argv.slice(2), W = 960, H = 540;
const PORT = 8000 + Math.floor(Math.random() * 900);
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(REPO, 'dist'), stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
process.env.EFC_TEST_URL = `http://127.0.0.1:${PORT}/index.html`;
const { openGame } = await import('./harness.mjs');
const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w: W, h: H, keepCsp: true, settings: { map: 'claudov', mode: 'raid', quality: 'medium', efcLens: false, efcBodycam: false } });
const tiles = [];
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && MATCH.state === 'playing' && ['ready', 'failed'].includes(EFC_MOSIN.state), null, { timeout: 400000, polling: 500 });
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; for (const e of entities) if (!e.isPlayer) e.off = true; for (let k = 0; k < 20; k++) matchTick(1 / 30, false); });
  if (what !== 'fps') for (const [label, turn, pull, clip, view] of [['bolt closed', 0, 0, 0, 1], ['bolt open, clip over the receiver', 1.2, 0.092, 1, 1], ['left side', 0, 0, 0, -1]]) {
    tiles.push([label, await page.evaluate(([turn, pull, clip, view]) => {
      const i = buildGunModel('mosin'), sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xdfe6ee, 0x4a4640, 1.1));
      const sun = new THREE.DirectionalLight(0xfff4e6, 2.2); sun.position.set(2 * view, 3, 1.2); sc.add(sun); sc.environment = vmScene.environment; sc.add(i.group);
      if (i.bolt) { i.bolt.rotation.z = turn; i.bolt.position.z += pull; } i.mag.visible = !!clip;
      const dot = (p, c) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.005), new THREE.MeshBasicMaterial({ color: c, depthTest: false })); s.position.copy(p); s.renderOrder = 9; sc.add(s); };
      for (const p of [i.gripR, i.gripL, i.muzzle.position, i.eject.position, new V3(...i.trigDef.at)]) dot(p, 0xff00ff);
      dot(new V3(0, i.sightY, i.adsZ), 0x00ffff); for (const s of [...i.gripDef.R, ...i.gripDef.L]) { const b = new THREE.Mesh(new THREE.BoxGeometry(s.h[0] * 2, s.h[1] * 2, s.h[2] * 2), new THREE.MeshBasicMaterial({ color: 0x00ff00, wireframe: true, depthTest: false })); b.position.set(...s.c); b.rotation.x = s.rx || 0; sc.add(b); }
      const half = 0.36, cam = new THREE.OrthographicCamera(-half * 16 / 9, half * 16 / 9, half, -half, 0.01, 10); cam.position.set(2 * view, 0.6, -0.28); cam.lookAt(0, 0, -0.28);
      const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(960, 540); r.setClearColor(0x8c9094, 1); r.toneMapping = THREE.ACESFilmicToneMapping; r.outputEncoding = THREE.sRGBEncoding; r.render(sc, cam);
      const u = r.domElement.toDataURL('image/png'); r.dispose(); return u;
    }, [turn, pull, clip, view])]);
  }
  if (what !== 'side') {
    const shoot = (label, ads, act, dur, t, data = {}) => page.evaluate(([ads, act, dur, t, data]) => {
      if (!curW() || curW().def.id !== 'mosin') { PL.ent.pos.set(0, 0, 14); PL.yaw = Math.PI; PL.pitch = 0; efcRangeTake('mosin'); for (let i = 0; i < 40; i++) matchTick(1 / 30, false); }
      const s = { ads: !!ads, sprint: false, speed: 0, grounded: true, crouch: false, empty: false, lat: 0, fwd: 0, fire: false, wall: 0, slide: 0 };
      VM.action = null; for (let i = 0; i < 90; i++) { VM.ads = ads; updateViewmodel(1 / 60, s); }
      if (act) { for (const [n, d] of act) { vmStartAction(n, d, { ...data }); const end = n === act[act.length - 1][0] ? t : d; for (let i = 0; i < end * 60; i++) { VM.ads = ads; updateViewmodel(1 / 60, s); } } }
      renderer.info.reset(); renderer.info.render.frame++; renderFrame(0); return renderer.domElement.toDataURL('image/png');
    }, [ads, act, dur, t, data]).then((u) => tiles.push([label, u]));
    await shoot('hip', 0); await shoot('aim', 1);
    for (const t of [0.24, 0.4, 0.6, 0.8]) await shoot('bolt ' + t + ' s', 0, [['bolt', 0.93]], 0, t);
    await shoot('reload start', 0, [['shellStart', 0.32]], 0, 0.3, { empty: true });
    for (const t of [0.4, 0.8, 1.05, 1.35]) await shoot('clip ' + t + ' s', 0, [['shellStart', 0.32], ['clip', 1.55]], 0, t, { empty: true });
    for (const t of [0.25, 0.45]) await shoot('round ' + t + ' s', 0, [['shellStart', 0.32], ['shell', 0.62]], 0, t);
    await shoot('reload end', 0, [['shellStart', 0.32], ['clip', 1.55], ['shellEnd', 0.3]], 0, 0.15, { empty: true });
  }
  const url = await page.evaluate(async (tiles) => {
    const cols = Math.min(3, tiles.length), tw = 640, th = 360, L = 22, cv = document.createElement('canvas'); cv.width = tw * cols; cv.height = (th + L) * Math.ceil(tiles.length / cols);
    const g = cv.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
    for (const [i, [label, u]] of tiles.entries()) { const im = new Image(); im.src = u; await im.decode(); const x = (i % cols) * tw, y = Math.floor(i / cols) * (th + L); g.drawImage(im, x, y + L, tw, th); g.fillStyle = '#e5e9e8'; g.font = '14px system-ui'; g.fillText(label, x + 6, y + 16); }
    return cv.toDataURL('image/png');
  }, tiles);
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); console.log(out, await page.evaluate(() => EFC_MOSIN.state)); if (errors.length) console.log(errors.join('\n'));
} finally { await browser.close(); srv.kill(); }
