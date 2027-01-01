// The muzzle end of every gun (U14): with every barrel and every muzzle device, the point where flash, smoke, tracer and sound start lies on the
// bore just ahead of the drawn end, in the hand and on the gun other people see; a suppressor makes the shot silent; cases leave from the side
// of the gun, the right way. Run after python3 build.py, over http: EFC_TEST_URL=http://127.0.0.1:8000/index.html node tools/dev/efc/test-loya-muzzle-end.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ noMap: true });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; efcLazyStart('test'); });
  await page.waitForFunction(() => EFC_LAZY.ready && EFC_LOYA_AK.state === 'ready' && EFC_MOSIN.parts && EFC_PKM.parts && EFC_STG44.parts && EFC_SAK.parts && EFC_RPKC_GLB.parts
    && !Object.values(EFC_GLBGUN.state).includes('loading'), null, { timeout: 90000, polling: 200 });
  await page.addScriptTag({ content: fs.readFileSync(new URL('./gun-fit.js', import.meta.url), 'utf8') });
  const r = await page.evaluate(() => {
    // the front face is not a ring round the bore: slides, a slanted brake, a cut-off shroud, a front sight at the very end
    const uneven = ['usp', 'glock18', 'deagle', 'ak47', 'ppsh41', 'revolver'], bad = [], v = new THREE.Vector3(), S = (k) => ATT[k].slot; let builds = 0;
    for (const gun of EFC_LOYA_MOD_GUNS.filter((g) => WEAPONS[g])) {
      const item = { id: 'w_' + gun, n: 1 }, ids = efcCall('weaponmods:parts').filter((d) => efcCall('weaponmods:fit', item, d.id)).map((d) => d.part.key);
      for (const b of [null, ...ids.filter((k) => ['handguard', 'barrel'].includes(S(k)))]) for (const m of [null, ...ids.filter((k) => S(k) === 'muzzle')]) {
        const att = [b, m].filter(Boolean), d = weaponDef(gun, att), I = buildGunModel(d.key), say = (t) => bad.push(gun + ' ' + (att.join('+') || 'bare') + ': ' + t); builds++;
        I.group.updateMatrixWorld(true);
        const M = I.muzzle.getWorldPosition(new THREE.Vector3()), P = [];
        for (const o of Object.values(FIT.meshes(I)).flat()) {
          const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count;
          for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld); if (Math.hypot(v.x - M.x, v.y - M.y) < 0.035) P.push(v.toArray()); }
        }
        const z = P.reduce((a, p) => Math.min(a, p[2]), 9), T = P.filter((p) => p[2] < z + 0.003), mid = (k) => (Math.min(...T.map((p) => p[k])) + Math.max(...T.map((p) => p[k]))) / 2;
        const ahead = (z - M.z) * 1000, off = Math.hypot(M.x - mid(0), M.y - mid(1)) * 1000;
        if (ahead < -0.5 || ahead > 17) say('starts ' + ahead.toFixed(1) + ' mm ahead of the drawn end');
        if (off > 3.5 && (m || !uneven.includes(gun))) say(off.toFixed(1) + ' mm off the bore');
        if (worldGunGeometry(d.key).muzzle.distanceTo(M) > 0.0005) say('another point on the gun other people see');
        if (m && ATT[m].mods.silent && !(d.silent && !d.loud && /_s$/.test(d.sound) && gunSndOf(d.sound).sup && d.feel.flash < 0.35 && !efcTracerEvery(d) && !efcOwnShot(gunSndOf(d.sound)))) say('a suppressor that does not silence');
        if (att.length || I.efcCase === null) continue;
        const E = I.eject.getWorldPosition(new THREE.Vector3()), way = I.efcCase || [1.8, 1.4, 0.4], side = Math.abs(way[0]) > 1 ? new THREE.Vector3(Math.sign(way[0]), 0, 0) : new THREE.Vector3(0, Math.sign(way[1]), 0);
        if (side.x && side.x * E.x < 0) say('cases leave on the wrong side');
        const hit = new THREE.Raycaster(E.clone().addScaledVector(side, 0.3), side.clone().negate()).intersectObject(I.group, true).filter((h) => h.object.visible)[0];
        const gap = hit ? (hit.distance - 0.3) * 1000 : null; // out of the gun: plus
        if (gap === null && E.y < 0.044) say('no gun where the cases leave'); else if (gap !== null && (gap < -20 || gap > 16)) say('cases leave ' + gap.toFixed(0) + ' mm off the surface');
      }
    }
    // the cases themselves, the brake's side jets, the tracer's trail
    const kick = (gun, att = []) => { const d = weaponDef(gun, att); vmEquip(d); vmKick(d, false); const i = VM.shellIdx; vmShell(d); return { shell: VM.shellIdx !== i, v: VM.shells[i].v.toArray(), jet: FXT.flashS.offset.x }; };
    const c = { ak: kick('ak47'), pkm: kick('pkm'), bren: kick('bren'), rev: kick('revolver'), rpg: kick('rpg'), brake: kick('m4', ['gun_brake']), hider: kick('m4', ['gun_prong']) };
    EFC_TRACER.list.length = 0; Settings.efcTracers = true;
    efcTracerAdd(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, -80), null); efcTracerUpdate(0.1);
    const C = efcTracerMesh().geometry.attributes.color.array, trail = Math.max(C[24], C[25], C[26]); EFC_TRACER.list.length = 0; // quad 3: the trail's front end
    return { bad, builds, c, trail };
  });
  assert.deepEqual(r.bad, []); assert.ok(r.builds > 150, 'builds: ' + r.builds);
  console.log('ok   ' + r.builds + ' builds: shots start on the bore at the fitted end, suppressors silence, cases leave from the port');
  assert.ok(r.c.ak.shell && r.c.ak.v[0] > 1, 'AK cases go right'); assert.ok(r.c.pkm.v[0] < -1, 'PKM cases go left'); assert.ok(r.c.bren.v[1] < -0.5, 'Bren cases drop');
  assert.ok(!r.c.rev.shell && !r.c.rpg.shell, 'no case from the revolver or the RPG'); assert.ok(r.c.brake.jet === 0.5 && r.c.hider.jet === 0, 'side jets with a brake only');
  assert.ok(r.trail > 0.3, 'the tracer has its trail: ' + r.trail);
  console.log('ok   PKM left, Bren down, none from revolver and RPG; side jets with a brake; tracer trail lit');
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
