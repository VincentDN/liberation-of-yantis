// The Credits screen opens with Vincent's own credit line (Vincent, 22 Dec 2026: "credits line can say made by Vincent 'Kaiser Cat'
// De Nil"; this replaces the 17 Dec no-alias rule and its test). Reads dist/, no browser. Run after python3 build.py:
// node tools/dev/loya/test-credit-line.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { REPO } from '../efc/harness.mjs';

const html = readFileSync(path.join(REPO, 'dist', 'index.html'), 'utf8');
assert.match(html, /efc-cr-top"><p><b>Made by Vincent 'Kaiser Cat' De Nil\.<\/b> Built with Claude Code\.<\/p>/);
// Stealth project (Vincent, 1 Jan 2027): no page or app tag offers the game's code; the engine's own licence credit stays on the Credits screen
const offer = /open[- ]source|free to fork|fork it|mod it|ship your own|MIT licensed|efcCrSrc|srcBtn|github\.com\/VincentDN/i;
const head = html.slice(0, html.indexOf('</head>'));
for (const [name, text] of [['page tags', (head.match(/<meta (?:name|property)="(?:description|keywords|og:|twitter:)[^>]*>|<script type="application\/ld\+json">[\s\S]*?<\/script>/g) || []).join('\n')],
  ['app manifest', readFileSync(path.join(REPO, 'dist', 'manifest.webmanifest'), 'utf8')], ['credits screen', html.slice(html.indexOf('id="scr-credits"'), html.indexOf('id="scr-deploy"'))]]) {
  assert.ok(text.length > 100, name + ' found');
  assert.equal(offer.exec(text)?.[0], undefined, name + ' offer the code');
}
assert.match(html, /Riposte: Frontline 5\.6\.0 by its author, BenDBSS, released under the MIT License/);
console.log('credit line and stealth wording: ok');
