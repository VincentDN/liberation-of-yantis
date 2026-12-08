// Headless, muted smoke test: renders within 30 s at the jam's window sizes and plays title -> raid -> liberation of a region.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // CI installs it; the cloud box has it globally
import { spawn } from 'node:child_process';

const SIZES = [[1024, 640], [1280, 720], [1920, 1080], [2560, 1440], [3440, 1440]];
const server = spawn(process.execPath, ['tools/serve.mjs', '8131'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 400));
const browser = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let failed = 0;
const fail = (msg) => { failed++; console.error('FAIL', msg); };

for (const [width, height] of SIZES) {
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const t0 = Date.now();
  await page.goto('http://localhost:8131/');
  await page.waitForFunction(() => {
    const c = document.getElementById('view');
    const gl = c.getContext('webgl2');
    if (!gl) return false;
    const px = new Uint8Array(4);
    gl.readPixels(c.width >> 1, c.height >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return px[0] + px[1] + px[2] > 30;
  }, null, { timeout: 30000 }).catch(() => fail(`${width}x${height}: nothing rendered within 30 s`));
  const ms = Date.now() - t0;
  const visible = await page.locator('button', { hasText: 'New campaign' }).isVisible();
  if (!visible) fail(`${width}x${height}: New campaign button not visible`);
  if (width === 1920) {
    await page.getByRole('button', { name: 'New campaign', exact: true }).click();
    for (let i = 0; i < 3; i++) {
      await page.getByRole('button', { name: 'Raid Ilyra Forest', exact: true }).click();
      await page.getByRole('button', { name: 'Extract', exact: true }).click();
      await page.getByRole('button', { name: 'Back to the island', exact: true }).click();
    }
    const free = await page.locator('li', { hasText: 'Ilyra Forest: free' }).count();
    if (free !== 1) fail('Ilyra Forest not freed after three extractions');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('loya-save-v1')).regions.ilyra.owner);
    if (saved !== 'resistance') fail('save does not hold the freed region');
  }
  if (errors.length) fail(`${width}x${height}: console errors: ${errors.join(' | ')}`);
  console.log(`${width}x${height}: first render check in ${ms} ms`);
  await page.close();
}
await browser.close();
server.kill();
if (failed) process.exit(1);
console.log('smoke ok');
