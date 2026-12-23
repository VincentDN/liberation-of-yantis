/* LoYa W11: a convoy carries what the island said it carries (22 Dec 2026). The operation brings the convoy's manifest (op.cargo, the island's
   equipment ids: island/shared/campaign/cargo.js) and in the raid that load is in the crates of the weapons truck, in place of the random
   ones that lay beside it:
   - open a crate (the ordinary search) and it is found. What you carry out is yours and the band's, like any loot (91e, `spoils`);
   - once the APC and the MRAP are beaten and you are out, the band brings what is still in the crates you opened. A crate nobody opened
     stays on the road, and after a raid that was not won only what you carried comes home;
   - burn the weapons truck and half of what nobody has opened yet burns with it (Partisan's rule for a burnt vehicle, cargo.js).
   The result gains { cargo: [{ id, name, kind, cat }] }, what the band brings; island/loya/homecoming.js reads it. An operation without a manifest keeps
   the ordinary crates. Host only (LoYa is solo). */

/* The island's equipment as the item that stands for it. island/loya/spoils.js turns each back into the same equipment (test-homecoming.mjs) */
const EFC_CARGO_ITEMS = {
  ak74: 'w_ak47', ak74m: 'w_ak74m', rpk: 'w_rpk', medkit: 'med_kit', rig: 'pack_s', plates: 'armor_t2', tools: 'loot_wrench', radio: 'loot_valves',
  pkm: 'w_pkm', rpg: 'cargo_rpg', rockets: 'cargo_rockets', grenades: 'cargo_grenades', smoke: 'cargo_smoke', explosives: 'cargo_charge', helmet: 'cargo_helmet', nvg: 'cargo_nvg',
  // W72: what the higher classes ask for and nothing in the game gave
  surgical: 'cargo_surgical', gp25: 'cargo_gp25', quad: 'cargo_quad', fpv: 'cargo_fpv', jammer: 'cargo_jammer', designator: 'cargo_finder', atgm: 'cargo_atgm', mines: 'mine_at', scope: 'part_acog', suppressor: 'part_sil',
};
/* Equipment the band uses and no raid item stood for: carried home, not used in the raid */
for (const [id, name, w, value, size] of [
  ['cargo_pkm', 'PKM machine gun', 7.5, 7000, [5, 2]], /* saves of before 23 Dec 2026: the column now carries the gun itself (18n) */ ['cargo_rpg', 'RPG-7 launcher', 6.3, 8000, [5, 2]], ['cargo_rockets', 'PG-7 rockets', 6.6, 3000, [3, 2]],
  ['cargo_grenades', 'Box of grenades', 2.4, 1800, [2, 1]], ['cargo_smoke', 'Box of smoke grenades', 2, 1200, [2, 1]], ['cargo_charge', 'Demolition charge', 3, 4000, [2, 2]],
  ['cargo_helmet', 'Steel helmet', 1.5, 2200, [2, 2]], ['cargo_nvg', 'Night vision goggles', 0.6, 9000, [2, 1]],
  // these also turn up in the ordinary loot (24-efc-loot-tables.js), all but the missile launcher
  ['cargo_surgical', 'Surgical kit', 1.2, 5200, [2, 2]], ['cargo_gp25', 'GP-25 grenade launcher', 1.5, 4600, [2, 1]], ['cargo_quad', 'Recon quadcopter', 1.1, 7800, [2, 2]], ['cargo_fpv', 'FPV strike drone', 1.6, 5600, [2, 2]],
  ['cargo_jammer', 'Radio jammer', 3.2, 8800, [2, 2]], ['cargo_finder', 'Laser rangefinder', 0.7, 8200, [2, 1]], ['cargo_atgm', 'Guided missile launcher', 12, 18000, [5, 2]],
]) EFC_ITEMS[id] = { id, name, kind: 'loot', w, value, size };

const EFC_CARGO = {
  on: false, crates: [], down: false, // crates: [{ items, id (once on the ground), open }]
  spots: [[2, -4.5], [-3, -4.8], [7, 4.5], [-2, 4.7], [12, 4.6], [-7, -4.6]], // beside the weapons truck, the nearest first
  name: 'Convoy cargo',
};

/* ---------- Loading: the manifest into as few crates as hold it, the big things first ---------- */
function efcCargoList(manifest) {
  const out = [];
  for (const [gear, n] of Object.entries(manifest || {})) for (let i = 0; i < Math.min(12, n | 0); i++) if (EFC_CARGO_ITEMS[gear]) out.push(efcItemNorm({ id: EFC_CARGO_ITEMS[gear], n: 1 }));
  const area = (it) => { const s = efcItemDef(it.id).size; return s[0] * s[1]; };
  return out.sort((a, b) => area(b) - area(a));
}
function efcCargoPack(list) {
  const grids = [];
  for (const it of list) {
    let done = false;
    for (let i = 0; i < grids.length && !done; i++) { const g = efcCall('grid:import', grids[i], [it]); if (g) { grids[i] = g; done = true; } }
    if (!done && grids.length < EFC_CARGO.spots.length) { const g = efcCall('grid:import', efcCall('grid:container', 'crate'), [it]); if (g) grids.push(g); }
  }
  return grids.map((g) => ({ items: g.entries.map((e) => e.item), id: null, open: false }));
}
function efcCargoBegin() {
  const C = EFC_CARGO, op = EFC_LOYA_RAID.op; Object.assign(C, { on: false, crates: [], down: false });
  if (!EFC_AMB.on || !op || op.quick || !op.cargo) return;
  C.crates = efcCargoPack(efcCargoList(op.cargo)); C.on = C.crates.length > 0; if (!C.on) return;
  // the weapons crates held back with the column (94b: around the truck, by the road) give way to the real load
  EFC_AMB.left = EFC_AMB.left.filter((c) => !(c.kind === 'crate' && c.x > -5 && c.x < 9));
}
efcOn('raid:begin', efcCargoBegin); // after 97c's own, which holds the road's crates back

/* ---------- Unloading, where the truck really stopped ---------- */
const efcCargoDismountBase = efcAmbDismount;
// eslint-disable-next-line no-global-assign
efcAmbDismount = function () {
  efcCargoDismountBase();
  const C = EFC_CARGO, V = EFC_AMB.veh && EFC_AMB.veh.guns; if (!C.on || C.down || !V) return;
  C.down = true; const dx = V.x - EFC_AMB.slots.guns;
  C.crates.forEach((c, i) => {
    const [x0, z0] = C.spots[i], x = clamp(x0 + dx, -66, 66); let z = z0;
    if (EFC_VEH.list.some((W) => Math.abs(x - W.x) < W.K.half[0] + 0.7 && Math.abs(z - W.z) < W.K.half[1] + 0.5)) z += Math.sign(z) * 1.2;
    c.id = efcCall('world:spawn', 'crate', { x, y: gy0(x, z), z, yaw: i * 0.7 }, c.items, C.name);
  });
  efcAmbObjectives();
};
function efcCargoWorld(c) { return c.id === null ? null : (efcCall('world:list') || []).find((w) => w.id === c.id) || null; }
efcOn('ui:panel', (open, kind, cid) => {
  if (!open || kind !== 'loot') return;
  const c = EFC_CARGO.crates.find((q) => q.id !== null && q.id === cid); if (!c || c.open) return;
  c.open = true; efcAmbObjectives();
});

/* ---------- The truck burns: half of what is still closed, whole things, rounded down ---------- */
efcOn('vehicle:dead', (V) => {
  const C = EFC_CARGO; if (!C.on || V.role !== 'guns') return;
  const shut = C.crates.filter((c) => !c.open), total = {}, kept = {};
  for (const c of shut) for (const it of c.items) total[it.id] = (total[it.id] || 0) + 1;
  for (const c of shut) {
    c.items = c.items.filter((it) => { kept[it.id] = (kept[it.id] || 0) + 1; return kept[it.id] <= Math.floor(total[it.id] / 2); });
    const w = efcCargoWorld(c); if (w) efcWorldSendGrid(w, efcCall('grid:import', efcCall('grid:container', 'crate'), c.items));
  }
  C.crates = C.crates.filter((c) => c.open || c.items.length || c.id !== null);
  if (shut.length) hudMsg('The weapons truck burns, and half its load with it', 'enemy', 4);
  efcAmbObjectives();
});

/* ---------- What to do: the convoy mission's own lines and dot (97c) ---------- */
function efcCargoFound() { return EFC_CARGO.crates.filter((c) => c.open).length; }
const efcCargoLinesBase = efcAmbList;
// eslint-disable-next-line no-global-assign
efcAmbList = function () {
  const L = efcCargoLinesBase(), C = EFC_CARGO; if (!C.on || !C.down || !L.length) return L;
  const n = efcCargoFound(), all = n === C.crates.length, won = efcAmbBeaten(), k = 1 + efcAmbTurrets().length;
  return [...L.slice(0, k), [`Open the weapons truck's crates (${n} of ${C.crates.length})`, all], ...(won ? [[n ? 'Get out. The band brings what you leave in open crates' : 'Get out', false]] : [])];
};
const efcCargoMarkBase = efcAmbMark, _cargoP = new V3();
// eslint-disable-next-line no-global-assign
efcAmbMark = function () {
  efcCargoMarkBase();
  const C = EFC_CARGO, me = PL.ent; if (!C.on || !C.down || !me.alive || !EFC_AMB.done || !EFC_AMB.mark || EFC_AMB.mark.style.display === 'block') return;
  let best = null, bd = Infinity;
  for (const c of C.crates) { const w = c.open ? null : efcCargoWorld(c); if (!w) continue; const d = hyp(w.x - me.pos.x, w.z - me.pos.z); if (d < bd) { bd = d; best = w; } }
  if (best && bd > 2.5) efcAmbMarkAt(_cargoP.set(best.x, best.y + 1, best.z), `Crate ${Math.round(bd)} m`);
};

/* ---------- The result ---------- */
const efcCargoResultBase = efcLoyaResultOf;
// eslint-disable-next-line no-global-assign
efcLoyaResultOf = function (S) {
  const r = efcCargoResultBase(S), C = EFC_CARGO; if (!C.on) return r;
  r.cargo = [];
  if (r.outcome !== 'extracted' || !r.objective || !r.objective.done) return r;
  for (const c of C.crates) {
    const w = c.open ? efcCargoWorld(c) : null; if (!w) continue;
    for (const it of w.items) { const d = efcItemDef(it.id); if (d) r.cargo.push({ id: d.id, name: d.name, kind: d.kind, cat: d.weapon ? d.weapon.cat : null }); }
  }
  return r;
};
efcOn('raid:over', () => {
  const C = EFC_CARGO, r = EFC_LOYA_RAID.result, box = typeof $ === 'function' && $('efcSumStats'); if (!C.on || !C.down || !r || !box) return;
  box.insertAdjacentHTML('beforeend', `<div class="st"><span>Convoy crates opened</span><b>${efcCargoFound()} of ${C.crates.length}</b></div>`);
});
efcOn('match:left', () => Object.assign(EFC_CARGO, { on: false, crates: [], down: false }));
efcProvide('cargo:state', () => ({ on: EFC_CARGO.on, down: EFC_CARGO.down, found: efcCargoFound(), crates: EFC_CARGO.crates.map((c) => ({ id: c.id, open: c.open, items: c.items.map((i) => i.id) })) }));

/* ---------- Their thumbnails (52-efc-thumb-props.js) ---------- */
const efcCargoThumbBase = efcTpLoot;
// eslint-disable-next-line no-global-assign
efcTpLoot = function (g, id) {
  if (!String(id).startsWith('cargo_')) return efcCargoThumbBase(g, id);
  const olive = efcTpMat(0x4d5434, 0.8), dark = efcTpMat(0x23261f, 0.6, 0.3), steel = efcTpMat(0x565a58, 0.45, 0.6), wood = efcTpMat(0x6a4426, 0.6), pale = efcTpMat(0xb8b094, 0.85), Z = EFC_TP_HALF;
  const box = (lid) => { efcTpBox(g, 1, 0.36, 0.56, lid, 0, 0.18, 0); for (const x of [-0.36, 0.36]) efcTpBox(g, 0.07, 0.38, 0.58, dark, x, 0.18, 0); };
  if (id === 'cargo_pkm') {
    efcTpBox(g, 0.9, 0.17, 0.1, steel, 0, 0.5, 0); efcTpCyl(g, 0.03, 0.03, 0.95, 8, dark, 0.9, 0.53, 0, 0, 0, Z); efcTpCyl(g, 0.018, 0.018, 0.7, 6, dark, 0.75, 0.45, 0, 0, 0, Z);
    efcTpBox(g, 0.5, 0.2, 0.07, wood, -0.68, 0.45, 0, 0, 0, 0.08); efcTpBox(g, 0.08, 0.24, 0.07, wood, -0.3, 0.31, 0, 0, 0, -0.25); efcTpBox(g, 0.34, 0.27, 0.2, olive, 0.08, 0.28, 0.02);
    for (const s of [-1, 1]) efcTpCyl(g, 0.015, 0.015, 0.55, 5, dark, 1.05, 0.26, s * 0.13, s * 0.45, 0, 0);
  } else if (id === 'cargo_rpg') {
    efcTpCyl(g, 0.055, 0.055, 1.5, 10, steel, 0, 0.5, 0, 0, 0, Z); efcTpCyl(g, 0.085, 0.085, 0.5, 10, wood, -0.1, 0.5, 0, 0, 0, Z); efcTpCyl(g, 0.13, 0.055, 0.2, 10, dark, -0.84, 0.5, 0, 0, 0, -Z);
    for (const x of [0.18, 0.42]) efcTpBox(g, 0.06, 0.24, 0.05, wood, x, 0.34, 0, 0, 0, -0.15); efcTpBox(g, 0.16, 0.13, 0.08, dark, 0.3, 0.63, 0.06);
  } else if (id === 'cargo_rockets') {
    for (let i = 0; i < 3; i++) { const z = (i - 1) * 0.28; efcTpCyl(g, 0.045, 0.045, 0.7, 6, pale, -0.3, 0.14, z, 0, 0, Z); efcTpCyl(g, 0.12, 0.07, 0.3, 8, olive, 0.18, 0.14, z, 0, 0, Z); efcTpCyl(g, 0.02, 0.12, 0.3, 8, olive, 0.48, 0.14, z, 0, 0, -Z); }
  } else if (id === 'cargo_grenades' || id === 'cargo_smoke') {
    const smoke = id === 'cargo_smoke'; box(smoke ? efcTpMat(0x5c625c, 0.8) : olive);
    for (const x of [-0.2, 0, 0.2]) { if (smoke) efcTpCyl(g, 0.075, 0.075, 0.24, 10, pale, x, 0.48, 0); else efcTpAdd(g, new THREE.DodecahedronGeometry(0.11, 0), olive, x, 0.45, 0); efcTpBox(g, 0.03, 0.1, 0.05, steel, x, smoke ? 0.64 : 0.58, 0); }
  } else if (id === 'cargo_charge') {
    for (const x of [-0.24, 0, 0.24]) efcTpBox(g, 0.22, 0.24, 0.62, pale, x, 0.12, 0); for (const z of [-0.18, 0.18]) efcTpBox(g, 0.76, 0.26, 0.06, dark, 0, 0.13, z);
    efcTpBox(g, 0.24, 0.09, 0.2, olive, 0, 0.3, 0); efcTpCyl(g, 0.012, 0.012, 0.4, 5, efcTpMat(0xa83426, 0.6), 0.2, 0.32, 0.1, 0, 0.5, Z);
  } else if (id === 'cargo_helmet') {
    efcTpAdd(g, new THREE.SphereGeometry(0.5, 12, 6, 0, TAU, 0, Z), olive, 0, 0.12, 0); efcTpCyl(g, 0.51, 0.56, 0.09, 12, olive, 0, 0.1, 0); efcTpTorus(g, 0.34, 0.02, 4, 10, dark, 0, 0.1, 0.12, 0.5, 0, Math.PI, Math.PI);
  } else if (id === 'cargo_surgical') {
    const cloth = efcTpMat(0x5a6350, 0.85), red = efcTpMat(0xa83426, 0.7), blade = efcTpMat(0xb9bfc0, 0.3, 0.7);
    efcTpBox(g, 1.1, 0.08, 0.8, cloth, 0, 0.04, 0); efcTpBox(g, 1.1, 0.6, 0.06, cloth, 0, 0.32, -0.42, -0.3); efcTpBox(g, 0.3, 0.09, 0.03, red, 0, 0.36, -0.39, -0.3); efcTpBox(g, 0.09, 0.3, 0.03, red, 0, 0.36, -0.385, -0.3);
    for (const x of [-0.38, -0.22, -0.06]) { efcTpBox(g, 0.05, 0.03, 0.34, blade, x, 0.1, 0.12); efcTpBox(g, 0.03, 0.02, 0.2, blade, x, 0.1, -0.14); }
    efcTpCyl(g, 0.07, 0.07, 0.22, 8, pale, 0.2, 0.15, 0.02, Z, 0, 0); efcTpCyl(g, 0.07, 0.07, 0.22, 8, pale, 0.4, 0.15, 0.02, Z, 0, 0); efcTpBox(g, 0.4, 0.03, 0.05, dark, 0, 0.1, 0.33);
  } else if (id === 'cargo_gp25') {
    efcTpCyl(g, 0.11, 0.11, 0.62, 12, dark, 0.25, 0.5, 0, 0, 0, Z); efcTpCyl(g, 0.13, 0.13, 0.1, 12, steel, 0.52, 0.5, 0, 0, 0, Z); efcTpCyl(g, 0.085, 0.085, 0.02, 10, steel, 0.575, 0.5, 0, 0, 0, Z);
    efcTpBox(g, 0.42, 0.2, 0.18, steel, -0.24, 0.5, 0); efcTpBox(g, 0.56, 0.06, 0.1, dark, 0, 0.64, 0); efcTpBox(g, 0.13, 0.32, 0.12, dark, -0.34, 0.27, 0, 0, 0, -0.3); efcTpTorus(g, 0.09, 0.015, 4, 8, steel, -0.14, 0.36, 0); efcTpBox(g, 0.05, 0.2, 0.03, steel, -0.1, 0.74, 0.1);
  } else if (id === 'cargo_quad' || id === 'cargo_fpv') {
    const fpv = id === 'cargo_fpv', skin = fpv ? dark : pale;
    efcTpBox(g, fpv ? 0.5 : 0.56, fpv ? 0.1 : 0.17, 0.24, skin, 0, 0.32, 0);
    for (const s of [-1, 1]) efcTpBox(g, 1.15, 0.045, 0.07, fpv ? steel : skin, 0, 0.32, 0, 0, s * 0.72, 0);
    for (const x of [-0.43, 0.43]) for (const z of [-0.38, 0.38]) { efcTpCyl(g, 0.05, 0.05, 0.12, 6, dark, x, 0.37, z); efcTpBox(g, 0.44, 0.012, 0.045, dark, x, 0.44, z, 0, x * z > 0 ? 0.5 : -0.5, 0); if (!fpv) efcTpBox(g, 0.03, 0.26, 0.03, skin, x, 0.18, z); }
    if (fpv) { efcTpCyl(g, 0.09, 0.09, 0.44, 8, olive, 0.08, 0.2, 0, 0, 0, Z); efcTpCyl(g, 0.02, 0.09, 0.2, 8, olive, 0.4, 0.2, 0, 0, 0, -Z); efcTpBox(g, 0.3, 0.1, 0.16, olive, -0.05, 0.42, 0); }
    else { efcTpBox(g, 0.13, 0.13, 0.13, dark, 0.32, 0.24, 0); efcTpCyl(g, 0.04, 0.04, 0.03, 8, steel, 0.4, 0.24, 0, 0, 0, Z); }
  } else if (id === 'cargo_jammer') {
    efcTpBox(g, 0.8, 0.52, 0.34, olive, 0, 0.27, 0); efcTpBox(g, 0.7, 0.24, 0.02, dark, 0, 0.34, 0.18); for (const x of [-0.24, -0.08, 0.08]) efcTpCyl(g, 0.045, 0.045, 0.05, 8, steel, x, 0.34, 0.2, Z, 0, 0); efcTpBox(g, 0.14, 0.09, 0.02, efcTpMat(0x7fae5a, 0.4), 0.25, 0.36, 0.195);
    for (const [x, h] of [[-0.3, 0.5], [-0.1, 0.62], [0.1, 0.62], [0.3, 0.5]]) efcTpCyl(g, 0.028, 0.034, h, 6, dark, x, 0.53 + h / 2, -0.06); efcTpBox(g, 0.4, 0.04, 0.05, dark, 0, 0.12, 0.19);
  } else if (id === 'cargo_finder') {
    efcTpBox(g, 0.62, 0.3, 0.44, olive, 0, 0.32, 0); efcTpBox(g, 0.5, 0.06, 0.36, dark, 0, 0.5, 0); for (const x of [-0.16, 0.16]) { efcTpCyl(g, 0.11, 0.11, 0.12, 12, dark, x, 0.33, 0.27, Z, 0, 0); efcTpCyl(g, 0.085, 0.085, 0.02, 10, efcTpMat(x < 0 ? 0x7a2c26 : 0x31507a, 0.15, 0.5), x, 0.33, 0.34, Z, 0, 0); }
    efcTpCyl(g, 0.07, 0.08, 0.14, 8, dark, 0.12, 0.33, -0.28, Z, 0, 0); efcTpBox(g, 0.08, 0.04, 0.08, efcTpMat(0xa83426, 0.6), 0.16, 0.55, 0.04); efcTpBox(g, 0.66, 0.06, 0.06, dark, 0, 0.14, 0);
  } else if (id === 'cargo_atgm') {
    efcTpCyl(g, 0.12, 0.12, 1.5, 10, olive, 0.05, 0.66, 0, 0, 0, Z); for (const x of [-0.7, 0.8]) efcTpCyl(g, 0.145, 0.145, 0.08, 10, dark, x, 0.66, 0, 0, 0, Z);
    efcTpBox(g, 0.3, 0.26, 0.2, steel, -0.12, 0.43, 0.08); efcTpCyl(g, 0.05, 0.05, 0.03, 8, efcTpMat(0x31507a, 0.15, 0.5), 0.05, 0.46, 0.08, 0, 0, Z); efcTpCyl(g, 0.05, 0.06, 0.14, 8, dark, -0.12, 0.28, 0);
    for (const [x, z, rx, rz] of [[0.18, 0, 0, 0.75], [-0.32, 0.2, -0.7, -0.45], [-0.32, -0.2, 0.7, -0.45]]) efcTpCyl(g, 0.02, 0.02, 0.5, 5, dark, x - 0.05, 0.14, z, rx, 0, rz);
  } else {
    efcTpBox(g, 0.62, 0.3, 0.26, dark, 0, 0.4, 0); for (const x of [-0.18, 0.18]) { efcTpCyl(g, 0.11, 0.12, 0.34, 12, dark, x, 0.4, 0.26, Z, 0, 0); efcTpCyl(g, 0.09, 0.09, 0.02, 12, efcTpMat(0x2e6a4a, 0.15, 0.5), x, 0.4, 0.44, Z, 0, 0); }
    efcTpTorus(g, 0.36, 0.03, 4, 12, olive, 0, 0.42, -0.1, Z, 0, 0);
  }
};
