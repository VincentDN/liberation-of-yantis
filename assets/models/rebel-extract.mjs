// Offline tool, run inside a built Escape From Claudov checkout (beta): dumps the heavy soldier (Riposte MIT body builder + EFC bulk) and its idle/ready/aim poses to raw.json for rebel-bake.mjs.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
// run from the Claudov repo root after `python3 build.py`; usage: node <this file> raw.json
const { openGame } = await import(pathToFileURL(process.env.EFC_HARNESS || 'tools/dev/efc/harness.mjs').href);
const { browser, page, errors } = await openGame({ noMap: true, w: 320, h: 200 });
const out = await page.evaluate(() => {
  const b64 = (ta) => { const u = new Uint8Array(ta.buffer, ta.byteOffset, ta.byteLength); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  SKINS.loya = Object.assign({}, SKINS.sentry, { name: 'Rebel', parts: { face: true, glasses: false, patch: false } });
  function build(skin, steps) {
    const B = new SkinBuilder(), st = []; let s0 = 0; GEAR_HI = true;
    const mark = (n) => { const e = B.idx.length; st.push([n, s0, e]); s0 = e; };
    steps(B, mark);
    const geo = B.build();
    efcBulkInflate(geo, EFC_BULK_HEAVY);
    const ao = soldierAoKernel({ P: geo.attributes.position.array, N: geo.attributes.normal.array, I: geo.index.array, D: SOLDIER_AO_DIRS });
    const img = gearTextures(skin, false).map.image, W = img.width, H = img.height, px = img.getContext('2d').getImageData(0, 0, W, H).data;
    const uv = geo.attributes.uv.array, n = geo.attributes.position.count, tex = new Uint8Array(n * 3);
    for (let v = 0; v < n; v++) {
      const x = Math.min(W - 1, Math.max(0, Math.floor(uv[v * 2] * W))), y = Math.min(H - 1, Math.max(0, Math.floor((1 - uv[v * 2 + 1]) * H))), k = (y * W + x) * 4;
      tex[v * 3] = px[k]; tex[v * 3 + 1] = px[k + 1]; tex[v * 3 + 2] = px[k + 2];
    }
    const A = geo.attributes, idx = geo.index.array;
    return { sections: st, pos: b64(new Float32Array(A.position.array)), nrm: b64(new Float32Array(A.normal.array)), col: b64(new Float32Array(A.color.array)),
      si: b64(new Float32Array(A.skinIndex.array)), sw: b64(new Float32Array(A.skinWeight.array)), ao: b64(new Float32Array(ao)), tex: b64(tex), idx: b64(new Uint32Array(idx)), n };
  }
  const rebel = build('loya', (B, mark) => { soldierBase(B, 'loya', true, mark); soldierBoots(B, 'loya', true); mark('bottes'); });
  const P0 = SKINS.assault.parts;
  const occ = build('assault', (B, mark) => {
    soldierBase(B, 'assault', true, mark); soldierBoots(B, 'assault', true); mark('bottes'); soldierVest(B, 'assault', true); mark('gilet');
    soldierHelmet(B, 'assault', true); soldierGlasses(B, 'assault', true); skinMask(B, 'assault', true); mark('casque');
  });
  const R = soldierRest();
  const rest = R.mats.map((m) => Array.from(m.elements));
  // idle: weapon low across the body (aim 0), level gaze, as the turnaround sheets
  const poses = {};
  for (const [name, aim, pitch] of [['idle', 0, 0], ['ready', 0.5, -0.05], ['aim', 1, 0]]) {
    SK_POSE.aim = aim; SK_POSE.pitch = pitch; SKV.pose = null;
    const M = skinPvBuild('sentry'); M.key = null; skinPvPlace(M, 'ak47'); skinSkel(M);
    poses[name] = { bones: M.bones.map((b) => ({ p: b.position.toArray(), q: b.quaternion.toArray(), s: b.scale.toArray() })), gun: { p: M.gun.position.toArray(), q: M.gun.quaternion.toArray() } };
  }
  const g = skinPvGun('ak47'); g.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(g);
  const G = worldGunGeometry('ak47');
  return { rebel, occ, rest, poses, gunBox: [box.min.toArray(), box.max.toArray()], grips: G.grips && JSON.parse(JSON.stringify(G.grips)), SB };
});
fs.writeFileSync(process.argv[2] || 'raw.json', JSON.stringify(out));
console.log(out.rebel.sections, out.rebel.n, out.occ.sections, out.occ.n, out.gunBox, JSON.stringify(out.grips), JSON.stringify(out.poses.idle.gun));
console.log(errors.slice(0, 5));
await browser.close();
