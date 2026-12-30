// LoYa G57: audits every class ability in island/band/troops.js against actual executable consumers in src/efc/ and island/.
// A name sitting in a table (EFC_AC.act, EFC_AC.pass, EFC_AP.mods) is NOT proof: this script traces calls to the ability name or
// reads of each passive modifier key outside the table definition itself, and separates active LoYa island code from unused Partisan convoy sim.
// Usage: node tools/dev/loya/ability-audit.mjs [--json]
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
registerHooks({
  resolve: (s, c, next) => next(s.startsWith('pp/') ? pathToFileURL(path.join(REPO, 'island', s.slice(3))).href : s, c),
});

const { TROOPS } = await import('pp/band/troops.js');
const { ACTIVES, PASSIVES } = await import('pp/convoy/abilities.js');

const listFiles = (dir, pred) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
        const p = path.join(dir, d.name);
        return d.isDirectory() ? listFiles(p, pred) : pred(p) ? [p] : [];
      })
    : [];

const rel = (p) => path.relative(REPO, p).replaceAll('\\', '/');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isComment = (l) => /^\s*(?:\/\/|\/\*|\*)/.test(l);
const stripLineComment = (l) => l.replace(/(?<!:)\/\/.*$/, '');

const maskBlockComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
const srcFiles = listFiles(path.join(REPO, 'src/efc'), (p) => p.endsWith('.js')).sort();
const srcCache = new Map(srcFiles.map((p) => [p, maskBlockComments(fs.readFileSync(p, 'utf8')).split('\n')]));

const islandActiveDirs = ['island/loya', 'island/shared/campaign', 'island/map'].map((d) => path.join(REPO, d));
const islandActiveFiles = islandActiveDirs.flatMap((d) => listFiles(d, (p) => p.endsWith('.js'))).sort();
const islandActiveCache = new Map(islandActiveFiles.map((p) => [p, maskBlockComments(fs.readFileSync(p, 'utf8')).split('\n')]));
const convoyAbPath = path.join(REPO, 'island/convoy/abilities.js');
const convoyAbLines = maskBlockComments(fs.readFileSync(convoyAbPath, 'utf8')).split('\n');

// Parse EFC_AC.act, EFC_AC.pass, EFC_AP.mods entries (name -> object literal text)
function extractBlock(text, startRe) {
  const m = startRe.exec(text);
  if (!m) return { body: '', startLine: 0, endLine: 0 };
  const startIdx = m.index + m[0].length - 1;
  let depth = 0;
  let i = startIdx;
  for (; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}') {
      depth--;
      if (depth === 0) break;
    }
  }
  const startLine = text.slice(0, startIdx).split('\n').length;
  const endLine = text.slice(0, i).split('\n').length;
  return { body: text.slice(startIdx + 1, i), startLine, endLine };
}

function parseEntryKeys(blockBody) {
  const entries = {};
  const re = /(?:^|[\s,])(?:'([^']+)'|"([^"]+)"|([A-Za-z_]\w*))\s*:\s*\{([^}]*)\}/g;
  let m;
  while ((m = re.exec(blockBody))) {
    const name = m[1] || m[2] || m[3];
    const keys = [...m[4].matchAll(/([A-Za-z_]\w*)\s*:/g)].map((k) => k[1]);
    entries[name] = { raw: m[4].trim(), keys };
  }
  return entries;
}

const f98e = path.join(REPO, 'src/efc/98e-efc-loya-ally-classes.js');
const f98eText = fs.readFileSync(f98e, 'utf8');
const actBlock = extractBlock(f98eText, /\bact\s*:\s*\{/);
const passBlock = extractBlock(f98eText, /\bpass\s*:\s*\{/);
const acAct = parseEntryKeys(actBlock.body);
const acPass = parseEntryKeys(passBlock.body);

const f98p = path.join(REPO, 'src/efc/98p-efc-loya-ally-passives.js');
const f98pText = fs.readFileSync(f98p, 'utf8');
const modsBlock = extractBlock(f98pText, /\bmods\s*:\s*\{/);
const apMods = parseEntryKeys(modsBlock.body);

// Consumer search helpers: executable references OUTSIDE table definition ranges
function inTableDef(file, lineNo) {
  if (file === f98e && lineNo >= actBlock.startLine && lineNo <= passBlock.endLine) return true;
  if (file === f98e && /tree\s*:/.test(srcCache.get(file)[lineNo - 1] || '')) return true;
  if (file === f98e && lineNo >= 17 && lineNo <= 29) return true;
  if (file === f98p && lineNo >= modsBlock.startLine && lineNo <= modsBlock.endLine) return true;
  if (file === f98p && lineNo >= 17 && lineNo <= 22) return true;
  return false;
}

function findCodeHits(name, filesCache, skipDef = true) {
  const hits = [];
  const q = esc(name);
  const nameRe = new RegExp(`(?:'${q}'|"${q}"|\\.${q}\\b)`);
  for (const [file, lines] of filesCache) {
    for (let i = 0; i < lines.length; i++) {
      const lineNo = i + 1;
      if (isComment(lines[i])) continue;
      if (skipDef && inTableDef(file, lineNo)) continue;
      const code = stripLineComment(lines[i]).replace(/\b[A-Za-z_]\w*\s*!==?\s*(?:'[^']*'|"[^"]*")/g, '');
      if (nameRe.test(code)) hits.push(`${rel(file)}:${lineNo}`);
    }
  }
  return hits;
}

// Modifier-key consumers (executable reads of P.cool / m.speed / etc.)
const AC_PASS_CONSUMERS = {};
for (const key of ['cool', 'supp', 'veh', 'work']) {
  const re = new RegExp(`\\.(?:${key})\\b`);
  const hits = [];
  for (const [file, lines] of srcCache) {
    if (!/98[egopu]/.test(path.basename(file))) continue;
    for (let i = 0; i < lines.length; i++) {
      const lineNo = i + 1;
      if (isComment(lines[i]) || inTableDef(file, lineNo)) continue;
      const code = stripLineComment(lines[i]);
      if (re.test(code) && !new RegExp(`\\b${key}\\s*:`).test(code)) hits.push(`${rel(file)}:${lineNo}`);
    }
  }
  AC_PASS_CONSUMERS[key] = hits;
}

const AP_MOD_CONSUMERS = {};
for (const key of ['speed', 'reload', 'damage', 'hp', 'taken', 'spread', 'noise', 'recover', 'range']) {
  const re = new RegExp(`\\bm\\.${key}\\b|\\be\\.${key}\\b|efcApOf\\([^)]*\\)\\.${key}\\b`);
  const hits = [];
  const lines = srcCache.get(f98p);
  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    if (isComment(lines[i]) || inTableDef(f98p, lineNo)) continue;
    if (re.test(stripLineComment(lines[i]))) hits.push(`${rel(f98p)}:${lineNo}`);
  }
  AP_MOD_CONSUMERS[key] = hits;
}

// Find Partisan convoy/abilities.js definition lines (reference only, unused in LoYa raids)
function findConvoyDef(name) {
  const q = esc(name);
  const re = new RegExp(`(?:^|[^\\w])(?:'${q}'|"${q}"|${q})\\s*:`);
  for (let i = 0; i < convoyAbLines.length; i++) {
    if (!isComment(convoyAbLines[i]) && re.test(convoyAbLines[i])) return `${rel(convoyAbPath)}:${i + 1}`;
  }
  return null;
}

// Collect all abilities across TROOPS
const rows = [];
for (const [cls, def] of Object.entries(TROOPS)) {
  for (const ab of def.abilities || []) {
    const { name, kind, text } = ab;
    const raidDisabled = ab.raid === false;
    const inAct = !!acAct[name];
    const inPass = !!acPass[name];
    const inAp = !!apMods[name];
    const table = inAct ? `EFC_AC.act{${acAct[name].raw}}` : inPass ? `EFC_AC.pass{${acPass[name].raw}}` : inAp ? `EFC_AP.mods{${apMods[name].raw}}` : 'none';

    let raidConsumers = [];
    if (inAct) {
      raidConsumers = findCodeHits(name, srcCache);
    } else if (inPass) {
      raidConsumers = [...new Set(acPass[name].keys.flatMap((k) => AC_PASS_CONSUMERS[k] || []))];
    } else if (inAp) {
      raidConsumers = [...new Set(apMods[name].keys.flatMap((k) => AP_MOD_CONSUMERS[k] || []))];
    }

    const islandConsumers = findCodeHits(name, islandActiveCache, false);
    const partisanDef = findConvoyDef(name);
    rows.push({
      cls,
      name,
      kind,
      raidDisabled,
      text,
      table,
      inAct,
      inPass,
      inAp,
      raidConsumers,
      islandConsumers,
      partisanDef,
      inPartisan: !!(ACTIVES[name] || PASSIVES[name]),
    });
  }
}

const stats = {
  classes: Object.keys(TROOPS).length,
  abilities: rows.length,
  active: rows.filter((r) => r.kind === 'active').length,
  passive: rows.filter((r) => r.kind === 'passive').length,
  raidDisabled: rows.filter((r) => r.raidDisabled).length,
  withRaidConsumer: rows.filter((r) => r.raidConsumers.length > 0).length,
  withoutRaidConsumer: rows.filter((r) => r.raidConsumers.length === 0).length,
  withActiveIslandConsumer: rows.filter((r) => r.islandConsumers.length > 0).length,
};

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ stats, rows }, null, 2));
} else {
  console.log(`ABILITY AUDIT: ${stats.abilities} abilities across ${stats.classes} classes (${stats.active} active, ${stats.passive} passive)`);
  console.log(`Raid consumer found: ${stats.withRaidConsumer} | No raid consumer: ${stats.withoutRaidConsumer} (raid:false flagged: ${stats.raidDisabled}) | Active LoYa island consumer: ${stats.withActiveIslandConsumer}`);
  console.log('');
  for (const r of rows) {
    const status = r.raidConsumers.length ? 'RAID' : r.islandConsumers.length ? 'ISLAND' : r.raidDisabled ? 'NONE(raid:false)' : 'NONE';
    const rc = r.raidConsumers.slice(0, 3).join(', ') || '-';
    const ic = r.islandConsumers.slice(0, 2).join(', ') || '-';
    console.log(`[${status}] ${r.cls} | ${r.name} (${r.kind}${r.raidDisabled ? ', raid:false' : ''}) | table=${r.table} | raid=${rc} | island=${ic} | "${r.text}"`);
  }
}
