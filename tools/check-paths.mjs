// Jam upload rules: no absolute or ../ URLs in shipped HTML/CSS/JS, index.html at the root. Exits 1 on a breach.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const SHIP = ['index.html', 'src', 'vendor'];
const bad = [];
const walk = (p) => (statSync(p).isDirectory() ? readdirSync(p).flatMap((f) => walk(join(p, f))) : [p]);
for (const file of SHIP.flatMap(walk).filter((f) => /\.(html|css|m?js)$/.test(f))) {
  const text = readFileSync(file, 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n'); // comments are not URLs
  for (const m of text.matchAll(/(?:src|href)=["']([^"']+)["']|url\(\s*["']?([^"')]+)|from\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']/g)) {
    const u = m[1] || m[2] || m[3] || m[4];
    if (u.startsWith('/') || u.includes('../') || /^[a-z]+:\/\//i.test(u)) bad.push(`${file}: ${u}`);
  }
}
if (!existsSync('index.html')) bad.push('index.html is not at the root');
if (bad.length) { console.error('Path rule breaches:\n' + bad.join('\n')); process.exit(1); }
console.log('paths ok');
