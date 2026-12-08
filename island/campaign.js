// Campaign rules for the island: band moves, operations and their Claudov map, raid results, end of turn, recruits, win and lose.
import { REGIONS, OPS, region, CAMP, startingRebels, recruit, MAX_REBELS, SAVE_VERSION, START_SUPPLIES } from './campaign-data.js';
import { rebelById, giveXp, downRebel, ready, perkMap } from './campaign-rebels.js';
import { occupierTurn, aimColumns, destroyColumn, rand } from './campaign-occupier.js';

export { REGIONS, OPS, PERKS, region, SAVE_KEY, SAVE_VERSION, TREAT_COST } from './campaign-data.js';
export { choosePerk, perkPoints, perkRank, canTakePerk, perkMap, ready, rebelById, treat } from './campaign-rebels.js';

const LOG_LINES = 10;

/** A fresh campaign: the camp is ours, every other region is held by the Occupier at full control. */
export function newCampaign(seed = Date.now() % 100000) {
  const regions = {};
  for (const r of REGIONS) regions[r.id] = { owner: r.start === 'resistance' ? 'resistance' : 'occupier', control: r.start ? 0 : 100 };
  return {
    v: SAVE_VERSION, seed, rng: seed || 1, turn: 1, band: CAMP, camp: CAMP, moved: false, regions, columns: [], marks: [], moves: [],
    rebels: startingRebels(), recruited: 0, supplies: START_SUPPLIES, pending: null, last: null, result: null, opCount: 0,
    log: [`Turn 1. The Resistance gathers at ${region(CAMP).name}. Strike a neighbour, or move the band.`],
  };
}

function note(c, lines) {
  c.log = [...c.log, ...lines].slice(-LOG_LINES);
}

/** Regions the band can strike: its own region and its neighbours that the Occupier holds. */
export function targets(c) {
  const here = region(c.band);
  return [here.id, ...here.links].filter((id) => c.regions[id].owner === 'occupier');
}

/** Operations on offer this turn: `{ region, op, map, name, column? }`, region raids first, then column ambushes. */
export function operations(c) {
  if (c.result) return [];
  const list = targets(c).flatMap((id) => region(id).ops.map((op) => ({ region: id, op, map: region(id).map, name: OPS[op].name })));
  const reach = [c.band, ...region(c.band).links];
  for (const col of c.columns) {
    if (reach.includes(col.at)) list.push({ region: col.at, op: 'column', map: region(col.at).map, name: OPS.column.name, column: col.id });
  }
  return list;
}

export const canMove = (c, to) => !c.result && !c.moved && region(c.band).links.includes(to);

/** Moves the band one road; once a turn. */
export function moveBand(c, to) {
  if (!canMove(c, to)) return false;
  c.band = to;
  c.moved = true;
  note(c, [`The band moves to ${region(to).name}.`]);
  aimColumns(c);
  return true;
}

/** Builds the `loya-op` record the game page reads (docs/loya/BRIDGE.md) and remembers it as pending. */
export function launch(c, o, rebelId, night = false) {
  const r = rebelById(c, rebelId) || ready(c)[0];
  if (!r || r.wounded) throw new Error('no rebel ready');
  c.opCount += 1;
  const op = {
    id: `op${c.seed}-${c.opCount}`, region: o.region, op: o.op, map: o.map, night: !!night, seed: Math.floor(rand(c) * 1e9),
    column: o.column || null, rebel: { id: r.id, name: r.name, level: r.level, perks: perkMap(r), cosmetics: r.cosmetics },
  };
  c.pending = op;
  return op;
}

/** Folds the operator screen's cosmetics edits (`loya-rebel-look`) into the roster. */
export function applyLooks(c, looks) {
  for (const [id, look] of Object.entries(looks || {})) {
    const r = rebelById(c, id);
    if (r && look) r.cosmetics = { ...r.cosmetics, ...look };
  }
  return c;
}

/**
 * Applies `loya-result` `{ opId, outcome, kills, xp, carriedValue, items }` to the pending operation. Returns false when it does
 * not match. Extracted: XP, control falls (the region flips at 0) or the column is gone, supplies. Killed or timeout: wounded 2 turns.
 */
export function applyResult(c, res) {
  const p = c.pending;
  if (!p || !res || (res.opId && res.opId !== p.id)) return false;
  const r = rebelById(c, p.rebel.id);
  const reg = c.regions[p.region];
  const def = OPS[p.op] || OPS.checkpoint;
  const lines = [];
  r.raids += 1;
  r.kills += res.kills || 0;
  if (res.outcome === 'extracted') {
    if (giveXp(r, (res.xp || 0) + def.xp)) lines.push(`${r.name} reaches level ${r.level}.`);
    c.supplies += def.supplies || 0;
    if (p.op === 'column') {
      destroyColumn(c, p.column);
      c.marks.push({ region: p.region, kind: 'ambush' });
      lines.push(`The column at ${region(p.region).name} is destroyed.`);
    } else if (reg.owner === 'occupier') {
      reg.control = Math.max(0, reg.control - def.control);
      c.marks.push({ region: p.region, kind: 'raid' });
      if (reg.control === 0) free(c, p.region, lines);
      else lines.push(`Occupier control in ${region(p.region).name} down to ${reg.control} %.`);
    }
    if (res.items?.length) lines.push(`${res.items.length} item${res.items.length > 1 ? 's' : ''} brought back to the stash.`);
  } else {
    downRebel(r);
    giveXp(r, Math.round((res.xp || 0) / 2));
    lines.push(res.outcome === 'timeout' ? `${r.name} missed the extraction. Wounded for 2 turns, the kit is lost.` : `${r.name} went down. Wounded for 2 turns, the kit is lost.`);
  }
  c.marks = c.marks.slice(-12);
  c.pending = null;
  c.last = { region: p.region, op: p.op, outcome: res.outcome, rebelId: r.id, kills: res.kills || 0, lines };
  note(c, lines);
  if (!c.result) endTurn(c);
  return true;
}

function free(c, id, lines) {
  c.regions[id] = { owner: 'resistance', control: 0 };
  c.marks.push({ region: id, kind: 'freed' });
  lines.push(`${region(id).name} is free!`);
  if (region(id).recruit && c.rebels.length < MAX_REBELS) {
    const n = recruit(c.recruited++);
    c.rebels.push(n);
    lines.push(`${n.name} joins the Resistance.`);
  }
  if (region(id).capital) c.result = 'liberated';
}

/** Ends the turn: wounds heal a turn, free regions send supplies, the Occupier moves (c.moves lists the column moves to animate). */
export function endTurn(c) {
  if (c.result) return c;
  const lines = [];
  c.moves = [];
  for (const r of c.rebels) if (r.wounded) r.wounded -= 1;
  const freed = REGIONS.filter((r) => c.regions[r.id].owner === 'resistance');
  c.supplies += freed.reduce((a, r) => a + (r.kind === 'town' ? 2 : 1), 0);
  occupierTurn(c, lines);
  c.turn += 1;
  c.moved = false;
  note(c, [`Turn ${c.turn}.`, ...lines]);
  return c;
}
