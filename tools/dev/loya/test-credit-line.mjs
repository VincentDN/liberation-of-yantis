// The Credits screen opens with Vincent's own credit line (Vincent, 22 Dec 2026: "credits line can say made by Vincent 'Kaiser Cat'
// De Nil"; this replaces the 17 Dec no-alias rule and its test). Reads dist/, no browser. Run after python3 build.py:
// node tools/dev/loya/test-credit-line.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { REPO } from '../efc/harness.mjs';

const html = readFileSync(path.join(REPO, 'dist', 'index.html'), 'utf8');
assert.match(html, /efc-cr-top"><p><b>Made by Vincent 'Kaiser Cat' De Nil\.<\/b> Built with Claude Code\.<\/p>/);
console.log('credit line: ok');
