// Things that could once be walked or shot through on the country maps are solid: concrete barriers, bunk beds, roof tanks, chimneys, the
// chapel bell; and every locker indoors stands with its back to a wall, clear in front.
// node tools/dev/efc/test-loya-solid-things.mjs [map ...]
import { openGame } from './harness.mjs';
const maps = process.argv.length > 2 ? process.argv.slice(2) : ['roadblock', 'river', 'convoy', 'forest']; let bad = 0;
const { browser, page, errors } = await openGame({ settings: { map: maps[0] }, noMap: true });
for (const map of maps) {
  const r = await page.evaluate(async (id) => {
    const seen = { bunk: 0, solarHeater: 0, waterTank: 0, jersey: 0 }, soft = [], P0 = DECOR.place, spots = [], v = new V3();
    const kinds = new Map([[PF.tpBunk(), ['bunk', 1.4]], [PF.solarHeater(), ['solarHeater', 1.4]], [PF.waterTank(), ['waterTank', 1]]]);
    DECOR.place = function (pf, x, y, z, ...a) { const k = kinds.get(pf) || (pf && pf === PF.jersey(3) ? ['jersey', 0.5] : null); if (k) { v.set(x, y + k[1], z).applyMatrix4(this.m); spots.push([k[0], v.x, v.y, v.z]); } return P0.call(this, pf, x, y, z, ...a); };
    try { await mapEnsure(id); } finally { delete DECOR.place; if (DECOR.place !== P0) DECOR.place = P0; }
    const hit = (x, y, z, r = 0.03) => COL.some((b) => x + r > b.x0 && x - r < b.x1 && y + r > b.y0 && y - r < b.y1 && z + r > b.z0 && z - r < b.z1);
    for (const [k, x, y, z] of spots) { seen[k]++; if (!hit(x, y, z) && !hit(x, gy0(x, z) + y, z)) soft.push(`${k} at ${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}`); }
    const lockers = [];
    efcCall('map:data').containers.forEach((c, i) => {
      if (c.kind !== 'locker' || !hit(c.x, (c.y || 0) + 2.8, c.z, 0.9)) return; // out in the open
      const y = (c.y || 0) + 1, s = Math.sin(c.yaw), q = Math.cos(c.yaw);
      if (!hit(c.x - s * 0.36, y, c.z - q * 0.36)) lockers.push(`locker ${i}: no wall behind`);
      if (hit(c.x, y, c.z)) lockers.push(`locker ${i}: inside something`);
      if (hit(c.x + s * 0.75, y, c.z + q * 0.75, 0.25)) lockers.push(`locker ${i}: door blocked`);
    });
    return { seen, bad: soft.concat(lockers) };
  }, map);
  console.log(`${r.bad.length ? 'FAIL' : 'ok  '} ${map} ${JSON.stringify(r.seen)} ${r.bad.join('; ')}`); bad += r.bad.length;
}
if (errors.length) { console.log('page errors', errors.slice(0, 3)); bad++; }
await browser.close(); process.exit(bad ? 1 : 0);
