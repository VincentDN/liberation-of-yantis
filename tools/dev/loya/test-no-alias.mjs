// The game is released under Vincent De Nil's own name (docs/loya/RELEASE-OWN-NAME.md): nothing in the built game mentions the old alias,
// and Credits opens with the agreed line. Reads dist/, no browser. Run after python3 build.py: node tools/dev/loya/test-no-alias.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { REPO } from '../efc/harness.mjs';

const dist = path.join(REPO, 'dist');
const files = readdirSync(dist, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name));
assert.ok(files.length > 100, 'dist/ is built');
const hits = files.filter((f) => /kaiser/i.test(path.relative(dist, f)) || /kaiser/i.test(readFileSync(f, 'latin1')));
assert.deepEqual(hits.map((f) => path.relative(dist, f)), []);
assert.match(readFileSync(path.join(dist, 'index.html'), 'utf8'), /efc-cr-top"><p><b>A Vincent De Nil game\.<\/b> Built with Claude Code\.<\/p>/);
console.log(`no alias in ${files.length} files: ok`);
