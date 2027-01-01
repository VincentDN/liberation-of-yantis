// How often a stand-in player who takes the full damage wins each kind of raid, and what kills him (W45). The operations come from the island's own
// rules (encounterFor, opFor), in the order a campaign meets them: the first ones at response 0, the towns at 1, Yantov at 2 with the volunteers of five freed places.
// The stand-in (play-bot.js, `careful`) needs a moment to see and turn, misses half his shots, runs for cover when he is hit and bandages himself, and does nothing clever:
// compare kinds, day with night and one ally with four; do not read a number as a person's.
// Headless and muted, 20 to 60 s a raid. Usage: python3 build.py; node tools/dev/loya/play-odds.mjs <out.jsonl> [raids of each=6] ; ONLY=regex over "kind day|night allies" ; TOUGH=share of damage (1), AI=0..3 (1), JOBS=3 ; SKILL=novice|average|good (average: half a second before the first shot at somebody new, half his shots hit up close) ; WHATIF="EFC_ALLY.foes = [0, 1, 1, 2, 3]" (tries another number in the page, the game stays as it is) ; WALK=1 he never takes cover ; LIST=1 prints the operations
// PLAYER=person the stand-in who plays like a person instead (play-person.js, U40): real controls, limited sight, cover, grenades, retreat, orders, the quiet way in; SKILL is his level. WHATIF="window.BOT_LOG=1" keeps his diary in the row
// LARGE=1 the campaign's large battles instead (SC7), with four allies, each at every size a computer may get: front is what the second processor core allows, heavy is a slow computer's. ' core2' really runs there (for comparing; the others play the same battle on one core). About 1 to 5 minutes a battle, JOBS=2
import '../island/pp.mjs';
import fs from 'node:fs';
import { openGame, launchEfcBrowser } from '../efc/harness.mjs';
const S = await import('pp/shared/campaign/state.js'), C = await import('pp/shared/campaign/contacts.js'), { deploy, enter } = await import('pp/shared/campaign/encounter.js'), { counterSource } = await import('pp/shared/campaign/territory.js'), { opFor } = await import('pp/loya/bridge.js'), { campFight } = await import('pp/loya/camp.js'), { SETTLEMENTS, PARTY_SPOTS, byId } = await import('pp/map/island.js'), { DISTRICTS } = await import('pp/loya/districts.js');
const env = process.env, out = process.argv[2] || '/tmp/loya-odds.jsonl', N = +(process.argv[3] || 6);
const PERSON = env.PLAYER === 'person', LEVEL = env.SKILL || 'average'; // the stand-in who plays like a person (play-person.js), or the one who storms the post
const SKILL = { average: { react: 0.5, aim: 0.5 }, good: { react: 0.25, aim: 0.62 }, novice: { react: 0.8, aim: 0.38 } }[env.SKILL || 'average'];
const SPOT = { 'oros-roadblock': C.SOURCES['oros-roadblock'].at, 'korfos-checkpoint': PARTY_SPOTS.korfos, 'orion-patrol': PARTY_SPOTS.orion, raiders: PARTY_SPOTS.raiders, 'orion-hunters': PARTY_SPOTS.column };
/* kind: [name, response, source id, extra]. free: places already freed */
const KINDS = [
  ['roadblock', 0, 'oros-roadblock'], ['checkpoint', 0, 'korfos-checkpoint'], ['patrol post', 1, 'orion-patrol'], ['raiders in the hills', 0, 'raiders'], ['hunter column', 1, 'orion-hunters'],
  ['village', 1, 'myrtia'], ['town', 1, 'agia-marina'], ['fort', 1, 'fort-orion'],
  ['town defence', 1, 'retake-agia-marina', { counter: 'agia-marina' }], ['fort defence', 1, 'retake-fort-orion', { counter: 'fort-orion' }], ['camp defence', 1, 'raiders', { camp: true }],
  ...DISTRICTS.map((d) => [`Yantov ${d.name}`, 2, 'kastro', { district: d.id }]),
  ['supply convoy, valley', 0, 'supply-convoy', { level: 'convoy' }], ['supply convoy, forest', 0, 'supply-convoy', { level: 'forest-road' }], ['fuel convoy', 1, 'fuel-convoy', { level: 'convoy' }], ['armoured column', 2, 'armoured-column', { level: 'convoy' }],
];
const TEAM = [['mila', 'marksman'], ['dragan', 'machinegunner'], ['ivana', 'medic'], ['petar', 'grenadier']];
function operation([kind, tier, id, x = {}], night, allies, seed) {
  const c = S.newCampaign({ id: 'odds', seed }); c.world.clock = { day: 3 + tier * 4, hour: night ? 1 : 12, speed: 0 };
  const own = (p) => (c.world.settlements[p] = { owner: 'resistance', garrison: 0, militia: 0, taken: 1 });
  if (id === 'kastro') ['fort-orion', 'agia-marina', 'myrtia', 'korfos', 'pelekas'].forEach(own);
  if (x.counter) { own(x.counter); const s = byId(x.counter); c.world.counterattacks[x.counter] = { id, target: x.counter, from: 'kastro', strength: 13, x: s.x, z: s.z, route: null, state: 'besieging', arrived: 60 }; }
  const s = byId(id) || byId(x.counter), at = s ? { x: s.x, z: s.z } : { x: (SPOT[id] || SPOT['oros-roadblock'])[0], z: (SPOT[id] || SPOT['oros-roadblock'])[1] };
  if (x.camp) { const h = byId('oros-camp'); Object.assign(at, { x: h.x, z: h.z }); c.world.campHunt = { state: 'marching', clues: 0, told: 1, read: 0, quiet: 0, by: id, target: h.id, x: h.x, z: h.z, found: 60, at: 70, drawn: false }; }
  c.world.party = { ...at, route: null };
  let source = x.counter ? counterSource(c, id) : byId(id) ? C.settlementSource(byId(id), c) : C.sourceFor(c, id); if (x.camp) source = campFight(c, source, at) || source;
  const e = C.encounterFor(c, id, source, { ground: 'plain', nearCamp: !!x.camp }); if (x.level) e.level = x.level; if (x.district && e.variant.settlement) e.variant.settlement.district = x.district;
  e.variant.weather = 'clear'; e.variant.response = { ...e.variant.response, tier }; e.fighters = Object.keys(c.band.fighters).slice(0, source.kind === 'roadblock' ? 4 : 6); deploy(c, { ...e, at }); enter(c, e.id);
  const op = opFor(c); return { ...op, response: tier, early: null /* the numbers of the whole war, not the easy start */, allies: TEAM.slice(0, allies).map(([a, cls]) => ({ id: a, name: a[0].toUpperCase() + a.slice(1), class: cls, level: 1 + tier * 2 })), rebel: { ...op.rebel, perks: {} } };
}
const LARGES = [['city', 'front'], ['city', 'large'], ['city', 'heavy'], ['fort', 'large'], ['fort', 'heavy'], ['hold', 'large'], ['hold', 'heavy'], ['column', 'large'], ['column', 'heavy'], ['city', 'front', true], ['fort', 'large', true], ['hold', 'large', true], ['column', 'large', true]], CITY = ['harbour', 'oldtown', 'centre', 'suburbs', 'station', 'outskirts', 'quarry'];
const large = env.LARGE && (await import('../efc/large-ops.mjs'));
/* The operation of a large battle as the island makes it, the raid `i` of its kind: another part of Yantov, another hour, other chances */
function battleOf(kind, i) {
  const { op } = large.sendOff(kind, kind === 'city' ? CITY[i % CITY.length] : undefined); const night = i % 2 === 1;
  return { ...op, seed: 5000 + i * 97, night, time: night ? 'night' : 'day', weather: 'clear', allies: TEAM.map(([a, cls]) => ({ id: a, name: a[0].toUpperCase() + a.slice(1), class: cls, level: 5 })), rebel: { ...op.rebel, perks: {} } };
}
const jobs = []; if (large) for (let i = 0; i < N; i++) for (const [k, size, core2] of LARGES) { const name = `${k} ${size}${core2 ? ' core2' : ''}`; if (!env.ONLY || new RegExp(env.ONLY).test(name)) jobs.push({ kind: name, night: i % 2 === 1, allies: 4, i, size, core2: !!core2, op: battleOf(k, i) }); }
if (!large) for (let i = 0; i < N; i++) for (const k of KINDS) for (const night of [false, true]) for (const allies of [1, 4]) { const name = `${k[0]} ${night ? 'night' : 'day'} ${allies}`; if (!env.ONLY || new RegExp(env.ONLY).test(name)) jobs.push({ kind: k[0], night, allies, i, op: operation(k, night, allies, 1000 + i * 97) }); }
if (env.LIST) { for (const j of jobs) console.log(j.kind, j.night, j.allies, JSON.stringify({ ...j.op, rebel: 0, allies: 0 })); process.exit(); }
const done = fs.existsSync(out) ? fs.readFileSync(out, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [], key = (j) => [j.kind, j.night, j.allies, j.i].join('|'), have = new Set(done.map(key)), todo = jobs.filter((j) => !have.has(key(j)));
const bot = fs.readFileSync(new URL('./play-bot.js', import.meta.url), 'utf8') + (PERSON ? fs.readFileSync(new URL('./play-person.js', import.meta.url), 'utf8') : '');
/* Nobody looks: nothing is drawn, no texture is sent and no shader is built (on this software renderer that was half the time a raid took; the raid itself does not read them) */
const NO_PICTURES = `{ const P = WebGL2RenderingContext.prototype, get = P.getProgramParameter; for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'clear', 'texImage2D', 'texSubImage2D', 'texImage3D',
  'texSubImage3D', 'texStorage2D', 'texStorage3D', 'generateMipmap', 'blitFramebuffer', 'bufferSubData', 'compressedTexImage2D', 'copyTexSubImage2D', 'copyTexImage2D', 'compileShader', 'linkProgram', 'useProgram', 'uniformBlockBinding']) P[n] = () => {};
  P.getProgramParameter = function (p, k) { return k === this.LINK_STATUS || k === 0x91B1 ? true : k === this.ACTIVE_UNIFORMS || k === this.ACTIVE_ATTRIBUTES || k === this.ACTIVE_UNIFORM_BLOCKS ? 0 : get.call(this, p, k); };
  P.getShaderParameter = () => true; P.getAttribLocation = () => -1; P.getUniformBlockIndex = () => 0; }`;
async function play(browser, j) {
  const { page, errors } = await openGame({ browser, noMap: true, w: 320, h: 180, init: NO_PICTURES,
    settings: { difficulty: +(env.AI || 1) } });
  try {
    await page.evaluate(bot); if (env.WHATIF) await page.evaluate(env.WHATIF);
    const r = await page.evaluate(async ([op, tough, careful, skill, size, core2, person]) => {
      if (size) { op.map = efcLoyaMissionMap(op) || op.map; efcLargeWeak = () => size === 'heavy'; EFC_LARGE.core2 = () => size === 'front' || core2; EFC_CORE2.on = core2; EFC_CORE2.wait = 180000; EFC_CORE2.lost = 60000; } // eslint-disable-line no-undef
      EFC.loya.test = true; EFC_LOYA_RAID.test = true; BOT.hook(); BOT.tough = tough; BOT.careful = careful; Object.assign(BOT, skill); if (person) BOT.person(person); const hurt = [];
      efcOn('damage', (d, v, a, w, head) => { if (v === PL.ent && d > 0) hurt.push({ t: +MATCH.time.toFixed(1), d: Math.round(d), hp: Math.round(v.health), w: (w && (w.id || w.name)) || String(w), who: !a ? 'nobody' : a === PL.ent ? 'himself' : a.efcAlly ? 'ally' : a.efcMarksman || a.efcMk ? 'marksman' : a.efcElite ? 'elite' : a.efcShield ? 'shield' : a.name || 'warden', id: a && a.id, m: a && a.pos ? Math.round(a.pos.distanceTo(v.pos)) : null, head: !!head }); });
      efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; Settings.map = op.map; await mapEnsure(Settings.map); BOT.still(true); startMatch({}); await BOT.step(1);
      const start = { map: MAPL.id, foes: BOT.foes().length, team: EFC_ALLY.on.length, size: efcBattleOp() && efcBattleSize().name, second: EFC_CORE2.live || EFC_C2P.fail || false, dark: !!efcCall('raid:night') };
      const trail = [], P0 = PL.ent.pos.clone(), men = BOT.foes().map((e) => [e.pos.x, e.pos.z, e.pos.y, e.efcMarksman ? 'marksman' : e.efcElite ? 'elite' : 'regular', e.efcPost].map((v) => (typeof v === 'number' ? +v.toFixed(1) : v))), seen = new Map(); let next = 0;
      efcOn('tick', () => { if (!PL.ent.alive || MATCH.time < next || MATCH.state !== 'playing') return; next = MATCH.time + 0.25; const p = PL.ent.pos; trail.push([+MATCH.time.toFixed(1), +p.x.toFixed(1), +p.z.toFixed(1)]);
        for (const e of BOT.foes()) { const s = seen.get(e) || { who: e.efcMarksman ? 'marksman' : e.efcElite ? 'elite' : 'regular', post: e.efcPost }; const d = e.pos.distanceTo(p), at = [+MATCH.time.toFixed(1), Math.round(d), Math.round(P0.distanceTo(p)), +e.pos.x.toFixed(1), +e.pos.z.toFixed(1)]; if (!s.line && d < 90 && lineClear(entEye(e, new V3()), entChest(PL.ent, new V3()))) s.line = at; if (!s.on && e.visible && e.target === PL.ent) s.on = at; seen.set(e, s); } });
      await BOT.objective(); const t1 = MATCH.time; await BOT.out(); for (let k = 0; k < 400 && !EFC_RAID.overSent; k++) matchTick(1 / 30, false);
      const R = EFC_LOYA_RAID.result || {}, o = BOT.report(); return { ...start, insert: efcCall('raid:inserts').used.map((u) => u.i)[0], start: [+P0.x.toFixed(1), +P0.z.toFixed(1)], men, trail, seen: [...seen.values()].filter((q) => q.line || q.on), outcome: R.outcome || o.state, won: R.outcome === 'extracted' && (R.defence ? R.defence === 'held' : R.objective?.done !== false), done: R.objective?.done ?? null, defence: R.defence ?? null, secs: o.secs, fight: Math.round(t1), kills: R.kills, battle: efcBattleOp() ? { foes: BOT.foes().length, toCome: EFC_DEF.on ? null : efcBattleToCome(), rebels: EFC_ALLY.on.filter((b) => b.alive).length, fresh: EFC_BATTLE_FIGHT.fresh, lost: EFC_BATTLE_FIGHT.lost, fallen: EFC_BATTLE_FIGHT.fallen, alone: BOT.alone || null, lag: BOT.lag || 0, errs: (EFC_C2P.errs || []).slice(0, 3) } : undefined, down: o.downs, ducked: BOT.ducked, healed: BOT.healed, esc: o.esc && { tier: o.esc.tier, squads: o.esc.squads, mortars: o.esc.mortars, drones: o.esc.drones }, up: o.allies.filter((a) => a[2]).length, lost: Object.values(R.allies || {}).filter((a) => a.down).length, hurt: hurt.slice(-14), taken: hurt.reduce((n, h) => n + h.d, 0), did: o.did, shots: o.shots, log: window.BOT_LOG ? BOT.log : undefined, notes: BOT.log.filter((l) => /no path|never got|no way|stuck|unreach/i.test(l.k)).map((l) => l.k) };
    }, [j.op, +(env.TOUGH || 1), !env.WALK, SKILL, j.size, j.core2, PERSON ? LEVEL : null]);
    return { ...r, errors: errors.slice(0, 3) };
  } catch (e) { return { crash: e.message.split('\n')[0], errors: errors.slice(0, 3) }; } finally { await page.close().catch(() => {}); }
}
await Promise.all(Array.from({ length: +(env.JOBS || 3) }, async () => { let b = await launchEfcBrowser(['--mute-audio']), n = 0;
  for (let j; (j = todo.shift());) { const t = Date.now(), r = await play(b, j), { op, ...k } = j; fs.appendFileSync(out, JSON.stringify({ ...k, response: op.response, force: op.force, men: op.men ?? op.strength, ...r, real: Math.round((Date.now() - t) / 1000) }) + '\n'); if (++n % 12 === 0) { await b.close(); b = await launchEfcBrowser(['--mute-audio']); } } await b.close(); }));
const rows = fs.readFileSync(out, 'utf8').trim().split('\n').map((l) => JSON.parse(l)); for (const [k] of KINDS) { if (large) break; const cell = (n, a) => { const q = rows.filter((r) => r.kind === k && r.night === n && r.allies === a && !r.crash); return q.length ? `${q.filter((r) => r.won).length}/${q.length}` : '-'; }; console.log(k.padEnd(24), 'day', cell(false, 1), cell(false, 4), 'night', cell(true, 1), cell(true, 4)); }
if (large) for (const [k, size, core2] of LARGES) { const n = `${k} ${size}${core2 ? ' core2' : ''}`, q = rows.filter((r) => r.kind === n && !r.crash), m = (f) => q.length && Math.round(q.reduce((s, r) => s + (f(r) || 0), 0) / q.length); if (q.length) console.log(n.padEnd(20), `won ${q.filter((r) => r.won).length}/${q.length}`, `field ${q.filter((r) => r.done || r.defence === 'held').length}`, 'secs', m((r) => r.secs), 'rebels dead', m((r) => r.battle?.lost), 'Occupiers dead', m((r) => r.battle?.fallen), 'own kills', m((r) => r.kills)); }
