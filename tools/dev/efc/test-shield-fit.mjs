// S11 (16 Dec 2026): a Shield Warden walking along a wall or into a corner keeps his plate out of it (83d-efc-shield-fit.js). Finds wall
// spots on Claudov, stands a Shield Warden there with the wall on his left (the shield side) and then facing it, and checks that the
// default plate would cut into the wall while the fitted plate (mesh and bullet plate) stays clear. Run: node tools/dev/efc/test-shield-fit.mjs
import assert from 'node:assert/strict';
import { openGame, startSolo, simRun } from './harness.mjs';

const { browser, page, errors } = await openGame({ settings: { map: 'claudov' } });
try {
  await startSolo(page);
  const spots = await page.evaluate(() => {
    GPUX.halt = true;
    const out = [], dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let i = 0; i < NAV.count && out.length < 6; i += 7) {
      if (NAV.comp[i] !== NAV.mainComp) continue;
      const x = NAV.nx[i], y = NAV.ny[i], z = NAV.nz[i];
      for (const [dx, dz] of dirs) {
        const h = rayWorld(x, y + 1.1, z, dx, 0, dz, 1.2, 2);
        if (!h || h.t < 0.42 || h.t > 0.8 || Math.abs(h.ny) > 0.2) continue;
        if (Math.abs(h.nx * dx + h.nz * dz) < 0.95) continue; // a straight wall
        out.push({ x, y, z, wx: dx, wz: dz, d: +h.t.toFixed(2) }); break;
      }
    }
    return out;
  });
  assert.ok(spots.length >= 3, 'wall spots found ' + spots.length);
  const r = await page.evaluate((spots) => {
    for (const o of entities) if (!o.isPlayer) { o.off = true; o.alive = false; o.respawnT = Infinity; if (o.model) o.model.root.visible = false; }
    const b = entities.find((e) => e.squad === 'w');
    b.off = false; b.alive = true; b.model.root.visible = true; efcCall('shield:make', b); efcShwArm(b);
    const clearPlate = (P) => { // the plate's four corners, seen from his chest
      for (const u of [-1, 1]) for (const yy of [P.ya + 0.3, P.yb - 0.3]) {
        const px = P.cx + P.rx * u * EFC_SHW.w / 2 + P.nx * 0.04, pz = P.cz + P.rz * u * EFC_SHW.w / 2 + P.nz * 0.04;
        if (!lineClear(new V3(b.pos.x, yy, b.pos.z), new V3(px, yy, pz))) return false;
      }
      return true;
    };
    const res = [];
    for (const s of spots) for (const mode of ['along', 'facing']) {
      // along: the wall on his left (his right is -wall dir), walking parallel; facing: he looks straight at it
      const yaw = mode === 'facing' ? Math.atan2(-s.wx, -s.wz) : Math.atan2(s.wz, -s.wx); // his right axis (cos yaw, -sin yaw) points away from the wall
      b.pos.set(s.x, s.y, s.z); b.yaw = b.lookYaw = b.efcShwYaw = yaw; b.crouchAmt = 0; b.efcShwFit = null;
      const plain = clearPlate(efcShwPlate(b.pos.x, b.pos.y, b.pos.z, yaw, 0, {}));
      efcShwFit(b, 1 / 30);
      const fit = efcShwPlate(b.pos.x, b.pos.y, b.pos.z, yaw, 0, {}, b.efcShwFit), ok = clearPlate(fit);
      // the bullet plate follows the fit: a ray from the front still meets it
      const front = new V3(fit.cx + fit.nx * 3, b.pos.y + 1.1, fit.cz + fit.nz * 3), hit = efcShieldRay(null, front, new V3(-fit.nx, 0, -fit.nz), 6);
      res.push({ mode, d: s.d, plain, ok, f: +b.efcShwFit.f.toFixed(2), s: +b.efcShwFit.s.toFixed(2), ray: !!hit && hit.e === b });
    }
    // in the open the plate stays where it was
    b.pos.set(0, 0, 0); b.efcShwFit = null;
    let open = null;
    for (let i = 0; i < NAV.count && !open; i += 11) {
      const x = NAV.nx[i], y = NAV.ny[i], z = NAV.nz[i];
      if (NAV.comp[i] === NAV.mainComp && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dz]) => !rayWorld(x, y + 1.1, z, dx, 0, dz, 3, 2))) open = [x, y, z];
    }
    b.pos.set(...open); efcShwFit(b, 1 / 30);
    return { res, open: { f: b.efcShwFit.f, s: b.efcShwFit.s } };
  }, spots);
  const clipped = r.res.filter((q) => !q.plain);
  assert.ok(clipped.length >= 2, 'the default plate cuts into the wall at some spots ' + JSON.stringify(r.res));
  assert.ok(r.res.every((q) => q.ok), 'the fitted plate is clear of the wall everywhere ' + JSON.stringify(r.res));
  assert.ok(r.res.every((q) => q.ray), 'bullets still meet the fitted plate ' + JSON.stringify(r.res));
  assert.ok(Math.abs(r.open.f - 0.5) < 1e-6 && Math.abs(r.open.s + 0.27) < 1e-6, 'in the open the plate is unchanged ' + JSON.stringify(r.open));
  await simRun(page, 1);
  assert.deepEqual(errors, []);
  console.log('Shield fit passed', { spots: r.res.length, clipped: clipped.length, sample: r.res.slice(0, 4) });
} finally {
  await browser.close();
}
