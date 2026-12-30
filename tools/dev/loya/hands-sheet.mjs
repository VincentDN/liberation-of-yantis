/* Contact sheet of the first-person hands: the player's own view, and close-ups of each hand from the side and from behind.
   Usage: node tools/dev/loya/hands-sheet.mjs out.png gun,gun moment,moment [view,view] [cell width]
   Moments: hip, aim, inspect@0.4, norm@0.3 or empty@0.5 (share of the reload);
   knife@0.1, nade@0.3 and band@1.5 (seconds). Magazine check: ../efc/magcheck-sheet.mjs. Views: fp, rside, rback, lside, lunder, ltop (r, l: which hand).
   A gun may carry parts: ak47+ak_long, and its foregrip may be slid: ak47+vgrip+at_-40 (mm). Run after python3 build.py; one row per gun and moment, or with one view a strip per gun. */
import fs from 'node:fs';
import { openGame, startSolo } from '../efc/harness.mjs';
const [out = 'hands.png', guns = 'ak47', moments = 'hip', views = 'fp,rside,rback,lside,lunder', cw = '480'] = process.argv.slice(2);
const W = +cw, H = Math.round(W * 9 / 16);
const { browser, page, errors } = await openGame({ w: W, h: H, settings: { quality: 'high', efcLens: false, skin: process.env.SKIN || 'loya~0002' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  await page.waitForFunction(() => Object.keys(EFC_GLBGUNS).every((id) => !EFC_GLBGUN.urls[EFC_GLBGUNS[id].file] || ['ready', 'failed'].includes(EFC_GLBGUN.state[id])), null, { timeout: 120000, polling: 300 }).catch(() => console.log('some guns not loaded'));
  const cells = [];
  for (const id of guns.split(',')) for (const mo of moments.split(',')) {
    const urls = await page.evaluate(([id, mo, views, W, H]) => {
      for (const e of entities) if (!e.isPlayer) e.off = true;
      Settings.efcBodycam = false; Settings.efcLens = false; EFC_FINGERS.next = 1e9;
      let hp = 100; window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyH' }));
      const tick = (n) => { for (let i = 0; i < n; i++) { PL.ent.health = hp; matchTick(1 / 60, hp < 100); } };
      const [g, ...parts] = id.split('+'), [kind, at] = mo.split('@'), slid = parts.find((p) => p.startsWith('at_')), d0 = weaponDef(g, parts.filter((p) => p !== slid)), d = slid ? efcRailDef(d0, { under: +slid.slice(3) }) : d0;
      PL.nadeState = null; PL.knifeT = 0; PL.reload = null; VM.action = null; PL.adsWant = false; PL.ent.arms = makeArms([d]); vmEquip(curW().def); tick(60);
      const w = curW(); w.reserve = 200;
      if (kind === 'aim') { PL.adsWant = true; tick(60); }
      if (kind === 'inspect') vmStartAction('inspect', curW().def.fam === 'pistol' ? INSPECT_PISTOL.dur : INSPECT_LONG.dur);
      if (kind === 'norm' || kind === 'empty') { w.mag = kind === 'empty' ? 0 : 2; startReload(); }
      const own = { knife: () => knife(), nade: () => { PL.nades = 3; cookNade(); }, band: () => { const worn = EFC.inv?.slots; EFC.inv = efcCall('inv:new'); if (worn) EFC.inv.slots = worn; efcCall('inv:add', EFC.inv, { id: 'med_bandage', n: 2 }); hp = 40; PL.ent.health = 40; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyH' })); } }[kind];
      if (own) { own(); const n = Math.round(+at * 60); for (let i = 0; i < n; i++) { tick(1); vmCamera.updateMatrixWorld(); } if (kind === 'nade' && +at > 0.5) releaseNade(); }
      else if (at) { const n = Math.round(VM.actionDur * +at * 60); for (let i = 0; i < n; i++) { tick(1); vmCamera.updateMatrixWorld(); } }
      vmScene.updateMatrixWorld(true);
      const draw = (sc, cam) => {
        renderer.setRenderTarget(null); renderer.autoClear = true; renderer.setClearColor(0x8c9094, 1);
        const tm = renderer.toneMapping, enc = renderer.outputEncoding, bg = sc.background; sc.background = new THREE.Color(0x767d84);
        renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputEncoding = THREE.sRGBEncoding; renderer.setSize(W, H, false); renderer.setViewport(0, 0, W, H);
        renderer.info.reset(); renderer.info.render.frame++; renderer.render(sc, cam); renderer.toneMapping = tm; renderer.outputEncoding = enc; sc.background = bg;
        return renderer.domElement.toDataURL('image/png');
      };
      const grp = VM.cur.group, q = grp.getWorldQuaternion(new THREE.Quaternion());
      const V = { side: [-1, 0.1, 0.25], back: [-0.45, 0.35, 1], under: [-0.6, -0.9, -0.2], top: [-0.5, 1, 0.1], right: [1, 0.15, 0.2], front: [-0.6, 0.2, -1] };
      return views.split(',').map((v) => {
        if (v === 'fp') return draw(vmScene, vmCamera);
        const arm = VM.arms[v[0] === 'r' ? 'R' : 'L'], c = new V3(0, -0.01, -0.045).applyMatrix4(arm.hand.matrixWorld), cam = new THREE.PerspectiveCamera(30, W / H, 0.01, 10);
        cam.position.copy(c).add(new V3(...V[v.slice(1)]).normalize().multiplyScalar(0.44).applyQuaternion(q)); cam.up.set(0, 1, 0).applyQuaternion(q); cam.lookAt(c); cam.updateMatrixWorld();
        return draw(vmScene, cam);
      });
    }, [id, mo, views, W, H]);
    cells.push({ label: id + ' ' + mo, urls }); console.log(id, mo);
  }
  // one view: a strip, one row per gun, one column per moment
  if (views.split(',').length === 1) { const n = moments.split(',').length, all = cells.splice(0); for (let i = 0; i < all.length; i += n) cells.push({ label: all[i].label + ' ... ' + moments, urls: all.slice(i, i + n).map((c) => c.urls[0]) }); }
  const url = await page.evaluate(async ([cells, W, H]) => {
    const c = document.createElement('canvas'), n = cells[0].urls.length; c.width = W * n; c.height = (H + 18) * cells.length; const x = c.getContext('2d');
    x.fillStyle = '#141a1f'; x.fillRect(0, 0, c.width, c.height); x.font = '13px sans-serif';
    for (let r = 0; r < cells.length; r++) { x.fillStyle = '#d8dde2'; x.fillText(cells[r].label, 6, r * (H + 18) + 13); for (let k = 0; k < n; k++) { const im = new Image(); im.src = cells[r].urls[k]; await im.decode(); x.drawImage(im, k * W, r * (H + 18) + 18); } }
    return c.toDataURL('image/png');
  }, [cells, W, H]);
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  if (errors.length) console.log(errors.slice(0, 3).join('\n'));
} finally { await browser.close(); }
