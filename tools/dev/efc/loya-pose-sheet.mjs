// Every body in every pose (U23): one sheet a look, the poses side by side, from the front and the back, near and far versions; and a count of
// torn cloth (an edge drawn out far past its length at rest), which pictures hide.
//   node tools/dev/efc/loya-pose-sheet.mjs <out-dir> [look,look...]
// look: a SKINS id (grenadier), a rebel's default (r1, lena), r1+hat=hood-olive+shirt=denim, w:mila (a woman of the band), town0 (99e).
// POSES=stand,aim,... ROWS=front,back,far,farback KEY=1 (writes nothing, prints the count) W=2860 H=435 (few POSES and a larger H: close up). Muted. EFC_TEST_URL plays the public beta,
// which has the sealed walking clips the cloud lacks.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, launchEfcBrowser } from './harness.mjs';

const dir = path.resolve(process.argv[2] || 'pose-sheet'), looks = (process.argv[3] || 'grenadier,r1').split(',');
const FIGHT = 'stand,aim,crouch,walk,run,reload,crouchload,prone,proneload,down,dead'.split(','), TOWN = 'talk,wait,stride0,stride1,stride2,stride3'.split(',');
const rowsOf = (process.env.ROWS || 'front,back,far,farback').split(','), W = +(process.env.W || 2860);
mkdirSync(dir, { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, noMap: true, w: W, h: +(process.env.H || Math.round(W * 1.67 / (process.env.POSES || 'a,b,c,d,e,f,g,h,i,j,k').split(',').length)), settings: { map: 'simoun', minutes: 60, efcBodycam: false, quality: 'high' } });
let bad = 0;
try {
  page.setDefaultTimeout(300000);
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; return mapEnsure('simoun'); });
  await page.waitForFunction(() => EFC_LOYA_OCC.ready && EFC_LOYA_PART.ready && EFC_LOYA_WARD.ready && EFC_TWOMEN.ready && EFC_TMEN.ready, null, { polling: 300 });
  await startSolo(page);
  await page.addStyleTag({ content: 'body > *:not(canvas):not(:has(canvas)), #hud, .hud, #efcBodycam, #msg, #ringOut, #efcListen, .efcr-bar { visibility: hidden !important; } ' });
  await page.evaluate(() => renderer.domElement.style.setProperty('visibility', 'visible', 'important'));
  await page.evaluate(() => {
    for (let i = 0; i < 15; i++) matchTick(1 / 30, false);
    scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    // a bare floor beside the map: nothing but the pose decides where a foot or a body goes
    const X = 700, floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), csmMaterial(new THREE.MeshStandardMaterial({ color: 0x4a4438, roughness: 1 })));
    floor.rotation.x = -Math.PI / 2; floor.position.set(X, 0, X); floor.receiveShadow = true; scene.add(floor);
    groundHeight = () => 0; RELIEF.on = false; VOID.on = false; ragBounds = (R) => { R.boxes = []; R.ramps = []; };
    vmScene.visible = false; PL.ent.pos.set(X, 0, X + 40); if (PL.ent.model) PL.ent.model.root.visible = false;
    if (scene.fog) { scene.fog.near = 1e4; scene.fog.far = 2e4; scene.fog.density = 0; }
    const men = entities.filter((e) => !e.isPlayer && e.model && e.model.lod && e.model.lod.hi && !e.efcMarksman && !e.efcShw);
    for (const e of entities) if (!e.isPlayer) { e.alive = false; e.off = true; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; }
    while (men.length < 16) { const m = men[0], arms = {}; for (const k in m.arms) arms[k] = m.arms[k]; men.push(Object.assign(Object.create(Object.getPrototypeOf(m)), m, { pos: m.pos.clone(), vel: m.vel.clone(), arms, model: makeSoldier('grenadier', 1, 'ak47') })); entities.push(men[men.length - 1]); } // (stand-ins: listed, or their cloth would stand still)
    window.__P = { X, men, extra: [] };
    window.__skin = (L) => {
      const D = EFC_LOYA_COSMETICS.defaults;
      if (L.startsWith('w:')) return efcLoyaSkinId(efcLoyaLookFor({ id: L.slice(2) }));
      if (D[L]) return efcLoyaSkinId(D[L]);
      if (L.includes('+')) { const [r, ...e] = L.split('+'); return efcLoyaSkinId(Object.assign({}, D[r], Object.fromEntries(e.map((x) => x.split('='))))); }
      return L;
    };
    /* Torn cloth: edges drawn out past twice their rest length and by more than 5 cm. Skinned here as the shader does it */
    window.__torn = (S, k) => {
      const m = S.lod[k], g = m.geometry, P = g.attributes.position, I = g.index.array, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = P.count, q = new Float32Array(n * 3), M = [], v = new V3();
      S.root.updateMatrixWorld(true);
      m.skeleton.bones.forEach((b, i) => M.push(new THREE.Matrix4().multiplyMatrices(b.matrixWorld, m.skeleton.boneInverses[i])));
      for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const w = sw.getComponent ? sw.getComponent(i, j) : sw.array[i * 4 + j]; if (!w) continue; v.fromBufferAttribute(P, i).applyMatrix4(M[si.array[i * 4 + j]]); q[i * 3] += v.x * w; q[i * 3 + 1] += v.y * w; q[i * 3 + 2] += v.z * w; }
      let c = 0, worst = 0, at = null; const by = {}, hand = new Set([SB.HAR, SB.HLS, SB.HLG]);
      for (let t = 0; t < I.length; t += 3) {
        let w = 0, r = 0;
        for (let e = 0; e < 3; e++) { const a = I[t + e], b = I[t + (e + 1) % 3], l0 = Math.hypot(P.getX(a) - P.getX(b), P.getY(a) - P.getY(b), P.getZ(a) - P.getZ(b)), l = Math.hypot(q[a * 3] - q[b * 3], q[a * 3 + 1] - q[b * 3 + 1], q[a * 3 + 2] - q[b * 3 + 2]); if (l > l0 * 2 && l - l0 > 0.05 && l - l0 > w) { w = l - l0; r = l / l0; } }
        if (!w || hand.has(si.array[I[t] * 4])) continue;
        c++; const y = P.getY(I[t]), x = Math.abs(P.getX(I[t])), z = y > 1.45 ? 'neck' : x > 0.2 && y > 1 ? 'arm' : y > 1.05 ? 'trunk' : y > 0.75 ? 'hip' : 'leg'; by[z] = (by[z] || 0) + 1;
        if (w > worst) { worst = w; at = [P.getX(I[t]), y, P.getZ(I[t])].map((f) => +f.toFixed(2)); }
      }
      return c ? [c, +worst.toFixed(2), at, by] : null;
    };
    window.__set = (L, poses, yaw, hi) => {
      const { X, men } = window.__P, gap = 1.75, town = /^town(\d+)$/.exec(L), out = [];
      for (const F of window.__P.extra) { F.M.root.visible = false; efcSoldierDrop(F.M); } window.__P.extra = [];
      for (const e of men) e.model.root.visible = false;
      poses.forEach((pose, i) => {
        const x = X + (i - (poses.length - 1) / 2) * gap; let S;
        if (town) {
          const F = efcTownFigure(+town[1]); F.x = x; F.y = 0; F.z = X; F.yaw = yaw; F.pose = pose; EFC_TOWN.t = 0; const st = /^stride(\d)/.exec(pose); if (st) { F.k = 1; F.ph = +st[1] / 4; } else F.ph = 0;
          PL.ent.pos.set(X, 0, X + 12); efcTownDraw(F, 0); S = F.M; window.__P.extra.push(F);
        } else {
          const e = men[i], skin = window.__skin(L), rel = skin.startsWith('loya~') ? 0 : 1; e.skin = skin; soldierLook(e.model, skin, rel); S = e.model;
          setSoldierGun(S, 'ak47'); S.gun.visible = true;
          Object.assign(S, { rag: null, efcPr: 0, efcDn: 0, cyc: undefined, plant: null, gyL: 0, gyR: 0 });
          Object.assign(e, { alive: true, off: false, respawnT: 99, out: false, efcProne: null, efcDowned: null, pitch: 0, onGround: true, vy: 0, recoil: 0, throwT: 0, efcPose: 0, efcTip: null, efcStg: null, target: null, visible: false, lastShotT: -9, lastSeenT: -99, lastForce: null, arms: Object.assign(e.arms, { reload: null, adsW: 0 }) });
          const v = pose === 'walk' ? 1.4 : pose === 'run' ? 5.6 : 0, load = pose.endsWith('load'), cr = pose.startsWith('crouch') ? 1 : 0, N = 60;
          if (pose === 'stand') e.efcPose = 1;
          if (pose.startsWith('prone')) e.efcProne = { t0: 0 }; if (pose === 'down') e.efcDowned = { since: 0 };
          const sn = -Math.sin(yaw), cs = -Math.cos(yaw), lie = /^(prone|down|dead)/.test(pose) ? 0.35 : 0;
          const step = (f) => {
            const s = (f - N) * v / 30 - (pose.startsWith('prone') || pose === 'down' ? 0.1 : 0) * lie; e.pos.set(x + sn * s, 0, X + cs * s); e.yaw = yaw; e.vel.set(sn * v, 0, cs * v); e.crouch = !!cr; e.crouchAmt = cr; e.sprinting = pose === 'run';
            if (pose === 'aim' || pose === 'crouch' || pose.startsWith('prone')) e.lastShotT = MATCH.time;
            if (load || pose === 'reload') e.arms.reload = { t: 1.05, dur: 2.6, empty: false, filled: false };
            Object.assign(S, { wtT: 0, wtClk: 9, lkT: 0, lkP: 0, lkClk: 9 }); animSoldier(e, 1 / 30);
          };
          for (let f = 0; f <= N; f++) step(f);
          if (pose === 'dead') { e.alive = false; S.gun.visible = false; for (let f = 0; f < 75; f++) { e.respawnT = 99; animSoldier(e, 1 / 30); } }
        }
        S.root.visible = true; setSoldierLod(S, hi); S.root.updateMatrixWorld(true);
        const t = window.__torn(S, hi ? 'hi' : 'lo'); if (t) out.push([pose, ...t]);
      });
      for (let i = 0; i < 40; i++) clothUpdate(1 / 30);
      camera.position.set(X, 2.6, X + 24); camera.up.set(0, 1, 0); camera.lookAt(new V3(X, 0.92, X)); camera.zoom = 1;
      camera.fov = 2 * Math.atan(poses.length * gap / 2 / 24 / (innerWidth / innerHeight)) * 180 / Math.PI; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      for (let i = 0; i < 2; i++) { renderer.info.reset(); updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderFrame(0); }
      return out;
    };
  });
  for (const L of looks) {
    const poses = process.env.POSES ? process.env.POSES.split(',') : L.startsWith('town') ? TOWN : FIGHT;
    for (const r of rowsOf) {
      const torn = await page.evaluate(([L, p, y, hi]) => window.__set(L, p, y, hi), [L, poses, /back/.test(r) ? 0.65 : Math.PI - 0.65, !r.startsWith('far')]);
      for (const t of torn) { bad += t[1]; console.log(L, r, JSON.stringify(t)); }
      if (!process.env.KEY) await page.screenshot({ path: path.join(dir, `${L.replace(/[^\w+=-]/g, '-')}.${r}.png`), timeout: 300000 });
    }
    console.log('look', L);
  }
  console.log('torn facets', bad);
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
