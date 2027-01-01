// V3 (Vincent, 14 Dec 2026): iron-sight check on every gun, as the game draws it. For each gun: settle full aim at 1920x1080, then
//   shot: where the bullet's line meets the screen (efcAimDir, the function ctlShoot uses), in px from the screen centre;
//   rear, post: where the sight table's rear centre and front post tip (EFC_SIGHT_CAL) are drawn, in px from the centre;
//   mesh: the depth picture agrees with the table: the post tip is really there, with nothing in front of it and open air above it.
// sight-calibrate.mjs measures and solves; this one only judges, so a sight solved on the wrong part (a wing, a hood, a hole below the
// aperture) fails here.
// Usage: node tools/dev/efc/sight-check.mjs [ids comma-separated|all|optics] [--jobs=3] [--tiles=<dir>] [--json=<file>]
//   optics (U13): every sight that fits every gun of the range, in the middle and at both ends of its rail, and the guns with a scope of their own; --part=1/3 takes a third.
//   --tiles: one zoomed picture of the aimed sight per gun (red cross: screen centre, green ring: the shot). Exit code 1 on a failure.
//   --read='{"pp19":{"rear":[..],"post":[..],"eye":300}}': try EFC_SIGHT_READ entries (18f) on a build that does not have them yet.
//   EFC_TEST_URL=https://vincentdn.github.io/liberation-of-yantis/beta/ checks the deployed site, the only build that has the PP-19-01.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { REPO } from './harness.mjs';

const args = process.argv.slice(2), opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const want = args.find((a) => !a.startsWith('--')) || 'all', shard = opt('shard'), tiles = opt('tiles'), json = opt('json'), read = opt('read'), part = (opt('part') || '1/1').split('/').map(Number);
const MAX = 1; // px at 1080p

if (!shard) { // one browser per shard, side by side
  const jobs = Math.max(1, Number(opt('jobs') || 3)), rows = [];
  const codes = await Promise.all(Array.from({ length: jobs }, (_, i) => new Promise((res) => {
    const p = spawn(process.execPath, [fileURLToPath(import.meta.url), want, `--shard=${i}/${jobs}`, `--part=${part.join('/')}`, ...(tiles ? [`--tiles=${tiles}`] : []), ...(read ? [`--read=${read}`] : [])], { stdio: ['ignore', 'pipe', 'inherit'] });
    let buf = ''; p.stdout.on('data', (d) => { buf += d; }); p.on('close', (c) => { for (const l of buf.split('\n')) if (l.startsWith('{')) rows.push(JSON.parse(l)); else if (l) console.log(l); res(c); });
  })));
  rows.sort((a, b) => a.n - b.n);
  for (const r of rows) console.log(`${r.id.padEnd(23)} ${r.sight.padEnd(6)} shot ${JSON.stringify(r.shot).padEnd(12)}${r.rear ? ` rear ${JSON.stringify(r.rear)} post ${JSON.stringify(r.post)} ${r.swing ? ` moving ${r.moving} (gun swings ${r.swing})` : ''}` : r.post ? ` mark ${JSON.stringify(r.post)}${r.swing ? ` moving ${r.moving} (gun swings ${r.swing})` : ''}` : ''}  ${r.bad.length ? 'FAIL ' + r.bad.join('; ') : 'ok'}`);
  if (json) fs.writeFileSync(json, JSON.stringify(rows, null, 1));
  const bad = rows.filter((r) => r.bad.length).length;
  console.log(`${rows.length} guns, ${bad} failed`);
  process.exit(bad || !rows.length || codes.some((c) => c) ? 1 : 0);
}

const [si, sn] = shard.split('/').map(Number);
let srv = null;
if (!process.env.EFC_TEST_URL) {
  const PORT = 8000 + si * 300 + Math.floor(Math.random() * 290);
  srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(REPO, 'dist'), stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  process.env.EFC_TEST_URL = `http://127.0.0.1:${PORT}/index.html`;
}
const { openGame } = await import('./harness.mjs');
const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w: 1920, h: 1080, keepCsp: true, settings: { map: 'claudov', mode: 'raid', quality: 'medium', efcLens: false } });
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && MATCH.state === 'playing'
    && Object.keys(EFC_GLBGUNS).every((id) => ['ready', 'failed'].includes(EFC_GLBGUN.state[id])) && EFC_PP19.state !== 'loading' && EFC_RPKC_GLB.state !== 'loading', null, { timeout: 400000, polling: 300 });
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0; Settings.efcLens = false; Settings.efcBodycam = false; /* its breathing turns the whole picture a little */ for (let k = 0; k < 30; k++) matchTick(1 / 30, false);
    for (const e of entities) if (!e.isPlayer) e.off = true;
    window.__sc = {
      rt: new THREE.WebGLRenderTarget(innerWidth, innerHeight), dmat: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }),
      settle(n = 150) { const st = { ads: true, sprint: false, speed: 0, grounded: true, crouch: false, empty: false, lat: 0, fwd: 0, fire: false, wall: 0, slide: 0 }; for (let i = 0; i < n; i++) { VM.ads = 1; VM.breath = 0; updateViewmodel(1 / 60, st); } },
      px(p) { VM.cur.group.updateWorldMatrix(true, false); vmCamera.updateMatrixWorld(); const v = VM.cur.group.localToWorld(new THREE.Vector3(...p)); const d = -v.clone().applyMatrix4(vmCamera.matrixWorldInverse).z; v.project(vmCamera); return [v.x * innerWidth / 2, -v.y * innerHeight / 2, d]; },
      depth(R) { // view distance (m) in a (2R)^2 window round the centre, 0 = nothing; hands hidden
        const W = innerWidth, H = innerHeight, cam = vmCamera, wv = VM.watch.visible, fv = VM.flash.visible;
        setArmVisible(VM.arms.L, false); setArmVisible(VM.arms.R, false); VM.watch.visible = VM.flash.visible = false;
        const ov = vmScene.overrideMaterial, bg = vmScene.background, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
        vmScene.overrideMaterial = this.dmat; vmScene.background = null; renderer.info.render.frame++;
        const glass = []; vmScene.traverse((o) => { if (o.isMesh && o.visible && [].concat(o.material).every((m) => m.transparent)) { glass.push(o); o.visible = false; } }); // glass and reticles do not block
        renderer.setRenderTarget(this.rt); renderer.setClearColor(0xffffff, 1); renderer.clear(); renderer.render(vmScene, cam);
        const n = 2 * R, buf = new Uint8Array(n * n * 4), out = new Float32Array(n * n); renderer.readRenderTargetPixels(this.rt, W / 2 - R, H / 2 - R, n, n, buf);
        renderer.setRenderTarget(null); renderer.setClearColor(cc, ca); vmScene.overrideMaterial = ov; vmScene.background = bg; glass.forEach((o) => { o.visible = true; });
        setArmVisible(VM.arms.L, true); setArmVisible(VM.arms.R, true); VM.watch.visible = wv; VM.flash.visible = fv;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = ((n - 1 - y) * n + x) * 4, d = (buf[o] / 16777216 + buf[o + 1] / 65536 + buf[o + 2] / 256 + buf[o + 3]) / 256 * 255 / 255; out[y * n + x] = d > 0.99999 ? 0 : cam.near * cam.far / (cam.far - (cam.far - cam.near) * Math.min(1, d * 256 / 255 * 255 / 256)); }
        return (x, y) => out[Math.min(n - 1, Math.max(0, Math.floor(y + R))) * n + Math.min(n - 1, Math.max(0, Math.floor(x + R)))];
      },
      tile(R, k) { // the drawn picture, world hidden, zoomed k times
        const hide = scene.children.filter((o) => o.visible && !o.isLight), bg = scene.background; hide.forEach((o) => { o.visible = false; }); scene.background = new THREE.Color(0xd8dadc);
        renderer.info.reset(); renderer.info.render.frame++; renderFrame(0);
        const c = document.createElement('canvas'); c.width = c.height = 2 * R * k; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
        g.drawImage(renderer.domElement, innerWidth / 2 - R, innerHeight / 2 - R, 2 * R, 2 * R, 0, 0, c.width, c.height);
        hide.forEach((o) => { o.visible = true; }); scene.background = bg; return [c, g];
      },
    };
  });
  if (read) await page.evaluate((o) => { for (const k in o) EFC_SIGHT_CAL[k] = efcSightSolve(o[k]); }, JSON.parse(read));
  const all = await page.evaluate(() => Object.keys(WEAPONS).filter((k) => WEAPONS[k].model && GUN_MODELS[WEAPONS[k].model] && k !== 'ak47engine').concat(['ak47~ak_b33', 'ak47~ak_dtk1.ak_railhg', 'ak47~ak_carbine', 'sks~sks_short', 'rpk~rpk_short', 'rpk~rpk_rail', 'ak47~ak_rpk', 'ak47~ak_draco', 'ak47~ak_15k',  'm4~m4_quad', 'spear~red', 'ak47~ak_long', 'ak47~ak_b33.ak_tube'])); // and the AK with parts: irons under a rail, another muzzle, a red dot
  const optics = want !== 'optics' ? [] : await page.evaluate(() => EFC_LOYA_MOD_GUNS.filter((g) => WEAPONS[g] && GUN_MODELS[WEAPONS[g].model]).flatMap((g) => {
    const fit = efcCall('weaponmods:parts').filter((d) => efcCall('weaponmods:fit', { id: 'w_' + g, n: 1 }, d.id)).map((d) => d.part.key), out = [];
    for (const k of fit.filter((k) => ATT[k].slot === 'optic')) {
      out.push(weaponDef(g, [k]).key);
      for (const mm of (Object.hasOwn(EFC_RAILS, g) && efcRailTravel(g, 'optic', [k])) || []) if (mm) out.push(efcRailDef(weaponDef(g, [k]), { optic: mm }).key); // both ends of the rail
    }
    return out;
  }).concat(Object.keys(WEAPONS).filter((k) => WEAPONS[k].scope)));
  const ids = (want === 'all' ? all : want === 'optics' ? optics.filter((_, i) => i % part[1] === part[0] - 1) : want.split(',')).map((id, n) => ({ id, n })).filter((o) => o.n % sn === si);
  if (tiles) fs.mkdirSync(tiles, { recursive: true });
  for (const { id, n } of ids) {
    const r = await page.evaluate(([id, wantTile, MAX]) => {
      const C = window.__sc, def = weaponDefByKey(id), bad = [], rd = (v) => Math.round(v * 10) / 10;
      PL.ent.pos.set(0, 0, 14); PL.ent.vel.set(0, 0, 0); PL.yaw = Math.PI; PL.pitch = 0;
      vmEquip(def); PL.ads = 1; vmCamera.fov = vmFovAt(VM.fovHip, 1); vmCamera.updateProjectionMatrix(); VM.lower = VM.lowerTarget = 0; for (const k of Object.keys(VM.rec)) VM.rec[k] = 0; C.settle();
      const m = VM.cur, cal = m.efcCal, scope = !!def.scope || !!m.vmFov, optic = scope || !!m.dot || !!m.efcReticle;
      camera.updateMatrixWorld(); const f = camFwd(new THREE.Vector3()), c0 = f.clone(); efcAimDir(f, 1);
      const v = camera.position.clone().add(f).project(camera), v0 = camera.position.clone().add(c0).project(camera);
      const shot = [rd((v.x - v0.x) * innerWidth / 2), rd(-(v.y - v0.y) * innerHeight / 2)];
      const out = { id, name: def.name, sight: scope ? 'scope' : optic ? 'optic' : cal ? 'irons' : 'none', shot, bad };
      const aim = [v0.x * innerWidth / 2, -v0.y * innerHeight / 2]; // the bodycam's breathing turns the picture, not the aim (62b): measured from the aim
      if (Math.hypot(...shot) > MAX) bad.push('shot off the centre');
      if (cal) {
        const from = (q) => [q[0] - aim[0], q[1] - aim[1], q[2]], b0 = C.px(cal.post.toArray()), a = from(C.px(cal.rear.toArray())), b = from(b0), D = C.depth(120);
        out.rear = [rd(a[0]), rd(a[1])]; out.post = [rd(b[0]), rd(b[1])];
        if (Math.hypot(a[0], a[1]) > 1.5) bad.push('rear off the centre');
        if (Math.hypot(b[0], b[1]) > MAX) bad.push('post off the centre');
        const at = [0, -1, 1].map((i) => D(b0[0] + i, b0[1] + 2.5)).find((d) => d && Math.abs(d - b0[2]) < 0.03) || D(b0[0], b0[1] + 2.5), /* a needle post is under a pixel wide at its tip */ up = cal.bead ? 0 : D(b0[0], b0[1] - 2.5); out.depth = [at, up, b[2]].map((q) => Math.round(q * 1000) / 1000);
        if (!at) bad.push('no post under the tip'); else if (at < b[2] - 0.03) bad.push(`post hidden by a part ${Math.round(at * 100)} cm away`); else if (at > b[2] + 0.03) bad.push('post is not where the table says');
        if (up && up < b[2] + 0.03) bad.push('the tip is not the top of the post');
        // firing on the move: after a kick and a look to the side, the shot still meets the drawn post
        vmKick(def, true); vmKick(def, true); VM.swayTX = 0.03; VM.swayTY = -0.02; let off = 0, far = 0;
        for (let i = 0; i < 8; i++) {
          C.settle(1); const g2 = efcAimDir(camFwd(new THREE.Vector3()), 1), w = camera.position.clone().add(g2).project(camera), q = C.px(cal.post.toArray());
          off = Math.max(off, Math.hypot(w.x * innerWidth / 2 - q[0], -w.y * innerHeight / 2 - q[1])); far = Math.max(far, Math.hypot(q[0] - aim[0], q[1] - aim[1]));
        }
        out.moving = rd(off); out.swing = rd(far); if (far < 0.5) bad.push('the kick did not move the gun'); if (off > MAX) bad.push(`shot leaves the post by ${rd(off)} px while the gun moves`);
        for (const k of Object.keys(VM.rec)) VM.rec[k] = 0; VM.swayTX = VM.swayTY = 0; C.settle();
      } else if (m.dot) { // a sight with a drawn mark: the bullet goes to the mark, held still and on the move, and nothing stands before or behind it
        const g = m.dot.geometry; g.computeBoundingBox(); const bb = g.boundingBox, tip = [(bb.min.x + bb.max.x) / 2, m.ocular ? bb.max.y : (bb.min.y + bb.max.y) / 2, 0]; // the 4x aims with the tip of its chevron
        const mark = () => { m.dot.updateWorldMatrix(true, false); vmCamera.updateMatrixWorld(); const v = m.dot.localToWorld(new THREE.Vector3(...tip)), d = -v.clone().applyMatrix4(vmCamera.matrixWorldInverse).z; v.project(vmCamera); return [v.x * innerWidth / 2, -v.y * innerHeight / 2, d]; };
        const hit = (dist) => { camera.updateMatrixWorld(); const w = camera.position.clone().addScaledVector(efcAimDir(camFwd(new THREE.Vector3()), 1), dist).project(camera); return [w.x * innerWidth / 2, -w.y * innerHeight / 2]; };
        const cm = (px, dist) => rd(px / (innerHeight / 2) * Math.tan(camera.getEffectiveFOV() * Math.PI / 360) * dist * 100), gap = (dist) => { const a = mark(), b = hit(dist); return Math.hypot(a[0] - b[0], a[1] - b[1]); };
        const q = mark(); out.post = [rd(q[0] - aim[0]), rd(q[1] - aim[1])]; out.still = [25, 100].map(gap).map(rd);
        if (Math.max(...out.still) > MAX) bad.push('mark off the shot by ' + out.still + ' px at 25 and 100 m');
        if (Math.hypot(...out.post) > MAX) bad.push('mark off the centre');
        const hid = [m.dot, m.ocular].filter(Boolean).map((o) => [o, o.visible]); hid.forEach(([o]) => { o.visible = false; });
        const D = C.depth(120), at = []; hid.forEach(([o, v]) => { o.visible = v; });
        for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) if (Math.hypot(x, y) <= 8) { const d = D(q[0] + x, q[1] + y); if (d && (!m.ocular || d < q[2] - 0.001)) at.push(d); }
        if (at.length) bad.push(`blocked: ${at.length} of 197 px round the mark, nearest ${Math.round(Math.min(...at) * 100)} cm, mark ${Math.round(q[2] * 100)} cm`);
        // six shots at the gun's own pace after a look to the side: the mark stays on the shot in every picture, and is still in the glass at each shot
        const rest = m.dot.userData.efcRest || m.dot.position, home = () => { const v = m.dot.parent.localToWorld(rest.clone()).project(vmCamera); return Math.hypot(v.x * innerWidth / 2, v.y * innerHeight / 2); };
        VM.swayTX = 0.03; VM.swayTY = -0.02; let off = 0, far = 0, lost = m.dot.visible ? 0 : 1;
        for (let i = 0; i < 6; i++) { vmKick(def, true); for (let j = 0; j < Math.min(40, Math.round(3600 / def.rpm)); j++) { C.settle(1); if (m.dot.visible) off = Math.max(off, gap(100)); far = Math.max(far, home()); } if (!m.dot.visible) lost++; }
        if (lost) bad.push(`no mark in the glass at ${lost} of 7 shots`);
        out.moving = rd(off); out.swing = rd(far); out.cm = cm(off, 100); if (off > MAX) bad.push(`shot leaves the mark by ${rd(off)} px while the gun moves (${out.cm} cm at 100 m)`);
        for (const k of Object.keys(VM.rec)) VM.rec[k] = 0; VM.swayTX = VM.swayTY = 0; C.settle();
      } else if (m.efcReticle) {
        const q = C.px(m.efcReticle); out.post = [rd(q[0] - aim[0]), rd(q[1] - aim[1])];
        if (Math.hypot(...out.post) > MAX) bad.push('reticle off the shot');
      } else if (!optic) bad.push('irons not in the sight table');
      if (wantTile) {
        const R = 130, k = 3, [c, g] = C.tile(R, k), mid = R * k; g.lineWidth = 1.5;
        g.strokeStyle = '#ff2020'; g.beginPath(); for (const [x0, y0, x1, y1] of [[-60, 0, -24, 0], [24, 0, 60, 0], [0, -60, 0, -24]]) { g.moveTo(mid + x0, mid + y0); g.lineTo(mid + x1, mid + y1); } g.stroke();
        g.strokeStyle = '#00c040'; g.beginPath(); g.arc(mid + (aim[0] + shot[0]) * k, mid + (aim[1] + shot[1]) * k, 9, 0, 7); g.stroke();
        out.tile = c.toDataURL('image/jpeg', 0.9);
      }
      return out;
    }, [id, !!tiles, MAX]);
    if (r.tile) { fs.writeFileSync(path.join(tiles, `${id}.jpg`), Buffer.from(r.tile.split(',')[1], 'base64')); delete r.tile; }
    console.log(JSON.stringify({ n, ...r }));
  }
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); srv?.kill(); }
