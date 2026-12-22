// How check-live.mjs judges one flow on a site that other pushes keep replacing (GREATEST.md W108). A try that fails counts against the site only
// when no deploy landed while it ran; two such tries are a real failure. A deploy landed when version.json changed, or when a page of the try was
// of another build than the live one: GitHub can serve the old page for minutes after version.json is new, and that page reloads itself
// (09h-update.js) or asks for a game script that is gone. Such a try is played again, once the site serves one build everywhere.
// Test: tools/dev/efc/test-live-tries.mjs
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const settled = (s) => !!s.build && s.page === s.build && s.script;

/* attempt(name): { bad: [what went wrong], builds: [of the pages it was served] } ; served(): { build, page, script } right now ; until: when to give up (ms).
   verdict: 'ok' | 'failed' | 'open' (every try met a deploy; only when a newer build did arrive, whose own check follows) */
export async function playFlow(name, { attempt, served, until, log = () => {}, wait = sleep, now = Date.now, settle = 12 * 60000 }) {
  /* Up to `settle` ms for one build everywhere: longer than GitHub's 11 minutes, so a site that never gets there is broken, not late */
  const calm = async () => { const end = Math.min(until, now() + settle); let s = await served(); while (!settled(s) && now() < end) { await wait(15000); s = await served(); } return s; };
  let first = null, last = null, counted = 0, n = 0, r = { bad: [], builds: [] };
  do {
    const before = await calm(); first ??= before.build;
    r = await attempt(name); if (!r.bad.length) return { verdict: 'ok', bad: [], tries: n + 1 };
    const after = await served(); last = after.build;
    // a site that did not settle has had its time: what fails on it now is its own fault, unless yet another build came
    const landed = !!before.build && !!after.build && (after.build !== before.build || (settled(before) && (!settled(after) || r.builds.some((b) => b !== after.build))));
    if (!landed) counted++;
    log(`${name} failed (try ${++n}${landed ? ', does not count: a new deploy landed' : ''}):\n  ${r.bad.join('\n  ')}`);
  } while (counted < 2 && now() < until);
  return { verdict: counted > 1 || last === first ? 'failed' : 'open', bad: r.bad, tries: n };
}
