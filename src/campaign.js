// Campaign rules for the island: band moves, operations, raid results, end of turn, recruits, supplies, win and lose.
import { REGIONS, OPS, region, startingRebels, recruit, STARTING_STASH, MAX_REBELS, SAVE_VERSION, KINDS } from './campaign-data.js';
import { stashAdd, rebelById, giveXp, downRebel, ready } from './campaign-rebels.js';
import { occupierTurn, aimColumns, destroyColumn } from './campaign-occupier.js';
import { emit } from './events.js';

export { REGIONS, OPS, PERKS, region, SAVE_VERSION } from './campaign-data.js';
export { stashAdd, stashTake, stashCount, rebelStats, choosePerk, perkPoints, perkRank, canTakePerk, equip, ready, rebelById, treat } from './campaign-rebels.js';

const LOG_LINES = 8;

/** A fresh campaign: the camp is ours, every other region is held by the Occupier at full control. */
export function newCampaign(seed = Date.now() % 100000) {
  const regions = {};
  for (const r of REGIONS) regions[r.id] = { owner: r.start === 'resistance' ? 'resistance' : 'occupier', control: r.start ? 0 : 100 };
  return {
    v: SAVE_VERSION, seed, rng: seed || 1, turn: 1, band: 'doru', camp: 'doru', moved: false, regions, columns: [],
    rebels: startingRebels(), recruited: 0, stash: STARTING_STASH(), pending: null, result: null,
    log: ['Turn 1. The Resistance gathers at Saint Doru. Strike a neighbour, or move the band.'],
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

/** Every operation on offer this turn: `{ region, op, level, name, column? }`, region raids first, then column ambushes. */
export function operations(c) {
  if (c.result) return [];
  const list = targets(c).flatMap((id) => region(id).ops.map((op) => ({ region: id, op, level: OPS[op].level, name: OPS[op].name })));
  const reach = [c.band, ...region(c.band).links];
  for (const col of c.columns || []) {
    if (reach.includes(col.at)) list.push({ region: col.at, op: 'column', level: OPS.column.level, name: OPS.column.name, column: col.id });
  }
  return list;
}

export const canMove = (c, to) => !c.result && !c.moved && region(c.band).links.includes(to);

/** Moves the band one region along a link; once a turn. */
export function moveBand(c, to) {
  if (!canMove(c, to)) return false;
  c.band = to;
  c.moved = true;
  note(c, [`The band moves to ${region(to).name}.`]);
  aimColumns(c);
  return true;
}

/** Remembers the chosen operation and rebel so the debrief can apply the raid whatever the raid screen passes on. */
export function launch(c, opInfo, rebelId) {
  const r = rebelById(c, rebelId) || ready(c)[0];
  if (!r || r.wounded) throw new Error('no rebel ready');
  c.pending = { ...opInfo, rebelId: r.id };
  return c.pending;
}

/**
 * Applies a raid. `result` is `{ outcome, rebelId, loot, xp, op?, column? }` (a bare outcome string still works).
 * Extraction: loot to the stash, XP, the region loses control (and flips at 0), or the ambushed column is gone.
 * Killed or timed out: the rebel is wounded for 2 turns and the kit stays on the body.
 */
export function applyRaid(c, regionId, result) {
  const res = typeof result === 'string' ? { outcome: result } : { ...result };
  const p = c.pending && c.pending.region === regionId ? c.pending : {};
  const op = res.op || p.op || region(regionId).ops[0] || 'checkpoint';
  const r = rebelById(c, res.rebelId || p.rebelId) || ready(c)[0];
  const lines = [];
  const reg = c.regions[regionId];
  if (!reg) throw new Error(`no region ${regionId}`);
  if (r) r.raids += 1;
  if (res.outcome === 'extracted') {
    stashAdd(c, [...OPS[op].loot, ...(res.loot || [])]);
    if (r && giveXp(r, (res.xp ?? 0) + OPS[op].xp)) lines.push(`${r.name} reaches level ${r.level}.`);
    if (op === 'column') {
      destroyColumn(c, res.column || p.column);
      lines.push(`The column at ${region(regionId).name} is destroyed.`);
    } else if (reg.owner === 'occupier') {
      reg.control = Math.max(0, reg.control - OPS[op].control);
      if (reg.control === 0) free(c, regionId, lines);
      else lines.push(`Occupier control in ${region(regionId).name} down to ${reg.control} %.`);
    }
  } else if (r) {
    downRebel(r);
    giveXp(r, Math.round((res.xp ?? 0) / 2));
    lines.push(`${r.name} went down. Wounded for 2 turns, the kit is lost.`);
    emit('rebel:lost', { rebelId: r.id });
  }
  c.pending = null;
  c.last = { region: regionId, op, outcome: res.outcome, rebelId: r?.id, lines };
  note(c, lines);
  if (!c.result) endTurn(c);
  return c;
}

function free(c, id, lines) {
  c.regions[id] = { owner: 'resistance', control: 0 };
  lines.push(`${region(id).name} is free!`);
  emit('region:freed', { id });
  if (region(id).recruit && c.rebels.length < MAX_REBELS) {
    const n = recruit(c.recruited++);
    c.rebels.push(n);
    lines.push(`${n.name} joins the Resistance.`);
  }
  if (region(id).capital) {
    c.result = 'liberated';
    emit('campaign:won', {});
  }
}

/** Ends the turn: wounds heal a turn, free regions send supplies, the Occupier moves. */
export function endTurn(c) {
  if (c.result) return c;
  const lines = [];
  for (const r of c.rebels) if (r.wounded) r.wounded -= 1;
  const supplies = REGIONS.filter((r) => c.regions[r.id].owner === 'resistance').flatMap((r) => [...Object.entries(r.yields), ['supplies', 1]].map(([id, n]) => ({ id, kind: KINDS[id], n })));
  stashAdd(c, supplies);
  occupierTurn(c, lines);
  c.turn += 1;
  c.moved = false;
  if (c.result === 'overrun') emit('campaign:lost', {});
  note(c, [`Turn ${c.turn}.`, ...lines]);
  return c;
}
