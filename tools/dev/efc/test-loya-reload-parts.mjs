/* Reloads with every magazine on every gun (U12, Vincent 30 Dec 2026). The magazine in the hand is the one on the gun (same shape and materials),
   the glove holds it (fingertips on it, palm not in it) while it leaves and while it comes in, the count of rounds is right after a half-full
   and an empty reload and the two differ, and neither inspecting nor checking the magazine covers the middle of the view.
   Run after python3 build.py: node tools/dev/efc/test-loya-reload-parts.mjs [shard, 1/4] [gun,gun] [json: file for every measure] */
import fs from 'node:fs';
import { openGame, startSolo } from './harness.mjs';
const [shard, shards] = (process.argv[2] || '1/1').split('/').map(Number), only = process.argv[3] && process.argv[3].split(','), dump = process.argv[4];
const { browser, page, errors } = await openGame({ w: 160, h: 90, settings: { quality: 'low', efcLens: false, efcBodycam: false } });
const MID = 0.62, all = []; let bad = 0; // the most of the middle that may be covered at any moment (it was up to all of it)
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  await page.evaluate(() => { for (const e of entities) if (!e.isPlayer) e.off = true; EFC_FINGERS.next = 1e9; });
  await page.waitForFunction(() => EFC_LOYA_AK.state === 'ready' && EFC_MOSIN.parts && EFC_PKM.parts && EFC_STG44.parts && EFC_SAK.parts && EFC_RPKC_GLB.parts && !Object.values(EFC_GLBGUN.state).includes('loading'), null, { timeout: 90000, polling: 200 });
  const guns = await page.evaluate(() => EFC_LOYA_MOD_GUNS.filter((g) => WEAPONS[g]));
  for (const gun of guns.filter((g, i) => (only ? only.includes(g) : i % shards === shard - 1))) {
    all.push(...await page.evaluate((gun) => {
      const item = { id: 'w_' + gun, n: 1 }, mags = efcCall('weaponmods:parts').filter((d) => ATT[d.part.key].slot === 'mag' && efcCall('weaponmods:fit', item, d.id)).map((d) => d.part.key), out = [];
      const tick = (n = 1) => { for (let i = 0; i < n; i++) { PL.ent.health = 100; matchTick(1 / 60, false); } };
      const RT = new THREE.WebGLRenderTarget(160, 90), px = new Uint8Array(160 * 90 * 4);
      /* share of the view, and of its middle third, that the gun and hands cover */
      const cover = () => {
        const bg = vmScene.background, c = new THREE.Color(), al = renderer.getClearAlpha(); renderer.getClearColor(c); vmScene.background = null;
        renderer.setClearColor(0, 0); renderer.setRenderTarget(RT); renderer.info.render.frame++; renderer.clear(); renderer.render(vmScene, vmCamera); renderer.readRenderTargetPixels(RT, 0, 0, 160, 90, px);
        renderer.setRenderTarget(null); renderer.setClearColor(c, al); vmScene.background = bg;
        let n = 0, mid = 0; for (let y = 0; y < 90; y++) for (let x = 0; x < 160; x++) if (px[(y * 160 + x) * 4 + 3] > 8) { n++; if (x >= 60 && x < 100 && y >= 34 && y < 56) mid++; }
        return [n / 14400, mid / 880];
      };
      const shape = (g) => { const b = new THREE.Box3(), keep = [g.position.clone(), g.quaternion.clone()]; g.position.set(0, 0, 0); g.quaternion.identity(); const p = g.parent; g.updateMatrixWorld(true);
        const inv = g.matrixWorld.clone().invert(), mats = new Set(); let tris = 0; const v = new V3();
        g.traverse((o) => { if (!o.isMesh || !o.visible) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i += 1) b.expandByPoint(v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv)); tris += (o.geometry.index ? o.geometry.index.count : P.count) / 3; for (const q of [o.material].flat()) mats.add(q.transparent ? 'clear' : 'solid'); });
        g.position.copy(keep[0]); g.quaternion.copy(keep[1]); g.updateMatrixWorld(true); return { size: b.isEmpty() ? null : b.getSize(new V3()).toArray(), lo: b.min.toArray(), tris, mats: [...mats].sort().join() }; };
      for (const mag of [null, ...mags]) {
        const d = weaponDef(gun, mag ? [mag] : []);
        PL.reload = null; VM.action = null; PL.adsWant = false; PL.ent.arms = makeArms([d]); vmEquip(curW().def); tick(30);
        const m = VM.cur, H = EFC_GUNWORK[m.model], o = { gun, mag, fam: H?.fam, tube: !!m.tubeFed, want: d.mag, runs: {} };
        const box = !m.tubeFed && !!m.buildMag && H?.fam !== 'drum' && H?.fam !== 'stripper'; o.box = box;
        const fixed = box ? shape(buildGunModel(d.key).mag) : null; let field = null, own = null;
        if (box) { own = new THREE.Group(); m.buildMag(own); o.spare = shape(own); o.fixed = fixed; const G = (m.magGrip || new V3(0, -0.07, 0)).clone(), P = efcGripPoints(own, G); if (P.length > 60) field = efcGripField(P, G); o.points = P.length; }
        for (const kind of ['norm', 'empty']) {
          PL.reload = null; VM.action = null; tick(8); const w = curW(); w.reserve = d.reserve; w.mag = kind === 'empty' ? 0 : 2; startReload();
          const r = { n: 0, held: {}, mid: 0, all: 0, charge: 0, lift: 0 }; let took = null;
          do {
            tick(); r.n++; r.charge = Math.max(r.charge, m.efcCharge?.position.z || 0);
            if (r.n % 6 === 0) { const [a, b] = cover(); r.all = Math.max(r.all, a); if (b > r.mid) { r.mid = b; r.midAt = +(VM.rlS || 0).toFixed(2); } }
            const D = VM.rlD, g = m.spare?.visible ? m.spare : D && D.old === 1 && m.mag.visible && m.mag.position.distanceTo(m.magHome) > 1e-4 ? m.mag : null; if (!g) continue;
            if (g === m.spare && !took) { took = true; r.spare = true; }
            if (!field || r.n % 3) continue;
            vmScene.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), h = VM.arms.L.hand, u = h.userData, gap = (n, x, y, z) => efcGripFieldAt(field, n.localToWorld(new V3(x, y, z)).applyMatrix4(inv)) * 1000;
            const f = u.fingers.map((q, i) => gap(q.tip, 0, 0, -FINGERS[i].L[2] * 0.8)), t = gap(u.tt, 0, 0, -THUMB.L[2] * 0.7), P = efcGripPalm(); let palm = 99; for (let i = 0; i < P.length; i += 6) palm = Math.min(palm, gap(h, P[i], P[i + 1], P[i + 2]));
            const k = g === m.spare ? 'in' : 'out', q = (r.held[k] ||= { n: 0, near: 99, far: 0, deep: 99, palm: 99, palmFar: 0, thumb: 0 });
            q.n++; const s = f.slice().sort((a, b) => a - b); q.far = Math.max(q.far, Math.round(s[1])); q.deep = Math.min(q.deep, Math.round(s[0]), Math.round(t)); q.palm = Math.min(q.palm, Math.round(palm)); q.palmFar = Math.max(q.palmFar, Math.round(palm)); q.thumb = Math.max(q.thumb, Math.round(t));
          } while ((VM.action || PL.reload || PL.ent.ctl?.reload) && r.n < 1200);
          r.mag = w.mag; r.home = m.tubeFed || m.mag.position.distanceTo(m.magHome) < 1e-6; o.runs[kind] = r;
        }
        for (const kind of ['inspect', 'check']) {
          PL.reload = null; VM.action = null; tick(20); const r = { mid: 0, all: 0 }, pistol = d.fam === 'pistol';
          if (kind === 'inspect') vmStartAction('inspect', pistol ? INSPECT_PISTOL.dur : INSPECT_LONG.dur);
          else { const k = efcWeaponCheckKind(d); vmStartAction('raidCheck', Infinity, { kind: k === 'mag' ? 'magHeld' : k, magazine: true }); }
          for (let i = 0; i < (kind === 'inspect' ? 34 : 28); i++) { tick(6); if (!VM.action) break; const [a, b] = cover(); r.all = Math.max(r.all, a); if (b > r.mid) { r.mid = b; r.midAt = +((i + 1) / 10).toFixed(1); } }
          o.runs[kind] = r; VM.action = null; if (kind === 'check') { vmResetHandling(m); tick(10); }
        }
        out.push(o);
      }
      RT.dispose(); return out;
    }, gun));
  }
  const spikes = await page.evaluate(() => Object.entries(EFC_MAG_LEVEL).filter(([id, L]) => buildGunModel(id) && EFC_GLBGUN.parts[id].mag.some((p) => { p.geo.computeBoundingBox(); return p.geo.boundingBox.max.y > L.top + 0.002; })).map(([id]) => id));
  if (!only && spikes.length) { bad++; console.log('FAIL  the magazine is torn above the well: ' + spikes); }
  if (dump) fs.writeFileSync(dump, JSON.stringify(all));
  for (const o of all) {
    const why = [], N = o.runs.norm, E = o.runs.empty, tell = (k, r) => {
      if (r.n >= 1200) why.push(k + ' never ends'); if (!r.home) why.push(k + ' magazine not home');
      if (r.mag !== o.want && r.mag !== o.want + 1) why.push(`${k} ends with ${r.mag} of ${o.want}`);
      if (o.box) { // closing on the old one, the fingers may still be on their way
        if (!r.spare) why.push(k + ' no fresh magazine');
        for (const [w, q] of Object.entries(r.held)) { if (q.far > (w === 'out' ? 26 : 20)) why.push(`${k} ${w} fingers ${q.far} mm off the magazine`); if (q.deep < (w === 'out' ? -6 : -4)) why.push(`${k} ${w} finger ${q.deep} mm in it`); if (q.palm < -8) why.push(`${k} ${w} palm ${q.palm} mm in it`); if (q.palmFar > 12) why.push(`${k} ${w} palm ${q.palmFar} mm off it`); }
      }
      if (r.mid > MID) why.push(`${k} covers ${(r.mid * 100).toFixed(0)}% of the middle at ${r.midAt} s`);
    };
    tell('norm', N); tell('empty', E);
    if (o.box && o.gun !== 'chauchat' && !o.spare.size.every((v, i) => Math.abs(v - o.fixed.size[i]) < 0.002)) why.push(`another magazine in the hand: ${o.spare.size.map((v) => (v * 1000).toFixed(0))} for ${o.fixed.size.map((v) => (v * 1000).toFixed(0))}`);
    if (o.box && o.spare.mats !== o.fixed.mats) why.push(`${o.spare.mats} in the hand, ${o.fixed.mats} on the gun`);
    if (o.box && Math.abs(N.n - E.n) < 6) why.push(`empty and half-full the same (${N.n}, ${E.n})`);
    for (const k of ['inspect', 'check']) if (o.runs[k].mid > MID) why.push(`${k} covers ${(o.runs[k].mid * 100).toFixed(0)}% of the middle at ${o.runs[k].midAt} s`);
    if (why.length) { bad++; console.log(`FAIL  ${o.gun}~${o.mag || 'plain'}  ${why.join(', ')}`); }
  }
  if (errors.length) { bad++; console.log('FAIL  page errors ' + errors.slice(0, 3).join(' | ')); }
} finally { await browser.close(); }
console.log(bad ? `${bad} of ${all.length} magazines failed` : `test-loya-reload-parts ${shard}/${shards}: ${all.length} gun and magazine pairs, both reloads right on every one`);
process.exit(bad ? 1 : 0);
