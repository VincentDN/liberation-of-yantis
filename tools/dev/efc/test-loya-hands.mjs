/* First-person hands and reloads (S62: 76g to 76j). Every gun: both reloads and the inspection run to the end with finite, continuous
   hands; the magazine is back home; at rest and aiming every fingertip and both thumbs lie on the gun (76k), no thumb stands up; the charging handle was cut out, is really pulled, with a hand on it, and ends where it began.
   Usage: node tools/dev/efc/test-loya-hands.mjs [part/parts | gun,gun | gun~part.part] */
import { openGame, startSolo } from './harness.mjs';
const [part, parts] = (/^\d+\/\d+$/.test(process.argv[2] || '') ? process.argv[2] : '1/1').split('/').map(Number), only = /^[a-z]/.test(process.argv[2] || '') ? process.argv[2].split(',') : null;
const { browser, page, errors } = await openGame({ w: 320, h: 180, settings: { quality: 'low', efcLens: false } });
let bad = 0;
const check = (ok, name, detail = '') => { if (!ok) bad++; if (!ok || !detail) console.log(`${ok ? 'ok' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`); };
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const all = await page.evaluate(() => Object.keys(WEAPONS).filter((k) => WEAPONS[k].model && GUN_MODELS[WEAPONS[k].model] && !['knife', 'grenade'].includes(WEAPONS[k].fam)));
  const S = await page.evaluate(() => {
    const g = handGeometry(1, null, null), lo = efcHandGeometryBase !== handGeometry;
    return { tris: g.index.count / 3, uv: !!g.attributes.uv, skin: !!g.attributes.skinWeight, lo, hip: VM_HIP.rifle.join(), ak: EFC_HOLD.ak.hip.join(), table: Object.keys(EFC_GUNWORK).filter((k) => !GUN_MODELS[k] && (k !== 'mosin' || typeof EFC_MOSIN !== 'undefined') && (k !== 'pp19' || efcPp19Url())) }; // the Mosin's model comes with its own file (18i)
  });
  check(S.tris > 400 && S.tris < 1500 && S.uv && S.skin && S.lo, 'low-poly glove in use', '');
  check(S.hip === '0.13,-0.15,-0.28,0.07,0.12,-0.04' && S.ak !== S.hip, 'resting pose: shared one as before 10 Dec, AKs keep theirs');
  check(!S.table.length, 'every line of EFC_GUNWORK names a gun', S.table.join());
  const builds = ['ak47~ak_heavy.paint_grey', 'ak47~ak_long', 'ak47~agrip', 'ak47~ak_railhg.agrip', 'ak47~ak_long.vgrip', 'sks~sks_30.sks_pistol.sks_fold', 'm4~m4_drum.m4_quad.vgrip', 'spear~spear_25.spear_short.agrip', 'rpk~red.rpk_rail.vgrip.rpk_waffle.rpk_grip', 'stg44~red.stg_short.vgrip.stg_poly.stg_groove', 'draco~drc_rail.vgrip', 'draco~drc_ak15.drc_cover.drc_grip.drc_stock.drc_mag', 'sak21~holo.sak_rubber.sak_prs.sak_drum', 'sak21~acog.agrip.sak_cnc.sak_40']; // workbench guns (18i to 18m) are held and loaded like the plain ones
  for (const id of only || all.concat(builds).filter((id, i) => i % parts === part - 1)) {
    const r = await page.evaluate((id) => {
      for (const e of entities) if (!e.isPlayer) e.off = true;
      Settings.efcBodycam = false;
      const tick = (n = 1) => { for (let i = 0; i < n; i++) { PL.ent.health = 100; matchTick(1 / 60, false); } };
      PL.reload = null; PL.ent.arms = makeArms([weaponDefByKey(id)]); VM.action = null; vmEquip(curW().def); tick(20);
      const m = VM.cur, H = EFC_GUNWORK[m.model], d = curW().def, out = { box: !!H?.box || !!m.efcStg, cut: !!m.efcCharge, runs: [] };
      const at = (arm) => arm.hand.position.clone().applyMatrix4(VM.holder.matrix);
      const run = (kind) => {
        const o = { kind, jump: 0, nan: false, pull: 0, reach: 9, n: 0, spare: false };
        PL.reload = null; VM.action = null; tick(6);
        const w = curW(); w.reserve = 200;
        if (kind === 'inspect') vmStartAction('inspect', d.fam === 'pistol' ? INSPECT_PISTOL.dur : INSPECT_LONG.dur); else { w.mag = kind === 'empty' ? 0 : 2; startReload(); }
        let pl = null, pr = null;
        do {
          tick(); o.n++;
          const L = at(VM.arms.L), R = at(VM.arms.R);
          if (![L, R].every((v) => Number.isFinite(v.x + v.y + v.z))) o.nan = true;
          if (pl) { const j = Math.max(L.distanceTo(pl), R.distanceTo(pr)); if (j > o.jump) { o.jump = j; o.at = +(o.n / 60).toFixed(2); } }
          pl = L; pr = R; o.spare ||= !!m.spare?.visible || Object.values(m.efcStrip || {}).some((g) => g.visible);
          const c = m.efcCharge ? m.efcCharge.position.z : 0;
          if (H?.at && c > (H.run || 0) * 0.3 && VM.rlT?.charge) {
            const p = new V3(...H.at); p.z += c;
            if (c > o.pull) { o.pull = c; o.reach = Math.min(VM.arms.L.hand.position.distanceTo(p), VM.arms.R.hand.position.distanceTo(p)); }
          }
        } while ((VM.action || PL.reload || PL.ent.ctl?.reload) && o.n < 900);
        tick(30);
        o.home = m.tubeFed || (m.mag.visible && m.mag.position.distanceTo(m.magHome) < 1e-6); o.charge = m.efcCharge ? Math.abs(m.efcCharge.position.z) : 0;
        o.mag = w.mag; out.runs.push(o);
      };
      run('norm'); run('empty'); run('inspect');
      // how far each fingertip and thumb is from the gun as drawn, hip then aimed (mm); a pistol's left fingers lie on the right hand's, the little finger hangs below an angled foregrip
      out.grip = [];
      for (const ads of [false, true]) {
        PL.reload = null; VM.action = null; PL.adsWant = ads; EFC_FINGERS.wave = -1; EFC_FINGERS.next = 99; tick(50); vmScene.updateMatrixWorld(true);
        const inv = m.group.matrixWorld.clone().invert(), S = gripShapes(m), end = (o, l) => o.localToWorld(new V3(0, 0, -l)).applyMatrix4(inv);
        for (const n of ['R', 'L']) {
          const u = VM.arms[n].hand.userData, f = S[n][S[n].length - 1].field, gap = (p) => efcGripFieldAt(f, p) * 1000, pistol = m.kind === 'pistol';
          u.fingers.forEach((g, i) => {
            if ((n === 'R' && i === 0) || (n === 'L' && pistol)) return;
            const v = gap(end(g.tip, FINGERS[i].L[2] * 0.8)); if (v > (i === 3 && /agrip/.test(id) ? 30 : 20) || v < -0.5) out.grip.push(`${ads ? 'aim' : 'hip'} ${n} finger ${i} ${v.toFixed(0)} mm`);
          });
          const t = end(u.tt, THUMB.L[2] * 0.7), v = gap(t), up = (t.y - u.tm.getWorldPosition(new V3()).applyMatrix4(inv).y) * 1000;
          if (v > (pistol ? 35 : 22) || v < -1) out.grip.push(`${ads ? 'aim' : 'hip'} ${n} thumb ${v.toFixed(0)} mm`);
          if (up > 42) out.grip.push(`${ads ? 'aim' : 'hip'} ${n} thumb stands ${up.toFixed(0)} mm up`);
        }
      }
      PL.adsWant = false; tick(20);
      out.d = d.tube ? 'tube' : 'mag'; out.want = d.mag; out.run = H?.run || 0; out.mags = m.mag.children.length;
      return out;
    }, id);
    const why = r.grip.slice();
    if (r.box && !r.cut) why.push('no charging handle found');
    for (const o of r.runs) {
      if (o.nan) why.push(o.kind + ' not finite');
      if (o.jump > 0.13) why.push(`${o.kind} hand jumps ${(o.jump * 100).toFixed(0)} cm at ${o.at} s`);
      if (o.n >= 900) why.push(o.kind + ' never ends');
      if (!o.home) why.push(o.kind + ' magazine not home');
      if (o.charge > 1e-6) why.push(o.kind + ' handle left back');
      if (o.kind !== 'inspect' && !o.spare && r.want > 1) why.push(o.kind + ' no fresh magazine or round in the hand');
      if (o.kind === 'empty' && r.box && o.pull < r.run * 0.9) why.push(`handle moved ${o.pull.toFixed(3)} of ${r.run}`);
      if (o.kind === 'empty' && r.box && o.reach > 0.13) why.push(`no hand on the handle (${o.reach.toFixed(3)} m)`);
    }
    check(!why.length, id, why.join('; '));
  }
  check(!errors.length, 'no page error', errors.slice(0, 3).join(' | '));
} finally { await browser.close(); }
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
