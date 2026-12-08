// Bake-time only: boots Escape From Claudov headless, builds its raid maps and writes assets/levels/<id>.glb and <id>.json for LoYa.
// Usage: node assets/levels/bake/bake-maps.mjs <path to an Escape From Claudov checkout (branch beta)> [claudov khamsin simoun] [--scatter]
// Needs Playwright with Chromium (audio muted) and Python 3 for EFC's build.py (run when dist/ is missing). Nothing here ships.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { writeGlb } from './bake-glb.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.resolve(HERE, '..');
const args = process.argv.slice(2), EFC = path.resolve(args.find((a) => !a.startsWith('--') && fs.existsSync(a)) || '');
if (!fs.existsSync(path.join(EFC, 'build.py'))) { console.error('usage: node assets/levels/bake/bake-maps.mjs <efc checkout> [ids] [--scatter]'); process.exit(2); }
// LoYa id -> EFC map id, and the English line from EFC's map list
const MAPS = {
  claudov: { efc: 'claudov', brief: 'A sealed industrial port in the cold grey season. The cranes have not moved in months.' },
  khamsin: { efc: 'sable', brief: 'A village crushed by the sun where nothing ever happens. Except today.' },
  simoun: { efc: 'simoun', brief: 'An oasis in the middle of the dunes. Beyond it there is only sand, and those who went to check.' },
};
const ids = args.filter((a) => MAPS[a]);
const want = ids.length ? ids : Object.keys(MAPS), scatter = args.includes('--scatter');
const commit = execFileSync('git', ['-C', EFC, 'rev-parse', 'HEAD']).toString().trim();
if (!fs.existsSync(path.join(EFC, 'dist/index.html'))) execFileSync('python3', ['build.py'], { cwd: EFC, stdio: 'inherit' });
const { openGame, launchEfcBrowser } = await import(pathToFileURL(path.join(EFC, 'tools/dev/efc/harness.mjs')).href);
const browser = await launchEfcBrowser(['--mute-audio']);
const pageCode = ['bake-page.js', 'bake-page-data.js'].map((f) => fs.readFileSync(path.join(HERE, f), 'utf8')).join('\n');

for (const id of want) {
  const t0 = Date.now(), efcId = MAPS[id].efc;
  const { page, errors } = await openGame({ browser, settings: { map: efcId, quality: 'high' }, w: 320, h: 200, noMap: true });
  // keep the geometry arrays after their GPU upload (the engine frees them), then build the map
  await page.evaluate(async (m) => { window.freeArray = function () {}; await mapEnsure(m); }, efcId);
  await page.addScriptTag({ content: pageCode });
  const info = await page.evaluate((o) => loyaBakeInfo(o), { scatter });
  const groups = await page.evaluate(() => loyaBakeGround());
  const n = await page.evaluate(() => loyaBakeGroupCount());
  for (let i = 0; i < n; i++) groups.push(await page.evaluate((k) => loyaBakeGroup(k), i));
  const mats = await page.evaluate(() => LOYA_BAKE.mats.map(({ key, ...m }) => m));
  const nt = await page.evaluate(() => LOYA_BAKE.texs.length), images = [];
  for (let j = 0; j < nt; j++) images.push(await page.evaluate((k) => loyaBakeTexture(k), j));
  const { glb, tris, meshes } = await writeGlb('level-' + id, groups, mats, images);
  fs.writeFileSync(path.join(OUT, id + '.glb'), glb);
  const R = info.raid, inside = (p, b) => p.x > b[0] && p.x < b[3] && p.z > b[2] && p.z < b[5] && (p.y || 0) + 1.2 > b[1] && (p.y || 0) + 0.3 < b[4];
  const spawn = R.inserts.find((p) => !info.col.boxes.some((b) => inside(p, b))) || R.inserts[0];
  const level = {
    id, name: info.name, brief: MAPS[id].brief, source: { project: 'Escape From Claudov', branch: 'beta', commit, map: efcId },
    half: info.half, bounds: info.bounds, spawn: { x: spawn.x, z: spawn.z, y: spawn.y, yaw: spawn.yaw }, inserts: R.inserts,
    extracts: R.extracts, enemies: R.enemies, loot: R.loot, posts: R.posts, marksmanRoofs: R.marksmanRoofs, lamps: R.lamps,
    fog: info.atmo.fog, sky: info.atmo.sky, sunColour: info.atmo.sunColour, sunIntensity: info.atmo.sunIntensity, hemi: info.atmo.hemi,
    ground: info.relief, ramps: info.col.ramps, boxes: info.col.boxes,
  };
  fs.writeFileSync(path.join(OUT, id + '.json'), JSON.stringify(level).replace(/\],\[/g, '],\n['));
  const mb = (b) => (b / 1048576).toFixed(2) + ' MB';
  console.log(`${id} (${efcId}): ${mb(glb.length)} glb, ${meshes} meshes, ${tris} tris, ${images.length} textures, ${info.col.boxes.length} boxes ` +
    `(${info.col.rayOnly} bullet-only left out), ${R.enemies.length} enemies, ${R.loot.length} loot, ${R.extracts.length} extracts, relief ${!!info.relief}, ` +
    `skipped ${JSON.stringify(info.skipped)}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  if (errors.length) console.log('page errors:', errors.slice(0, 5).join('\n'));
  await page.close();
}
await browser.close();
