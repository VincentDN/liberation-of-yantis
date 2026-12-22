// The check of the deployed beta site after every deploy (S78, .github/workflows/beta-check.yml): the only place with the real soldier
// animations, which no test build has. Plays it as a player's page (console-sweep.mjs): the menus, a Quick raid on Claudov, the island and a
// campaign operation, and fails on any console error, page error, missing file, or a flow that stops.
// Usage: node tools/dev/loya/check-live.mjs [url] [--commit=sha] [--out=folder for screenshots] [--flows=menu,raid:claudov]
// --commit first waits (up to 25 minutes) until the site serves that commit or a later one, as a newer push replaces a waiting deploy.
// A flow that fails is played once more, so a hiccup of the network or of a slow runner is not reported; every try is printed. A try during which
// a new deploy landed does not count (live-tries.mjs): the site is given time to serve one build everywhere, then the flow is played again.
import { execFileSync } from 'node:child_process';
import { mkdirSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { openSweep, runFlow, pageBuild } from './console-sweep.mjs';
import { playFlow } from './live-tries.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const url = (args.find((a) => !a.startsWith('--')) || 'https://vincentdn.github.io/liberation-of-yantis/beta/').replace(/\/?$/, '/');
const flows = (opt.flows || 'menu,raid:claudov,island,op').split(',');
const say = (t) => { console.log(t); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, t + '\n\n'); };
const version = async () => { try { const r = await fetch(`${url}version.json?t=${Date.now()}`, { cache: 'no-store' }); return r.ok ? await r.json() : {}; } catch { return {}; } };
/* What the site serves right now, as a page gets it: version.json, the page itself (GitHub can go on serving the old one for up to 11 minutes after
   version.json has changed; the page then reloads itself) and whether the page's own game script is there */
async function served() {
  const v = await version(), s = { build: v.build || null, page: null, script: false };
  try {
    const r = await fetch(url + 'index.html'), html = r.ok ? await r.text() : '', js = /game\/game\.[0-9a-f]+\.js/.exec(html);
    s.page = pageBuild(html); if (js) s.script = (await fetch(url + js[0], { method: 'HEAD' })).ok;
  } catch { /* not reachable: not settled */ }
  return s;
}
/* Is the wanted commit in the live one? Needs the repository's history (fetch-depth: 0 in the workflow) */
function has(live, want) {
  if (live === want) return true;
  for (const go of [() => {}, () => execFileSync('git', ['fetch', '-q', 'origin', 'beta'])]) {
    try { go(); execFileSync('git', ['merge-base', '--is-ancestor', want, live], { stdio: 'ignore' }); return true; } catch { /* not known yet, or older */ }
  }
  return false;
}

const T0 = Date.now(); let V = await version();
if (opt.commit) {
  const end = Date.now() + 25 * 60000;
  while (!(V.commit && has(V.commit, opt.commit))) {
    if (Date.now() > end) { say(`The beta site did not get commit ${opt.commit.slice(0, 7)} within 25 minutes (it serves ${(V.commit || V.build || 'nothing').slice(0, 7)}). Look at the "Deploy to GitHub Pages" run.`); process.exit(1); }
    await new Promise((r) => setTimeout(r, 15000)); V = await version();
  }
}
say(`Checking ${url}, build ${V.build}, commit ${(V.commit || 'unknown').slice(0, 7)}`);
if (opt.out) mkdirSync(opt.out, { recursive: true });

async function attempt(name) {
  const S = await openSweep({ url, log: true }), out = [];
  try {
    await runFlow(S, name, { secs: 60 });
    if (name === 'menu') {
      const P = await S.open('index.html', { flow: 'files' });
      await P.page.waitForFunction(() => typeof MATCH !== 'undefined' && MATCH.state === 'menu', null, { timeout: 300000, polling: 300 });
      const clips = await P.page.evaluate(() => (window.SOCLE && SOCLE.anim ? Object.keys(SOCLE.anim.clips).length : 0));
      if (!clips) out.push('the real soldier animations are not in this deploy');
      const pp19 = await P.page.evaluate(() => !!efcPp19Url());
      console.log(`  soldier animations: ${clips} clips; PP-19-01 ${pp19 ? 'in the build' : 'MISSING: no EFC_FPPACK_KEY secret, or the wrong one (S75)'}`);
    }
  } catch (e) {
    out.push(`stopped: ${e.message.split('\n')[0]}`);
    let n = 0; if (opt.out) for (const P of S.pages) await P.page.screenshot({ path: join(opt.out, `${name.replace(/\W/g, '-')}-${++n}.png`), timeout: 30000 }).catch(() => {});
  }
  for (const x of S.found) if (x.kind !== 'warning') out.push(`${x.kind} [${x.step}] ${x.text}`);
  const builds = [...S.builds]; await S.close();
  return { bad: [...new Set(out)], builds };
}
let bad = 0, open = 0; const queue = [...flows], until = Math.min(Date.now() + 25 * 60000, T0 + 42 * 60000); // the job stops at 60 minutes: about 6 to set up, and room for a last try
await Promise.all([0, 1].map(async () => { // two flows at a time
  for (let f; (f = queue.shift());) {
    const t = Date.now(), r = await playFlow(f, { attempt, served, until, log: (x) => console.log(x) });
    if (r.verdict === 'failed') bad++; if (r.verdict === 'open') open++;
    say(`${{ ok: 'ok', failed: 'FAILED', open: 'NOT CHECKED, new deploys kept landing' }[r.verdict]}: ${f} (${Math.round((Date.now() - t) / 1000)} s)${r.bad.map((x) => '\n  - ' + x.slice(0, 400)).join('')}`);
  }
}));
if (open) console.log(`::warning::${open} of ${flows.length} checks could not be finished because new deploys kept landing; the check of the newest build plays them`);
say(bad ? `The beta site has a problem: ${bad} of ${flows.length} checks failed.` : open ? `No problem found, but ${open} of ${flows.length} checks were not finished: new deploys kept landing.` : 'The beta site is fine.');
process.exit(bad ? 1 : 0);
