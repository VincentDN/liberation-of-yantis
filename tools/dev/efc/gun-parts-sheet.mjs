// Contact sheet of a moddable gun: the factory gun, then one side view per part (its own mesh fitted alone), or named builds
// (with rail places too: red.vgrip.at_ob2uf1, 18h).
// EFC_TEST_URL=http://127.0.0.1:8000/index.html node tools/dev/efc/gun-parts-sheet.mjs <gun,...> <out dir> [--left] [--build=part.part,part.part]
import fs from 'node:fs';
import path from 'node:path';
import { openGame } from './harness.mjs';

const args = process.argv.slice(2), flags = args.filter((a) => a.startsWith('--')), [guns = 'm4', out = '.'] = args.filter((a) => !a.startsWith('--'));
const builds = flags.find((f) => f.startsWith('--build='))?.slice(8).split(','), left = flags.includes('--left');
fs.mkdirSync(out, { recursive: true });
const { browser, page, errors } = await openGame({ w: 640, h: 360, noMap: true });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; efcLazyStart('sheet'); });
  await page.waitForFunction(() => EFC_LAZY.ready, null, { timeout: 60000, polling: 200 });
  for (const gun of guns.split(',')) {
    const url = await page.evaluate(([gun, builds, left]) => {
      const item = { id: 'w_' + gun, n: 1 };
      const keys = builds ? builds.map((b) => b.split('.')) : [[], ...efcCall('weaponmods:parts').filter((d) => efcCall('weaponmods:fit', item, d.id)).map((d) => [d.part.key])];
      const W = 640, H = 300, cols = 3, sheet = document.createElement('canvas'), x = sheet.getContext('2d');
      sheet.width = W * cols; sheet.height = H * Math.ceil(keys.length / cols);
      const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.setClearColor(0x8c9094);
      r.toneMapping = THREE.ACESFilmicToneMapping; r.outputEncoding = THREE.sRGBEncoding;
      const sc = new THREE.Scene(), sun = new THREE.DirectionalLight(0xfff4e6, 2.4), fill = new THREE.DirectionalLight(0xcfd8ff, 0.9), s = left ? -1 : 1;
      sun.position.set(2 * s, 3, 1.2); fill.position.set(s, -0.5, -2); sc.add(sun, fill, new THREE.HemisphereLight(0xdfe6ee, 0x4a4640, 1.2));
      keys.forEach((att, i) => {
        const def = weaponDefByKey(gun + (att.length ? '~' + att.join('.') : '')), info = buildGunModel(def.key); sc.add(info.group);
        const cam = new THREE.OrthographicCamera(-0.64, 0.64, 0.3, -0.3, 0.01, 10), z = gun === 'm4' ? -0.09 : gun === 'sks' ? -0.18 : gun === 'sak21' ? -0.08 : 0;
        cam.position.set(2 * s, 0.35, z); cam.lookAt(0, gun === 'rpk' ? 0.03 : 0, z); r.render(sc, cam);
        const X = (i % cols) * W, Y = Math.floor(i / cols) * H; x.drawImage(r.domElement, X, Y, W, H);
        x.fillStyle = '#111'; x.font = '18px sans-serif';
        x.fillText((att.map((a) => EFC_MOD_PARTS['part_' + a]?.name || ATT[a]?.name || a).join(' + ') || WEAPONS[gun].name) + '  ' + def.mag + ' rds', X + 10, Y + 22);
        sc.remove(info.group);
      });
      r.dispose();
      return sheet.toDataURL('image/png');
    }, [gun, builds, left]);
    const f = path.join(out, gun + (builds ? '-builds' : '-parts') + (left ? '-left' : '') + '.png');
    fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log(f);
  }
  if (errors.length) console.log(errors.join('\n'));
} finally { await browser.close(); }
