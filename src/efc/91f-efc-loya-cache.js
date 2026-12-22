/* LoYa W60: a supply raid goes for one thing, their supply cache (22 Dec 2026). Partisan's steal, carry and extract (island/convoy/objectives.js:
   'steal' the item, then 'extract' with `carry`; a casualty drops what he carried), on Claudov's own crates and backpack:
   - the cache lies in a crate at the operation's post, which is manned like any target (91e). It is an ordinary item to take, and a big one:
     a full pack has to make room for it;
   - the raid is won by getting out with it. Anything else carried out is loot from a raid that missed its target;
   - go down and it falls beside you. Put it down, or die with it, and the mark shows where it lies. An ally can carry it too (98s).
   The band unpacks it at home: `spoils` carries its contents in place of the cache, and it never lands in the hideout's stash. A map with no crate
   or post for it keeps the old rule (come out with anything). Host only (LoYa is solo). */
const EFC_CACHE = { on: false, had: false, item: 'cache_supplies', name: 'Supply cache', near: 40, load: [] };
EFC_ITEMS[EFC_CACHE.item] = { id: EFC_CACHE.item, name: EFC_CACHE.name, kind: 'loot', w: 12, value: 6000, size: [4, 3], desc: 'Carry it out. The band unpacks it at home.' };

/* What is in it, by the operation's seed: always the helmet a Heavy Fighter needs (no other raid loot has one), and one thing that varies */
const EFC_CACHE_LOAD = ['cargo_helmet', 'med_kit', 'cargo_grenades'], EFC_CACHE_EXTRA = ['pack_s', 'armor_t2', 'loot_wrench', 'cargo_charge', 'cargo_smoke'];
function efcCacheLoad(seed) { return [...EFC_CACHE_LOAD, EFC_CACHE_EXTRA[(Number(seed) >>> 0) % EFC_CACHE_EXTRA.length]]; }

/* The crate for it: the nearest crate to the post, else the nearest container of any kind, that he can walk to; else null */
function efcCacheSpot(P) {
  const far = EFC_CACHE.near, score = (c) => hyp(c.x - P.x, c.z - P.z) + Math.abs(c.y - P.y) * 3 + (c.kind === 'crate' ? 0 : far);
  const L = (efcCall('world:list') || []).filter((c) => c.kind !== 'body' && c.kind !== 'drop' && hyp(c.x - P.x, c.z - P.z) <= far).sort((a, b) => score(a) - score(b));
  return L.find((c) => { const way = findPath(PL.ent.pos, c), end = way && way[way.length - 1]; return end && hyp(end.x - c.x, end.z - c.z) < 2.5 && Math.abs(end.y - c.y) < 1.5; }) || null;
}
function efcCachePlace() {
  const C = EFC_CACHE, O = EFC_OBJ, op = EFC_LOYA_RAID.op; Object.assign(C, { on: false, had: false, load: [] });
  if (!O.on || O.rule !== 'supplies' || !O.post) return;
  const c = efcCacheSpot(O.post), it = c && efcItemNorm({ id: C.item, n: 1 }); if (!it) return;
  // the cache first, then whatever of the crate's own loot still fits beside it
  let grid = efcCall('grid:import', efcCall('grid:container', 'crate'), [it]); if (!grid) return;
  for (const own of c.items) grid = efcCall('grid:import', grid, [own]) || grid;
  const at = { x: c.x, y: c.y, z: c.z, yaw: c.yaw };
  efcNetToAll('w:del', { id: c.id });
  if (efcCall('world:spawn', 'crate', at, grid.entries.map((e) => e.item), C.name) === null) return;
  C.on = true; C.load = efcCacheLoad(op.seed); efcObjDraw();
}
efcOn('raid:begin', efcCachePlace); // after the crates are filled (30) and the target is known (91e)

function efcCacheIn(items) { return (items || []).some((i) => (i && i.id ? i.id : i) === EFC_CACHE.item); }
/* On him now? One brought in from home does not count (91e's own count leaves it out) */
function efcCacheCarried() { return efcCacheIn(efcObjTaken((EFC.inv && efcCall('inv:all', EFC.inv)) || [])); }
/* The container it lies in, wherever that is by now: its crate, a pouch on the ground, a body */
function efcCacheWorld() { return (efcCall('world:list') || []).find((c) => efcCacheIn(c.items)) || null; }

/* 91e asks: is what he carries what he came for? */
const efcCacheSupplied0 = efcObjSupplied;
// eslint-disable-next-line no-global-assign
efcObjSupplied = function (items) { return EFC_CACHE.on ? efcCacheIn(items) : efcCacheSupplied0(items); };

efcOn('inv:changed', () => {
  const C = EFC_CACHE; if (!C.on || !efcRaidLive()) return;
  const now = efcCacheCarried(); if (now === C.had) return;
  C.had = now; efcObjDraw();
  hudMsg(now ? 'You have the supply cache. Carry it out' : 'The supply cache is on the ground', now ? 'ally' : 'enemy', 4);
});
efcOn('downed', (e, on) => {
  const C = EFC_CACHE; if (!C.on || !on || e !== PL.ent || !EFC.inv) return;
  const i = EFC.inv.bag.findIndex((it) => it.id === C.item); if (i < 0 || !efcCacheCarried()) return;
  efcCall('world:put', null, efcCall('inv:remove', EFC.inv, i)); efcEmit('inv:changed');
});

/* ---------- What to do, and where ---------- */
const efcCacheBrief0 = efcLoyaBrief;
// eslint-disable-next-line no-global-assign
efcLoyaBrief = function (op) { return op && op.intent === 'raid' && !op.defend ? 'Take their supplies and get out. The place stays theirs' : efcCacheBrief0(op); }; // (not the line of a raid that frees it)
const efcCacheLines0 = efcObjLines;
// eslint-disable-next-line no-global-assign
efcObjLines = function () {
  const L = efcCacheLines0(), C = EFC_CACHE; if (!C.on || !L.length) return L;
  return [['Take their supply cache', C.had], ...(C.had ? [['Carry it out alive', false]] : [])];
};
const efcCacheMark0 = efcObjMark, _cacheP = new V3();
// eslint-disable-next-line no-global-assign
efcObjMark = function () {
  efcCacheMark0();
  const C = EFC_CACHE, el = EFC_OBJ.mark, me = PL.ent; if (!C.on || C.had || !el || !me.alive) return;
  const w = efcCacheWorld(), d = w ? hyp(w.x - me.pos.x, w.z - me.pos.z) : 0; if (!w || d < 2.5) return;
  _cacheP.set(w.x, w.y + 1, w.z).project(camera);
  if (_cacheP.z >= 1 || Math.abs(_cacheP.x) > 0.97 || Math.abs(_cacheP.y) > 0.95) return;
  el.style.display = 'block'; el.textContent = `Supply cache ${Math.round(d)} m`;
  el.style.transform = `translate(calc(${((_cacheP.x + 1) * 50).toFixed(2)}vw - 50%), calc(${((1 - _cacheP.y) * 50).toFixed(2)}vh - 50%))`;
};

/* ---------- Home ---------- */
function efcCacheSpoils() { return EFC_CACHE.load.map((id) => { const d = efcItemDef(id); return { id, name: d.name, kind: d.kind, cat: null, value: d.value }; }); }
const efcCacheResult0 = efcLoyaResultOf;
// eslint-disable-next-line no-global-assign
efcLoyaResultOf = function (S) {
  const r = efcCacheResult0(S), C = EFC_CACHE; if (!C.on || !r.spoils || !efcCacheIn(r.items)) return r;
  r.spoils = r.spoils.filter((s) => s.id !== C.item).concat(efcCacheSpoils());
  return r;
};
efcOn('raid:over', () => {
  const C = EFC_CACHE, r = EFC_LOYA_RAID.result, box = typeof $ === 'function' && $('efcSumStats'); if (!C.on || !r || !box) return;
  const has = efcCacheIn(r.items);
  box.insertAdjacentHTML('beforeend', `<div class="st${has ? ' wide' : ''}"><span>Supply cache</span><b>${has ? C.load.map((id) => esc(efcItemDef(id).name)).join(', ') : 'Left behind'}</b></div>`);
});
/* The band unpacks it: the hideout's stash gets everything he carried but the cache */
const efcCacheCommit0 = EFC.services['raid:commit'];
efcProvide('raid:commit', (result, inv) => efcCacheCommit0(result, inv && Array.isArray(inv.bag) && efcCacheIn(inv.bag) ? { ...inv, bag: inv.bag.filter((it) => it.id !== EFC_CACHE.item) } : inv));
efcOn('match:left', () => Object.assign(EFC_CACHE, { on: false, had: false, load: [] }));
efcProvide('cache:state', () => { const C = EFC_CACHE, w = C.on && !C.had ? efcCacheWorld() : null; return { on: C.on, had: C.had, load: C.load.slice(), at: w ? { id: w.id, kind: w.kind, x: w.x, y: w.y, z: w.z } : null }; });

/* Its picture: an olive ammunition box with a rope handle (52-efc-thumb-props.js) */
const efcCacheThumb0 = efcTpLoot;
// eslint-disable-next-line no-global-assign
efcTpLoot = function (g, id) {
  if (id !== EFC_CACHE.item) return efcCacheThumb0(g, id);
  const olive = efcTpMat(0x4d5434, 0.8), dark = efcTpMat(0x23261f, 0.6, 0.3), pale = efcTpMat(0xb8b094, 0.85);
  efcTpBox(g, 1.2, 0.5, 0.7, olive, 0, 0.25, 0); efcTpBox(g, 1.26, 0.1, 0.76, olive, 0, 0.54, 0);
  for (const x of [-0.42, 0.42]) efcTpBox(g, 0.08, 0.62, 0.78, dark, x, 0.3, 0);
  efcTpBox(g, 0.4, 0.2, 0.02, pale, 0, 0.27, 0.36); for (const s of [-1, 1]) efcTpTorus(g, 0.13, 0.025, 5, 12, pale, s * 0.62, 0.32, 0, 0, Math.PI / 2, 0);
};
