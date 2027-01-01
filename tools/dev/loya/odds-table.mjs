// A table of raid odds from play-odds.mjs runs, one column a file (U41): won of played for each kind, and what hurt the player in the lost raids.
// JSON=tools/dev/island/raid-odds.json also writes the chances campaign-sim.mjs plays with (ODDS=), one ally and four, careful with small numbers: (won + 1) / (played + 2).
// Usage: node tools/dev/loya/odds-table.mjs name=file.jsonl [name=file.jsonl ...]
import fs from 'node:fs';
const cols = process.argv.slice(2).map((a) => { const [name, f] = a.split('='); return [name, fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l))]; });
const kinds = [...new Set(cols.flatMap(([, R]) => R.map((r) => r.kind)))], won = (R) => `${R.filter((r) => r.won).length} of ${R.length}`;
const line = (name, pick) => console.log(`| ${name} | ${cols.map(([, R]) => won(R.filter(pick))).join(' | ')} |`);
console.log(`| Raid | ${cols.map((c) => c[0]).join(' | ')} |\n|---|${cols.map(() => '---').join('|')}|`);
for (const k of kinds) line(k, (r) => r.kind === k);
line('**All**', () => true);
for (const n of [false, true]) line(n ? 'at night' : 'by day', (r) => r.night === n);
for (const n of [1, 4]) line(n === 1 ? 'one ally' : 'four allies', (r) => r.allies === n);
for (const [name, R] of cols) {
  const H = {}; for (const r of R) if (!r.won) { const h = r.hurt && r.hurt.at(-1); const k = Array.isArray(h) ? h[1] : (h && (h.by || h.w || h.k)) || r.outcome; H[k] = (H[k] || 0) + 1; }
  console.log(`\n${name}, last hit in lost raids: ` + Object.entries(H).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '), `; page errors ${R.reduce((n, r) => n + (r.errors || []).length, 0)}`);
}
if (process.env.JSON) {
  const group = (k) => (/^Yantov/.test(k) ? 'Yantov' : /^supply convoy/.test(k) ? 'supply convoy' : k), out = {};
  for (const [name, R] of cols) { out[name] = {}; for (const g of new Set(R.map((r) => group(r.kind)))) out[name][g] = [1, 4].map((n) => { const L = R.filter((r) => group(r.kind) === g && r.allies === n); return +((L.filter((r) => r.won).length + 1) / (L.length + 2)).toFixed(2); }); }
  fs.writeFileSync(process.env.JSON, JSON.stringify(out, null, 1).replace(/\[\s+([\d.]+),\s+([\d.]+)\s+\]/g, '[$1, $2]') + '\n');
}
