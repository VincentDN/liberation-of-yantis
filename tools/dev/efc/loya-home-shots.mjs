// Pictures of the camp you walk through (98i, 98j, 98k): a made-up campaign, then what the player sees.
// Usage: python3 build.py; node tools/dev/efc/loya-home-shots.mjs <out prefix> [w] [h] [quality] [views, comma separated]   SCALE=2 for twice the pixels, AT=<settlement> for a camp that has moved, WX=rain|fog, DAY=1 for people just hurt and just joined, TALK=<line id of 98p2 or 98o> for two who say it, WOMEN=0: without the women's bodies (93n), FIT=1: nobody wounded
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';
import { homeSave, homeDaySave } from './loya-home-save.mjs';
const prefix = process.argv[2] || '/tmp/home', w = +(process.argv[3] || 1280), h = +(process.argv[4] || 720), quality = process.argv[5] || 'medium', only = (process.argv[6] || '').split(',').filter(Boolean);
const save = process.env.DAY ? homeDaySave() : homeSave(); if (process.env.FIT) for (const f of Object.values(save.band.fighters)) f.wounded = false;
mkdirSync(path.dirname(prefix), { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio', ...(process.env.SCALE ? [`--force-device-scale-factor=${process.env.SCALE}`] : [])]);
const { page, errors } = await openGame({ browser, w, h, hash: `#camp=The%20camp${process.env.AT ? '&at=' + process.env.AT : ''}${process.env.WX ? '&wx=' + process.env.WX : ''}`, noMap: true, settings: { map: 'simoun', quality, mode: 'raid' }, init: `localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(save))});${process.env.WOMEN === '0' ? "localStorage.setItem('loya-women', 'off');" : ''}` });
// name: [from x, z, look x, y, z, y above the floor (when not on the ground)]
const FARM = {
  arrive: [39, 6.2, 41, 1.9, 17], fire: [40.4, 11.4, 41, 1.5, 19], beam: [48.6, 15.4, 50, 3.0, 20.6], wounded: [51.2, 14.6, 55, 0.5, 15.2], map: [43.0, 14.1, 44.9, 0.7, 13.4], rack: [40.6, 18.0, 42, 0.8, 21], back: [44.6, 19.4, 37, 1.6, 10], top: [38.6, 9.8, 47, 1, 18],
}, FORT = {
  arrive: [-2.6, -4.4, -14, 1.7, -0.4], fire: [-14.2, -5.2, -14.4, 1.6, 4], beam: [-12.6, 1.8, -14, 3.0, 6], wounded: [-13.6, 13.8, -14.4, 0.7, 17.1], map: [-14.7, -3.3, -14.6, 0.7, -5.3], rack: [-17.6, 1.9, -19.3, 0.8, 5.1], back: [-19.6, 2.8, -6, 2.2, -2.5],
};
const COAST = {
  arrive: [-66.4, 15.6, -72.5, 3.6, 26], fire: [-72.4, 21.4, -71.6, 3.6, 30], beam: [-68.4, 27.4, -69, 4.6, 31.5], wounded: [-68, 25.6, -64.4, 2.7, 25.6], map: [-72.8, 22.9, -73.2, 2.8, 20.9], sea: [-67.4, 28.4, -80, 3.2, 23], boats: [-72.6, 21.6, -77.4, 2.4, 18.2], top: [-64, 20.4, -73, 3, 27],
}, HILLS = {
  arrive: [-14.6, 36.8, -28, 1.7, 37], fire: [-30.4, 33.0, -30, 1.8, 40], beam: [-27.6, 35.4, -28, 2.5, 39.5], wounded: [-26.6, 41.6, -24.6, 0.6, 43.4], map: [-32.8, 36.4, -34.7, 0.7, 37.2], desk: [-28.6, 33.0, -34.4, 0.9, 37.4], gable: [-19.8, 39.4, -23, 0.8, 43], valley: [-31.6, 38.4, -26, 1.4, 28], back: [-35.4, 36.4, -24, 1.6, 36.6],
};
const V = { 'fort-orion': FORT, myrtia: COAST, 'agia-marina': COAST, lithia: HILLS, vrisi: HILLS }[process.env.AT] || (process.env.AT ? FARM : {
  arrive: [-4.6, 19.6, 11, 5.3, 20.4], fire: [9.3, 13.2, 10.2, 5.0, 21], guitar: [8.5, 16.1, 9.7, 4.55, 19.75], beam: [10.9, 22.2, 11.6, 5.75, 26],
  faces: [8.3, 15.3, 10.4, 4.5, 18.6], wounded: [28.4, 20.0, 30.9, 4.35, 21.2], hall: [28.0, 18.0, 28.2, 4.6, 14], gate: [-12.6, 22.6, -10.6, 4.9, 21.4], back: [12.9, 25.0, 9, 4.6, 17], map: [7.6, 20.1, 7.3, 4.35, 21.9], desk: [4.6, 18.6, 8.4, 4.6, 24], rack: [14.6, 22.3, 15.5, 4.35, 25.1], bread: [12.9, 14.9, 13.45, 4.3, 16.3], cloth: [0.6, 19.6, 6, 6.3, 19.2], lineback: [11.2, 21.6, 5.9, 6.4, 19], stand: [11.6, 20.6, 13.2, 5, 22.2],
});
try {
  await page.waitForFunction(() => EFC_HOME.on && MATCH.state === 'playing' && EFC_RAID.state === 'live', null, { timeout: 500000, polling: 500 });
  await page.evaluate(() => {
    EFC.loya.test = true; window.requestAnimationFrame = () => 0;
    window.look = (x, y, z) => { const p = PL.ent.pos; PL.yaw = PL.ent.yaw = Math.atan2(-(x - p.x), -(z - p.z)); PL.pitch = Math.atan2(y - p.y - 1.62, Math.hypot(x - p.x, z - p.z)); };
    window.put = (x, z) => { PL.ent.pos.copy(efcDefFloor(x, z)); PL.ent.pos.x = x; PL.ent.pos.z = z; PL.ent.vel.set(0, 0, 0); };
    window.SNAP = (f) => { for (let i = 0; i < 40; i++) { f(); matchTick(1 / 30, i > 34); } f(); for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); renderFrame(1 / 30); } return { tris: renderer.info.render.triangles, folk: EFC_FOLK.list.length, say: document.querySelector('.efc-home-p').textContent, talk: document.querySelector('#efcTalk').textContent }; };
  });
  for (const [name, v] of Object.entries(V)) {
    if (only.length && !only.includes(name)) continue;
    const i = await page.evaluate(([v, talk]) => {
      put(v[0], v[1]); const l = EFC_CAMP_LINES.concat(EFC_WAR_LINES).find((q) => q.id === talk), L = EFC_FOLK.list.filter((q) => q.by && q.pose !== 'guitar'); efcBanterClear();
      if (l) EFC_FOLK.convo = { lines: l.talk.map(([a, t]) => [a, efcWarFill(t, { town: 'Vrisi', name: 'Vera' })]), i: 0, who: [L[1], L[2]], at: 0 };
      return SNAP(() => { put(v[0], v[1]); look(v[2], v[3], v[4]); }); }, [v, process.env.TALK]);
    await page.screenshot({ path: `${prefix}_${name}.png`, timeout: 300000 }); console.log(name, JSON.stringify(i));
  }
  if (process.env.DAY && (!only.length || only.includes('bedside'))) { // whoever was just hurt, and the friend by the bed
    const v = await page.evaluate(() => { const e = EFC_FOLK.list.find((q) => q.p === (EFC_DAY.now.patient || EFC_DAY.now.hurt[0])), h = Math.sign(Math.sin(e.yaw)); return [e.pos.x - h * 0.5, e.pos.z + (e.pos.z > 17 && e.up > 0.5 ? -1.1 : 1.05), e.pos.x + h * 0.6, e.pos.y + e.up + 0.2, e.pos.z]; });
    console.log('bedside', JSON.stringify(await page.evaluate((v) => SNAP(() => { put(v[0], v[1]); look(v[2], v[3], v[4]); }), v))); await page.screenshot({ path: `${prefix}_bedside.png`, timeout: 300000 });
  }
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
