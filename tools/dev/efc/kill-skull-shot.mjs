// S61 kill skull contact sheet: the skull and the red kill X over a real raid frame at set times, plus reduced motion.
// node tools/dev/efc/kill-skull-shot.mjs outdir [w h]   Writes full.png and t<ms>.png crops of the centre. Muted.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, launchEfcBrowser } from './harness.mjs';

const dir = path.resolve(process.argv[2] || 'kill-skull'), w = Number(process.argv[3] || 1920), h = Number(process.argv[4] || 1080);
mkdirSync(dir, { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w, h });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  await page.evaluate(() => { for (let i = 0; i < 10; i++) matchTick(1 / 30, false); renderFrame(0); renderFrame(0); });
  const clip = { x: w / 2 - 60, y: h / 2 - 45, width: 120, height: 90 };
  const at = (ms) => page.evaluate((ms) => {
    for (const a of document.getAnimations()) if (/^efc(Skull|HitX)/.test(a.animationName)) { a.pause(); a.currentTime = ms; }
  }, ms);
  const kill = () => page.evaluate(() => { efcHitXShow(false, true); efcSkullShow(); return document.getElementById('efcSkull').getBoundingClientRect().toJSON(); });
  console.log(await kill());
  for (const ms of [130, 300, 350, 420, 500, 700, 900, 1050]) { await at(ms); await page.screenshot({ path: `${dir}/t${ms}.png`, clip, timeout: 300000 }); }
  await at(420); await page.screenshot({ path: `${dir}/full.png`, timeout: 300000 });
  await page.emulateMedia({ reducedMotion: 'reduce' }); await kill(); await at(420);
  await page.screenshot({ path: `${dir}/reduced.png`, clip, timeout: 300000 });
  console.log('kill skull shots', dir, errors.length ? errors : '');
} finally { await browser.close(); }
