// Headless muted check of the operator screen (not part of npm test): enters it at the 5 jam sizes, edits looks and kit, saves screenshots.
// node tests/unit/operator-screen.e2e.mjs [outDir]   (until core wires 'prepare' -> operator, it mounts the screen through the __loya hook)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const OUT = process.argv[2] || 'build/operator';
mkdirSync(OUT, { recursive: true });
const SIZES = [[1024, 640], [1280, 720], [1920, 1080], [2560, 1440], [3440, 1440]];
const server = spawn(process.execPath, ['tools/serve.mjs', '8134'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 400));
const browser = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let failed = 0;
const fail = (m) => { failed++; console.error('FAIL', m); };

for (const [width, height] of SIZES) {
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('http://localhost:8134/');
  await page.waitForFunction(() => window.__loya);
  await page.evaluate(async () => {
    const g = window.__loya;
    g.go('start');
    const op = await import(new URL('src/scene-operator.js', location.href).href);
    g.current?.exit?.(g); g.ui.replaceChildren(); g.current = op; g.screen = 'operator'; document.body.dataset.screen = 'operator';
    op.enter(g, { region: 'ilyra', level: 'roadblock' });
    await op.ready();
  });
  await page.getByRole('button', { name: 'Ready up' }).waitFor();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/operator-${width}x${height}.png` });
  const box = await page.getByRole('button', { name: 'Ready up' }).boundingBox();
  if (!box || box.x < 0 || box.y + box.height > height) fail(`${width}x${height}: Ready up off screen`);
  if (width === 1920) {
    await page.getByRole('button', { name: 'Edit rebel' }).click();
    await page.getByRole('radio', { name: 'Boonie hat' }).click();
    await page.getByRole('radio', { name: 'Washed denim shirt' }).click();
    const looks = await page.evaluate(() => window.__loya.campaign.rebels[0].looks);
    if (looks.hat !== 'boonie' || looks.shirt !== 'denim') fail(`looks not saved on the rebel: ${JSON.stringify(looks)}`);
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${OUT}/operator-edit-rebel.png` });
    await page.getByRole('button', { name: 'Done' }).click();
    await page.getByRole('button', { name: 'Teo' }).click();
    if ((await page.locator('.op-name').textContent()) !== 'Teo') fail('rebel switch');
  }
  if (errors.length) fail(`${width}x${height}: console errors: ${errors.join(' | ')}`);
  console.log(`${width}x${height}: ok`);
  await page.close();
}
await browser.close();
server.kill();
if (failed) process.exit(1);
console.log('operator screen ok');
