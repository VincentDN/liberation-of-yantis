// Hosting rules on the built folder (AGENTS.md "Hosting good practice"): dist/index.html at the root, no symlinks, no root-absolute
// URLs, and no relative URL that climbs out of dist/ (a ../ between two folders inside dist/, as the Partisan showcase modules use,
// works on any host and is fine). Remote URLs (https links shown as text) are listed separately; data:, blob:, #, mailto: are skipped.
// Prints the size of dist/ too. Usage: node tools/dev/loya/check-dist.mjs [dist]. Exits 1 on a breach.
import { readFileSync, readdirSync, lstatSync, existsSync } from 'node:fs';
import { join, dirname, resolve, relative, sep } from 'node:path';

const root = resolve(process.argv[2] || 'dist');
const bad = [], remote = new Set();
let bytes = 0;
const walk = (p) => {
  const st = lstatSync(p);
  if (st.isSymbolicLink()) { bad.push(`${p}: symlink`); return []; }
  if (st.isDirectory()) return readdirSync(p).flatMap((f) => walk(join(p, f)));
  bytes += st.size; return [p];
};
const files = walk(root).map((f) => relative(process.cwd(), f) || f);
for (const file of files.filter((f) => /\.(html|css|m?js)$/.test(f))) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/(?:\bsrc|\bhref)\s*=\s*["']([^"'{}$+]+)["']|url\(\s*["']?([^"')${}+]+)|\bfrom\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']/g)) {
    const u = (m[1] || m[2] || m[3] || m[4] || '').trim();
    if (!u || /^(data:|blob:|#|mailto:|about:|javascript:)/i.test(u)) continue;
    if (/^(https?:)?\/\//i.test(u)) { remote.add(`${file}: ${u}`); continue; }
    if (u.startsWith('/')) { bad.push(`${file}: ${u} (root-absolute)`); continue; }
    const to = resolve(dirname(resolve(file)), u.split(/[?#]/)[0]);
    if (to !== root && !to.startsWith(root + sep)) bad.push(`${file}: ${u} (leaves the build folder)`);
  }
}
if (!existsSync(join(root, 'index.html'))) bad.push(`${root}/index.html is not at the root`);
console.log(`${process.argv[2] || 'dist'}: ${files.length} files, ${(bytes / 1e6).toFixed(1)} MB`);
if (remote.size) console.log(`remote URLs (must not be needed to play):\n  ${[...remote].slice(0, 40).join('\n  ')}`);
if (bad.length) { console.error('Path rule breaches:\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('hosting paths ok');
