// Bake-time only: renders each baked map in LoYa's three.js (aerial with raid markers, and from the spawn) into one contact sheet PNG.
// Usage: node assets/levels/bake/sheet.mjs [out.png] [ids...]   (run from the LoYa root; headless Chromium, audio muted)
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const out = process.argv[2] || '/tmp/baked-sheet.png', ids = process.argv.slice(3).length ? process.argv.slice(3) : ['claudov', 'khamsin', 'simoun'];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const server = createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/__sheet.html') return res.writeHead(200, { 'content-type': 'text/html' }).end(PAGE);
  fs.readFile(path.join(process.cwd(), path.normalize(p)), (err, body) => (err ? res.writeHead(404).end() : res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }).end(body)));
}).listen(0);
const PAGE = `<!doctype html><script type="importmap">{ "imports": { "three": "./vendor/three/three.module.js", "three/addons/": "./vendor/three/addons/" } }</script>
<script type="module">
import * as THREE from 'three';
import { loadBakedLevel } from './src/level-baked.js';
window.sheet = async (ids, W, H) => {
  const big = document.createElement('canvas'); big.width = W * 2; big.height = H * ids.length;
  const g = big.getContext('2d'), r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setSize(W, H); r.setPixelRatio(1);
  const stats = [];
  for (const [row, id] of ids.entries()) {
    const t0 = performance.now(), L = await loadBakedLevel(id, 1, { night: false }), t1 = performance.now();
    const scene = new THREE.Scene(); scene.add(L.group);
    scene.background = new THREE.Color(L.fog.colour);
    const dot = (x, y, z, c, s = 0.9) => { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), new THREE.MeshBasicMaterial({ color: c, fog: false })); m.position.set(x, y, z); scene.add(m); return m; };
    const marks = [dot(L.spawn.x, (L.spawn.y || 0) + 1, L.spawn.z, 0x2a8cff, 1.4), ...L.extracts.map((e) => dot(e.x, (e.y || 0) + 1, e.z, 0x3cff6a, 1.6)),
      ...L.enemies.map((e) => dot(e.x, (e.y ?? L.groundAt(e.x, e.z)) + 1, e.z, e.kind === 'marksman' ? 0xff00ff : e.kind === 'shield' ? 0xffffff : e.kind === 'officer' ? 0xffa000 : 0xff2020)),
      ...L.loot.map((l) => dot(l.x, (l.y || 0) + 0.6, l.z, 0xffe040, 0.6))];
    const cam = new THREE.PerspectiveCamera(50, W / H, 0.1, 3000), h = L.half;
    cam.position.set(-h * 0.95, h * 1.05, h * 1.15); cam.lookAt(0, 0, 0);
    scene.fog = null; r.render(scene, cam); g.drawImage(r.domElement, 0, row * H);
    marks.forEach((m) => scene.remove(m));
    scene.fog = new THREE.Fog(L.fog.colour, L.fog.near, L.fog.far);
    const s = L.spawn, eye = (s.y || L.groundAt(s.x, s.z)) + 1.65;
    const fp = new THREE.PerspectiveCamera(70, W / H, 0.05, 1000); fp.position.set(s.x, eye, s.z); fp.rotation.set(0, s.yaw, 0, 'YXZ');
    r.render(scene, fp); g.drawImage(r.domElement, W, row * H);
    g.font = '600 18px system-ui'; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 4;
    const label = L.name + ' (' + id + '): ' + L.boxes.length + ' boxes, ' + L.enemies.length + ' enemies, ' + L.loot.length + ' loot, ' + L.extracts.length + ' extracts';
    g.strokeText(label, 10, row * H + 26); g.fillText(label, 10, row * H + 26);
    g.strokeText('from the spawn', W + 10, row * H + 26); g.fillText('from the spawn', W + 10, row * H + 26);
    stats.push({ id, loadMs: Math.round(t1 - t0), calls: r.info.render.calls, tris: r.info.render.triangles });
  }
  return { url: big.toDataURL('image/png'), stats };
};
window.ready = true;
</script>`;
const browser = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
await page.goto(`http://localhost:${server.address().port}/__sheet.html`);
await page.waitForFunction(() => window.ready);
const res = await page.evaluate(([i, w, h]) => window.sheet(i, w, h), [ids, 640, 400]);
fs.writeFileSync(out, Buffer.from(res.url.split(',')[1], 'base64'));
console.log(out, JSON.stringify(res.stats));
if (errors.length) console.log(errors.slice(0, 10).join('\n'));
await browser.close();
server.close();
