// The Occupier's turn: columns leave Claudov, march one region a turn on the nearest free region, and retake it or overrun the camp.
import { REGIONS, region } from './campaign-data.js';
import { ready } from './campaign-rebels.js';

export const COLUMN_EVERY = 3; // a column leaves the capital every 3 turns from turn 3
export const MAX_COLUMNS = 3;
export const RETAKEN_CONTROL = 50;

/** Seeded random in 0..1 kept in the save, so a loaded game plays out the same. */
export function rand(c) {
  c.rng = (Math.imul(c.rng ?? c.seed ?? 1, 1664525) + 1013904223) >>> 0;
  return c.rng / 4294967296;
}

/** Shortest path (region ids, start excluded) from `from` to the nearest region that passes `goal`. */
export function pathTo(from, goal) {
  const prev = { [from]: null };
  const queue = [from];
  while (queue.length) {
    const id = queue.shift();
    if (id !== from && goal(id)) {
      const path = [];
      for (let at = id; at !== from; at = prev[at]) path.unshift(at);
      return path;
    }
    for (const l of region(id).links) if (!(l in prev)) { prev[l] = id; queue.push(l); }
  }
  return [];
}

const free = (c) => (id) => c.regions[id].owner === 'resistance';

/** Points each column's `to` at its next step towards the nearest free region (null when there is none). */
export function aimColumns(c) {
  for (const col of c.columns) col.to = pathTo(col.at, free(c))[0] ?? null;
}

function spawn(c, log) {
  const capital = REGIONS.find((r) => r.capital).id;
  if (c.regions[capital].owner !== 'occupier' || c.columns.length >= MAX_COLUMNS) return;
  if (c.turn < COLUMN_EVERY || c.turn % COLUMN_EVERY) return;
  const freed = REGIONS.filter((r) => c.regions[r.id].owner === 'resistance').length;
  const strength = Math.min(3, 1 + Math.floor((freed - 1) / 2));
  c.nextColumn = (c.nextColumn ?? 0) + 1;
  c.columns.push({ id: `col${c.nextColumn}`, at: capital, to: null, strength });
  log.push(`An Occupier column (strength ${strength}) leaves ${region(capital).name}.`);
}

/** A column stands in a free region: the band fights it off, or it retakes the region, or it overruns the camp. */
function arrive(c, col, log) {
  const here = region(col.at).name;
  if (c.band === col.at) {
    const fit = ready(c);
    const hurt = Math.min(fit.length, col.strength - 1);
    for (let i = 0; i < hurt; i++) {
      const r = fit.splice(Math.floor(rand(c) * fit.length), 1)[0];
      r.wounded = Math.max(r.wounded, 1);
      log.push(`${r.name} is wounded holding ${here}.`);
    }
    if (!ready(c).length && col.at === c.camp) return overrun(c, log);
    log.push(`The band beats off the column at ${here}.`);
    return true;
  }
  if (col.at === c.camp) return overrun(c, log);
  c.regions[col.at] = { owner: 'occupier', control: RETAKEN_CONTROL };
  log.push(`The Occupier retakes ${here}.`);
  return true;
}

function overrun(c, log) {
  c.result = 'overrun';
  log.push(`The column overruns the camp at ${region(c.camp).name}.`);
  return true;
}

/** Moves every column one step, resolves arrivals (a resolved column is gone), then maybe sends a new one. */
export function occupierTurn(c, log) {
  aimColumns(c);
  const left = [];
  for (const col of c.columns) {
    if (col.to) {
      (c.moves ||= []).push({ id: col.id, from: col.at, to: col.to });
      col.at = col.to;
      log.push(`A column marches into ${region(col.at).name}.`);
    }
    const done = c.regions[col.at].owner === 'resistance' && arrive(c, col, log);
    if (!done) left.push(col);
    if (c.result) break;
  }
  c.columns = left;
  spawn(c, log);
  aimColumns(c);
}

/** Removes a column after a won ambush. */
export function destroyColumn(c, id) {
  const before = c.columns.length;
  c.columns = c.columns.filter((col) => col.id !== id);
  return c.columns.length < before;
}
