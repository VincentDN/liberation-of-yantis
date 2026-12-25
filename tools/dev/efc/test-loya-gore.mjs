// LoYa S44 + gore ramp (56c-efc-loya-gore.js): a kill throws the big burst, a pool spreads under the body, hits throw more blood,
// the Heavy blood setting off gives Claudov's level back. GORE_SHEET=1 writes a contact sheet to outbound/wip-images/<UTC>-loya-gore.png.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, REPO } from './harness.mjs';

const W = 640, H = 360;
const { browser, page, errors } = await openGame({ w: W, h: H, settings: { quality: 'medium', map: process.env.GORE_MAP || 'claudov' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const setup = await page.evaluate(() => {
    for (let i = 0; i < 15; i++) matchTick(1 / 30, false);
    const me = PL.ent, bots = entities.filter((e) => !e.isPlayer && e.alive);
    window.__bots = bots; window.__away = () => { for (const b of entities) if (!b.isPlayer && b !== window.__cur) b.off = true; };
    let spot = null; const p0 = me.pos.clone(); let seed = 7; const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
    // an open, flat place near the start: player and soldier 5 to 7 m apart, nothing in between, open sky above both
    for (let k = 0; k < 400 && !spot; k++) {
      const px = p0.x + rnd(-40, 40), pz = p0.z + rnd(-40, 40), py = groundHeight(px, pz, 60);
      const yaw = rnd(0, Math.PI * 2), r = rnd(4.5, 5.5), x = px - Math.sin(yaw) * r, z = pz - Math.cos(yaw) * r, y = groundHeight(x, z, 60);
      if (![[px, pz], [x, z]].every(([a, b]) => { const n = navNode(a, gy0(a, b), b); return n >= 0 && NAV.comp[n] === NAV.mainComp && hyp(NAV.nx[n] - a, NAV.nz[n] - b) < 1.5; })) continue; // on the map: beyond its edge wall a body is pushed back inside and hangs there
      let flat = true; for (let f = 0.1; f < 1; f += 0.1) flat = flat && Math.abs(groundHeight(px + (x - px) * f, pz + (z - pz) * f, 60) - py) < 0.35;
      if (!flat || py < -0.5 || Math.abs(y - py) > 0.3 || rayWorld(px, py + 1, pz, 0, 1, 0, 20) || rayWorld(x, y + 1, z, 0, 1, 0, 20)) continue;
      if (!lineClear(new V3(x, y + 1.2, z), new V3(px, py + 1.6, pz)) || !lineClear(new V3(x, y + 0.3, z), new V3(px, py + 0.3, pz))) continue;
      spot = { x, y, z, yaw }; me.pos.set(px, py, pz);
    }
    window.__spot = spot; window.__me = [me.pos.x, me.pos.y, me.pos.z];
    return { spot: !!spot, bots: bots.length };
  });
  assert.ok(setup.spot && setup.bots >= 2, JSON.stringify(setup));
  // kill one bot with the setting on/off; returns particle counts and the logged events after `after` seconds
  const kill = (o) => page.evaluate((o) => {
    Settings.efcGore = o.on; EFC_LGORE.log = [];
    const s = window.__spot, me = PL.ent, bot = window.__bots[o.i]; window.__cur = bot; bot.off = false; window.__away();
    me.pos.set(...window.__me); me.vel.set(0, 0, 0); me.health = 100; me.protT = 0;
    bot.pos.set(s.x, s.y, s.z); bot.vel.set(0, 0, 0); bot.yaw = s.yaw + Math.PI; bot.target = null; bot.health = 100;
    PL.yaw = me.yaw = s.yaw; PL.pitch = me.pitch = -0.16; PL.vrollP = 0; me.crouchAmt = 0; me.leanX = 0;
    for (let i = 0; i < 3; i++) { matchTick(1 / 30, false); window.__away(); bot.pos.set(s.x, s.y, s.z); bot.vel.set(0, 0, 0); }
    renderFrame(0); // poses the soldiers (entChest reads the drawn joints)
    const dir = new V3(-Math.sin(s.yaw), 0, -Math.cos(s.yaw)), at = new V3(bot.pos.x, bot.pos.y + 1.2, bot.pos.z);
    const n0 = FX.blood.n, d0 = FX.splats.i;
    camera.position.set(me.pos.x, me.pos.y + 1.6, me.pos.z); // matchTick(dt, false) leaves the camera where the last frame put it
    bloodFx(at, dir, false); const hit = FX.blood.n - n0;
    bot.lastForce = { dir: dir.clone(), mag: 4, lift: 1, part: 'body' };
    for (let k = 0; k < 6 && bot.alive; k++) applyDamage(bot, 300, me, 'test', false, dir);
    const burst = FX.blood.n - n0 - hit;
    for (let t = 0; t < o.after; t += 1 / 30) { matchTick(1 / 30, false); updateFx(1 / 30); window.__away(); }
    let url = null;
    if (o.shot) { renderer.info.reset(); renderer.info.render.frame++; renderFrame(0); url = renderer.domElement.toDataURL('image/png'); }
    return { hit, burst, alive: bot.alive, decals: (FX.splats.i - d0 + FX.splats.max) % FX.splats.max, log: EFC_LGORE.log.map((l) => l.k), url };
  }, o);
  const clear = () => page.evaluate(() => { FX.splats.clear(); FX.blood.n = 0; for (const b of window.__bots) if (!b.alive && b.model) b.model.root.visible = false; });
  const off = await kill({ i: 0, on: false, after: 6 }); await clear();
  const on = await kill({ i: 1, on: true, after: 6 }); await clear();
  assert.equal(off.alive, false); assert.equal(on.alive, false);
  assert.ok(on.hit > off.hit + 8, `hit spray ${on.hit} vs ${off.hit}`);
  assert.ok(on.burst >= 60 && off.burst === 0, `burst ${on.burst} vs ${off.burst}`);
  assert.deepEqual(on.log.filter((k) => k !== 'hit'), ['burst', 'pool', 'pool', 'pool']);
  assert.ok(on.decals > off.decals + 5, `decals ${on.decals} vs ${off.decals}`);
  // developer tuning: rows only in developer mode; burst 0 and pool 0 take those parts out
  const dev = await page.evaluate(() => {
    const root = $('optMenu'), tabs = root.querySelector('.tabs'), tab = OPT_TABS.findIndex(([, L]) => L && L.some((r) => r[1] === 'efcGore'));
    const rows = () => { tabs.children[tab].click(); return [...root.querySelectorAll('.orow input[type=range]')].length; };
    efcDevMode(false); const before = rows(); efcDevMode(true); const after = rows();
    const knobs = EFC_GORE_TUNE.length;
    efcDevMode(false);
    return { before, after, knobs };
  });
  assert.equal(dev.after - dev.before, dev.knobs, JSON.stringify(dev));
  await page.evaluate(() => { Settings.efcGoreBurst = 0; Settings.efcGoreMist = 0; Settings.efcGorePool = 0; });
  const zero = await kill({ i: 6, on: true, after: 6 }); await clear();
  await page.evaluate(() => { for (const [k] of EFC_GORE_TUNE) Settings[k] = 1; });
  assert.equal(zero.burst, 0, 'burst and mist at 0'); assert.deepEqual(zero.log.filter((k) => k === 'pool'), []);
  if (process.env.GORE_SHEET) {
    const tiles = [];
    const shot = async (label, o) => { const r = await kill({ ...o, shot: true }); tiles.push([label, r.url]); await clear(); };
    await shot('Claudov blood (Heavy blood off), 0.2 s after the kill', { i: 2, on: false, after: 0.2 });
    await shot('LoYa gore, 0.2 s after the kill: the burst', { i: 3, on: true, after: 0.2 });
    await shot('LoYa gore, 0.7 s: mist hangs, drops land', { i: 4, on: true, after: 0.7 });
    await shot('LoYa gore, 6 s: the pool under the body', { i: 5, on: true, after: 6 });
    const png = await page.evaluate(async ([tiles, W, H]) => {
      const L = 26, cv = document.createElement('canvas'); cv.width = W * 2; cv.height = (H + L) * 2;
      const g = cv.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
      for (const [i, [label, url]] of tiles.entries()) {
        const im = new Image(); im.src = url; await im.decode();
        const x = (i % 2) * W, y = Math.floor(i / 2) * (H + L);
        g.drawImage(im, x, y + L, W, H);
        g.fillStyle = '#e5e9e8'; g.font = '15px system-ui, sans-serif'; g.fillText((i + 1) + '. ' + label, x + 8, y + 18);
      }
      return cv.toDataURL('image/png');
    }, [tiles, W, H]);
    const stamp = new Date().toISOString().replace('T', '_').replace(/:/g, '').slice(0, 17);
    const out = path.join(REPO, 'outbound/wip-images', `${stamp}-loya-gore.png`);
    fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(png.split(',')[1], 'base64'));
    console.log('sheet', out);
  }
  assert.deepEqual(errors, []);
  console.log('loya gore ok', JSON.stringify({ off: { ...off, url: undefined }, on: { ...on, url: undefined } }));
} finally { await browser.close(); }
