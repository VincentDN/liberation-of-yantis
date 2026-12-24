// How often the stand-in player (play-bot.js) wins a convoy ambush, with one ally or ALLIES=2..4: the light column of the supply convoy (W39) or the full one.
// It stands in the open and never takes cover, so read the difference between two builds, not the number. Headless, muted, about half a minute a raid.
// Usage: node tools/dev/loya/convoy-odds.mjs [raids=8] ; FULL=1 the whole column, FUEL=1 the fuel convoy (nine men, response 1), TOUGH=share of damage taken (0.35), AI=0..3 (1), TIER=response (0, the fuel convoy 1; the armoured column really comes at 2, so give TIER=2 for it), PREP=1 dug in first, MAP=forest the forest road, DAZE=s the turrets are silent after the charges, FROM=n first raid number (to run shards side by side)
import fs from 'node:fs';
import { openGame } from '../efc/harness.mjs';
const N = +(process.argv[2] || 8), env = process.env, full = !!env.FULL;
let won = 0; const hits = [], errs = [];
const from = +(env.FROM || 0);
for (let i = from; i < from + N; i++) { // a fresh game each time: a lost raid takes the guns it was played with
  const { browser, page, errors } = await openGame({ settings: { map: env.MAP || 'convoy', mode: 'raid', difficulty: +(env.AI || 1) } });
  await page.evaluate(fs.readFileSync(new URL('./play-bot.js', import.meta.url), 'utf8'));
  await page.evaluate((t) => { EFC.loya.test = true; EFC_LOYA_RAID.test = true; BOT.hook(); BOT.tough = t; efcOn('damage', (d, v, a, w) => { if (v === PL.ent && window.HURT) HURT[w] = Math.round((HURT[w] || 0) + d); }); }, +(env.TOUGH || 0.35));
  const r = await page.evaluate(async ([i, full, tier, prep, daze, fuel, allies]) => {
    const op = { id: 'odds-' + i, op: 'column', level: Settings.map === 'forest' ? 'forest-road' : 'convoy', map: Settings.map, seed: 11 + i * 97, column: { vehicles: full ? 4 : fuel ? 2 : 3, armour: full }, men: full ? 18 : fuel ? 9 : 14, force: 1, response: tier, prepared: !!prep, allies: [['mila', 'marksman'], ['dragan', 'machinegunner'], ['ivana', 'medic'], ['petar', 'grenadier']].slice(0, allies).map(([a, c]) => ({ id: a, name: a[0].toUpperCase() + a.slice(1), level: 1 + tier * 2, class: c })), rebel: { id: 'r1', name: 'Mira', perks: {} } };
    BOT.hits = 0; BOT.dmg = 0; BOT.downs = 0; BOT.log = []; efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({}); await BOT.step(1); EFC_AMB.goAt = MATCH.time + 25; if (daze !== undefined) EFC_AMB.daze = +daze; window.HURT = {};
    await BOT.objective(); const done = EFC_AMB.done === true, live = BOT.live(); if (live) efcRaidExtract(efcCall('map:data').extracts[0]); for (let k = 0; k < 400 && !EFC_RAID.overSent; k++) matchTick(1 / 30, false);
    const o = { won: done && live, live, secs: Math.round(MATCH.time), hits: BOT.hits, dmg: Math.round(BOT.dmg), foes: EFC_OBJ.losses, by: HURT }; efcSumLeave('hideout'); await new Promise((q) => setTimeout(q, 50)); return o;
  }, [i, full, +(env.TIER || (env.FUEL ? 1 : 0)), env.PREP, env.DAZE, !!env.FUEL, +(env.ALLIES || 1)]);
  errs.push(...errors); await browser.close(); won += r.won; hits.push(r.hits); console.log(i + 1, JSON.stringify(r));
}
console.log(`${full ? 'full' : 'light'} column: won ${won} of ${N}, hits taken ${(hits.reduce((a, b) => a + b, 0) / N).toFixed(1)} a raid${errs.length ? ', page errors ' + errs.join(' | ') : ''}`);
