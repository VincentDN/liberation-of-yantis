// Contact sheet of rebel and Warden looks in the Outfits studio (S29 heads, S49 Empire set): head close-ups and full bodies, one row per look.
// LOOKS=r1,r2,face,assault,... VIEWS=face,head,... node tools/dev/efc/loya-look-sheet.mjs out.png  (rN = rebel default look, face = bare head,
// w:mila = one of the band's women as she looks with the switch on (93n), townN = townsperson N of EFC_TOWN.looks (99e), r1+hat=hood-olive+shirt=denim = that look with those pieces changed, else a SKINS id)
// Headless and muted. Needs a built dist/ and Pillow for the sheet.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { openGame, launchEfcBrowser } from './harness.mjs';

const out = process.argv[2] || 'loya-look-sheet.png';
const looks = (process.env.LOOKS || 'face,r1,r2,r3,assault,sentry,smg,harbour').split(',');
// name, target, azimuth (0 = in front of him), distance, fov
const VIEWS_ALL = [['face', 'eyes', 0, 0.36, 30], ['head', 'head', 0, 0.62, 34], ['head34', 'head', 0.7, 0.62, 34], ['profile', 'head', 1.57, 0.62, 34],
  ['bust', 'bust', 0.45, 1.25, 40], ['body', 'body', 0.4, 2.8, 40], ['back', 'body', 3.14, 2.8, 40]];
// VIEWS=face,head34 picks views (default: all but the face close-up)
const VIEWS = VIEWS_ALL.filter(([n]) => (process.env.VIEWS ? process.env.VIEWS.split(',').includes(n) : n !== 'face'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'loya-sheet-'));
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 700, h: 760, noMap: true, settings: { quality: 'high' } });
page.setDefaultTimeout(240000);
try {
  // the engine's Outfits studio predates the reload pose (06b reads model.magParts): give its preview soldiers an empty list
  await page.evaluate(() => { const f = skinPvBuild; skinPvBuild = (s) => Object.assign(f(s), { magParts: [] }); uiOpen('skins', ['main']); });
  await page.waitForFunction(() => SKV.W > 0 && !SKV.dirty && !SKV.fail && EFC_LOYA_HEAD.ready && EFC_TWOMEN.ready && EFC_TMEN.ready, null, { polling: 500 });
  const box = await page.evaluate(() => {
    GPUX.halt = true;
    const f = skinLivePose;
    skinLivePose = (M, key, d) => { const e = skinLiveEnt(M, key); e.arms.adsW = 0; f(M, key, d, false); };
    const r = $('skView').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height };
  });
  const rows = [];
  for (const L of looks) {
    const sk = await page.evaluate((L) => {
      const D = EFC_LOYA_COSMETICS.defaults;
      if (L === 'face') return efcLoyaSkinId(Object.assign({}, D.r1, { neck: 'gaiter-olive', hat: 'none', bandana: 'none' }));
      if (/^town\d+$/.test(L)) { const W = EFC_TOWN.looks[+L.slice(4)]; return efcPersonSkin(W, W.who); }
      if (L.startsWith('w:')) { const on = efcBandOn; efcBandOn = () => true; try { return efcLoyaSkinId(efcLoyaLookFor({ id: L.slice(2) })); } finally { efcBandOn = on; } }
      if (D[L]) return efcLoyaSkinId(D[L]);
      if (L.includes('+')) { const [r, ...e] = L.split('+'); return efcLoyaSkinId(Object.assign({}, D[r], Object.fromEntries(e.map((x) => x.split('='))))); }
      return L;
    }, L);
    await page.evaluate((sk) => { skinView(sk); SKV.a = 0; for (let i = 0; i < 60; i++) { SKV.acc = 1 / 30; skinLiveDraw(); } }, sk);
    const files = [];
    for (const [nm, tgt, az, dist, fov] of VIEWS) {
      await page.evaluate(([tgt, az, dist, fov]) => {
        vwCamPlace = (cam) => {
          const B = skinLiveModel(SKV.view).bones, t = new THREE.Vector3();
          if (tgt === 'eyes') t.copy(B[SB.HEA].position).add(new THREE.Vector3(0, -0.035, 0));
          else if (tgt === 'head') t.copy(B[SB.HEA].position).add(new THREE.Vector3(0, 0.02, 0));
          else if (tgt === 'bust') t.copy(B[SB.CHE].position).add(new THREE.Vector3(0, 0.12, 0));
          else t.set(B[SB.PEL].position.x, 0.92, B[SB.PEL].position.z);
          cam.position.set(t.x + Math.sin(az) * dist, t.y + dist * 0.08, t.z - Math.cos(az) * dist); cam.up.set(0, 1, 0); cam.lookAt(t); cam.fov = fov; cam.updateProjectionMatrix();
        };
        SKV.acc = 0; skinLiveDraw();
      }, [tgt, az, dist, fov]);
      const f = path.join(tmp, `${L}-${nm}.png`); await page.screenshot({ path: f, clip: box }); files.push(f);
    }
    rows.push([L, ...files]);
    console.log('look', L, sk);
  }
  execFileSync('python3', ['-c', `
import sys, json
from PIL import Image, ImageDraw
rows = json.loads(sys.argv[2]); H = 330
ims = [[Image.open(f).convert('RGB') for f in r[1:]] for r in rows]
W = int(ims[0][0].size[0] * H / ims[0][0].size[1])
o = Image.new('RGB', (W * len(ims[0]), H * len(ims)), (20, 20, 20))
for j, r in enumerate(ims):
  for i, im in enumerate(r):
    o.paste(im.resize((W, H)), (i * W, j * H))
  ImageDraw.Draw(o).text((6, j * H + 6), rows[j][0], fill=(255, 255, 255))
o.save(sys.argv[1])`, out, JSON.stringify(rows)]);
  if (errors.length) console.log(errors.join('\n'));
  console.log('sheet', out);
} finally {
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}
