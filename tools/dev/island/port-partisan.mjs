// Port Partisan's campaign map WHOLE into island/ (LoYa rule zero: port, never reinvent). Copies the import closure of
// Partisan's map entry (map/map-runtime.js + map/hd2d.js, as map/map.js mounts them) and its stylesheets, keeping Partisan's
// folder layout under island/, and rewrites every '../' module path to a bare 'pp/<path>' specifier that island.html's import
// map points at ./island/ (jam rule: no ../ in shipped files). new URL('../x', import.meta.url) becomes
// new URL(import.meta.resolve('pp/x')). Nothing else changes here; LoYa's own changes are separate commits listed in
// island/PORT.md. Usage: node tools/dev/island/port-partisan.mjs <partisan-project checkout> [--list]
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from 'node:fs';
import { join, dirname, normalize, posix } from 'node:path';

const src = process.argv[2];
if (!src || !existsSync(join(src, 'map/map-runtime.js'))) { console.error('usage: port-partisan.mjs <partisan-project>'); process.exit(1); }
const ENTRIES = ['map/map-runtime.js', 'map/hd2d.js'];
const CSS = ['map/map.css', 'map/campaign-ui.css', 'map/campaign-opening.css', 'map/village-dialogue.css', 'map/campaign-paper.css',
  'shared/loader.css', 'shared/inventory/grid-ui.css', 'shared/panel-ui.css', 'shared/tokens.css'];
const SPEC = /((?:import|export)[^'"]*?from\s*|import\s*\(\s*|import\s+)(['"])([^'"]+)\2/g;
const seen = new Set();
const walk = (rel) => {
  if (seen.has(rel)) return; seen.add(rel);
  const text = readFileSync(join(src, rel), 'utf8');
  for (const m of text.matchAll(SPEC)) if (m[3].startsWith('.')) walk(posix.normalize(posix.join(posix.dirname(rel), m[3])));
};
ENTRIES.forEach(walk);
const files = [...seen].sort();
if (process.argv.includes('--list')) { console.log(files.join('\n')); process.exit(0); }
const bare = (from, spec) => 'pp/' + posix.normalize(posix.join(posix.dirname(from), spec));
for (const rel of [...files, ...CSS]) {
  let text = readFileSync(join(src, rel), 'utf8');
  if (rel.endsWith('.js')) {
    text = text.replace(SPEC, (all, head, q, spec) => (spec.startsWith('../') ? `${head}${q}${bare(rel, spec)}${q}` : all));
    text = text.replace(/new URL\((['`])(\.\.\/[^'`]*)\1,\s*import\.meta\.url\)/g,
      (all, q, spec) => `new URL(import.meta.resolve(${q}${bare(rel, spec)}${q}))`);
  }
  const out = join('island', rel);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, text);
}
console.log(`ported ${files.length} modules + ${CSS.length} stylesheets from ${src} into island/`);
