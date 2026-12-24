/* LoYa: the second processor core for large battles (docs/loya/LARGE-BATTLES.md; Vincent, 24 Dec 2026: "moving the soldiers thinking to a second
   processor core is approved"). This file: the switch, and how the two sides write to each other. The worker's side is 99zy, the page's 99zz.
   - The worker runs the whole raid with this same script (stand-in page: src/core2/page.js): soldiers, orders, HQ, vehicles, grenades. The page keeps
     you, the picture, the sound and the HUD. It is the engine's own online model: the worker is the host, the page is the player who joined.
   - No memory is shared: GitHub Pages does not send the headers that needs. Poses go over as one block of numbers a step, the rest as calls.
   - EFC_CORE2.on is the switch for large battles. On since 24 Dec 2026: Huge on Rocinante went from about 57 to 95 frames a second. ?core2=0 is the old way, and so is
     a PC with fewer than four cores to spare; tests (EFC_TEST) step a battle themselves and ask for it with ?core2=1 or EFC_CORE2.on = true.
   - EFC_CORE2.all: every other raid too, campaign and Quick (SC8, being built). ?core2=all turns it on. */
function efcC2Default() {
  const q = typeof location !== 'undefined' ? /[?&]core2=(\w+)/.exec(location.search || '') : null; if (q) return q[1] !== '0';
  return !self.EFC_TEST && typeof Worker === 'function' && (navigator.hardwareConcurrency || 4) >= 4;
}
const EFC_CORE2 = {
  on: efcC2Default(), all: typeof location !== 'undefined' && /[?&]core2=all\b/.test(location.search || ''), worker: !!self.EFC_CORE2_JOB, live: false,
  step: 1 / 30, // the worker's step, s
  wait: 45000, // how long the loading screen waits for the worker, ms (11 to 20 s on Rocinante): after that the battle runs the old way
  lost: 8000, // no answer for this long in a battle, ms: the page takes the soldiers over where they stand and goes on the old way
  J: 15, B: 31, // points and bones of a soldier
};
/* A soldier in a step: his number, flags, place (x y z), yaw, pitch, health, crouch, speed (x y z), root height, lean, then gun, points and bones */
const EFC_C2_HEAD = 16, EFC_C2_MAN = EFC_C2_HEAD + 7 + EFC_CORE2.J * 3 + EFC_CORE2.B * 7;
const EFC_C2_F = { alive: 1, seen: 2, gun: 4, sprint: 8, downed: 16, ads: 32, shot: 64, rag: 128, aware: 256, alert: 512 };

/* ---------- What a call may carry ---------- */
/* A soldier goes as his number, his model as the same number, a weapon as its key; a function, a mesh or anything else of the engine goes as nothing */
const efcC2Handles = new Map(); // what a call gave back, under the number the other side knows it by
let efcC2HandleN = 0;
function efcC2Pack(v, d = 0) {
  if (v === null || v === undefined || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') return v;
  if (typeof v !== 'object') return undefined;
  if (v.isVector3) return { $: 'v', a: [v.x, v.y, v.z] };
  if (v.efcC2N) return { $: 'h', n: v.efcC2N };
  if (v.dmgBy && v.pos && v.id !== undefined) { const i = entities.indexOf(v); return i < 0 ? null : { $: 'e', i }; }
  if (v.bones && v.root && v.J) { const i = entities.findIndex((e) => e.model === v); return i < 0 ? null : { $: 'm', i }; }
  if (v.key && v.ai && v.mag !== undefined) return { $: 'w', k: v.key };
  if (v.K && v.root && v.axles) return { $: 'V', i: v.id };
  if (v.mesh && v.p && v.owner !== undefined && v.life !== undefined) return { $: 'M', i: v.id }; // a mine
  if (v.cells && v.covers) return { $: 'W', i: v.id }; // a wall of sandbags
  if (v.id !== undefined && PHYS.bodies[v.id] === v) return { $: 'B', i: v.id }; // a crate or chair that can be knocked over
  if (v.isObject3D || v.isBufferGeometry || v.isMaterial || v.isTexture || v.isQuaternion || v.isMatrix4 || d > 5) return v.isQuaternion ? { $: 'q', a: [v.x, v.y, v.z, v.w] } : null;
  if (v.isColor) return { $: 'c', c: v.getHex() };
  if (ArrayBuffer.isView(v)) return v.slice ? v.slice() : null;
  if (Array.isArray(v)) return v.map((x) => efcC2Pack(x, d + 1));
  if (v instanceof Set) return { $: 'S', a: [...v].map((x) => efcC2Pack(x, d + 1)) };
  if (v instanceof Map) return v.size > 80 ? null : { $: 'P', a: [...v].map((x) => efcC2Pack(x, d + 1)) };
  const o = {}; for (const k in v) { const x = efcC2Pack(v[k], d + 1); if (x !== undefined) o[k] = x; }
  return o;
}
function efcC2Open(v) {
  if (v === null || typeof v !== 'object' || ArrayBuffer.isView(v)) return v;
  if (Array.isArray(v)) return v.map(efcC2Open);
  switch (v.$) {
    case 'v': return new V3(v.a[0], v.a[1], v.a[2]);
    case 'q': return new THREE.Quaternion(v.a[0], v.a[1], v.a[2], v.a[3]);
    case 'e': return entities[v.i] || null;
    case 'm': return entities[v.i] ? entities[v.i].model : null;
    case 'w': return weaponDefByKey(v.k);
    case 'c': return new THREE.Color(v.c);
    case 'V': return EFC_VEH.list.find((V) => V.id === v.i) || null;
    case 'M': return EFC_MINE.list.find((m) => m.id === v.i) || null;
    case 'W': return EFC_PREP.walls.find((w) => w.id === v.i) || null;
    case 'B': return PHYS.bodies[v.i] || null;
    case 'S': return new Set(v.a.map(efcC2Open));
    case 'P': return new Map(v.a.map(efcC2Open));
    case 'h': return efcC2Handles.get(v.n) || null;
    default: { const o = {}; for (const k in v) o[k] = efcC2Open(v[k]); return o; }
  }
}

/* ---------- The same start on both sides ---------- */
/* Both sides place the soldiers, guns, crates, sandbags, trucks and mines of the raid themselves, from one row of chance numbers: so the page has them
   without a word about it. The row starts anew for every soldier and every system, or one draw for a picture on one side would shift all that follows. */
const EFC_C2_RANDOM = Math.random;
function efcC2Chance(seed) { Math.random = efcRng(seed); }
/* Building a model draws too (every shape gets a random name), and only the side that has not built it yet does: it draws from elsewhere */
function efcC2Apart(go) {
  const look = soldierLook, gun = setSoldierGun, car = efcVehMake, apart = (f) => function (...a) { const r = Math.random; Math.random = EFC_C2_RANDOM; try { return f.apply(this, a); } finally { Math.random = r; } };
  /* eslint-disable no-func-assign */
  soldierLook = apart(look); setSoldierGun = apart(gun); efcVehMake = apart(car); try { go(); } finally { soldierLook = look; setSoldierGun = gun; efcVehMake = car; }
  /* eslint-enable no-func-assign */
}
function efcC2StartSame(seed, go) {
  const was = ['raid:placed', 'raid:begin'].map((ev) => [ev, EFC.hooks[ev] || []]), spawn = spawnEntity; // (placed: a hunting party is stood together there, 99)
  const own = (k, f) => function (...a) { efcC2Chance(seed + efcC2Hash(k)); return f.apply(this, a); };
  for (const [ev, L] of was) EFC.hooks[ev] = L.map((f, i) => own((ev === 'raid:begin' ? '' : ev) + f.efcSrc + L.slice(0, i).filter((q) => q.efcSrc === f.efcSrc).length, f)); // by file: one side may have a listener more
  /* eslint-disable no-func-assign */
  spawnEntity = function (e) { efcC2Chance(seed + 7919 * (entities.indexOf(e) + 1)); return spawn(e); };
  EFC_VEH.next = EFC_MINE.next = EFC_PREP.next = 1; // the page may have fought before, the worker never has: a vehicle, mine or wall is known by its number
  try { efcC2Chance(seed); efcC2Apart(go); } finally { Math.random = EFC_C2_RANDOM; for (const [ev, L] of was) EFC.hooks[ev] = L; spawnEntity = spawn; }
  /* eslint-enable no-func-assign */
}
/* The guns are dealt while the map loads, before the start */
const efcC2Arm0 = botArmForMap;
botArmForMap = function (...a) { // eslint-disable-line no-func-assign
  const op = EFC_CORE2.worker ? self.EFC_CORE2_JOB.op : EFC_C2P.w && EFC_C2P.op; if (!op) return efcC2Arm0(...a);
  efcC2Chance(op.seed + 5); try { efcC2Apart(() => efcC2Arm0(...a)); } finally { Math.random = EFC_C2_RANDOM; }
};
function efcC2Hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
/* What each side has made, to compare: soldiers, crates, walls, vehicles */
function efcC2Print() {
  const r = (v) => Math.round(v * 20);
  return { men: entities.map((e) => (e.isPlayer ? 'me' : e.off ? 'off' : [r(e.pos.x), r(e.pos.z), e.weapon && e.weapon.key, e.skin, e.squad, e.alive ? 1 : 0].join())), boxes: COL.length, box: COL.map((b) => [r(b.x0), r(b.y0), r(b.z0), b.m].join()),
    world: (efcCall('world:list') || []).map((c) => [c.id, c.kind, r(c.x), r(c.z), (c.items || []).length].join()), veh: EFC_VEH.list.map((V) => [V.kind, r(V.root.position.x), r(V.root.position.z)].join()) };
}

/* A service that was given a function itself ('works:sandbag') goes on calling that one after it is wrapped: it gets the new one */
function efcC2Services(wrap) {
  const was = new Map(); for (const k in EFC.services) { const f = EFC.services[k]; if (typeof f === 'function' && f.name && self[f.name] === f) was.set(k, f.name); }
  wrap(); for (const [k, n] of was) EFC.services[k] = self[n];
}

/* ---------- Who does what ---------- */
/* Files whose listeners belong to you, your screen and your ears: the page runs them, the worker does not. Everybody else's run in the worker alone */
const EFC_C2_PAGE = new RegExp('^(' + ['00\\w*', '45-efc-sounds', '91c-.*', '96d-.*', '10-efc-raid', '10-efc-raidhud', '10-efc-raid-(magcheck|prone|takedown)', '10-efc-weapon-check', '23\\w?-.*', '40d-.*', '44c-.*', '45d-.*', '45e-.*', '46\\w?-.*', '47-.*', '48-.*',
  '50\\w?-.*', '56\\w?-.*', '57-.*', '58-.*', '59-.*', '6\\d\\w?-.*', '7[0-7]\\w?-.*', '78b-.*', '80-.*', '81-efc-inv-foley', '81c-.*', '82b-.*', '83b-.*', '89\\w?-.*', '90\\w?-.*', '91-.*', '91b-.*', '96b-.*', '96c-.*',
  '97-efc-loya-sounds', '97k-.*', '97m-.*', '97n-efc-loya-post-music', '98b-.*', '98r-efc-loya-captions', '98i-.*', '99f-.*', '99h-.*', '99i-.*', '99k-.*', '99z', '99zc'].join('|') + ')(-|$)');
/* 98h: who is dead is settled there; the marks over the fallen and the warning at the exit are yours */
function efcC2Yours(ev, src) { return EFC_C2_PAGE.test(src) || (ev === 'tick' && src.startsWith('98h-')); }
/* These are asked wherever they happen: the start and the end of a raid, and what a wound of yours comes to */
const EFC_C2_EVERY = /^(raid:(over|warm|placed)|match:left|damage|ui:|loya:|lazy|stash|inv:|world:|ease|gpu|workbench|thumb|loadout|glbguns)/;
/* What the other side has to hear of: the page all that its own listeners wait for, the worker what you do to the raid */
const EFC_C2_TELL = new Set(['rpg:taken', 'downed', 'died', 'mag:readout']);
let efcC2Told = 0; // > 0: it came from the other side
function efcC2Listen(send) {
  const emit = efcEmit;
  efcEmit = function (ev, ...a) { // eslint-disable-line no-func-assign
    if (EFC_CORE2.live && !efcC2Told && ev !== 'tick' && !EFC_C2_EVERY.test(ev) && send(ev, a)) efcC2Sent(ev, a);
    return emit(ev, ...a);
  };
}
function efcC2Sent(ev, a) { if (EFC_CORE2.worker) efcC2Call('event', [ev, a]); else EFC_C2P.out.push(['event', [ev, a.map((x) => efcC2Pack(x))]]); }
function efcC2Heard(ev, a) { efcC2Told++; try { efcEmit(ev, ...a); } finally { efcC2Told--; } }
function efcC2Filter(mine) {
  for (const ev in EFC.hooks) {
    if (EFC_C2_EVERY.test(ev)) continue;
    const L = EFC.hooks[ev]; for (let i = 0; i < L.length; i++) {
      const f = L[i]; if (f.efcC2 || efcC2Yours(ev, f.efcSrc) === mine) continue;
      const g = function (...a) { return EFC_CORE2.live ? undefined : f.apply(this, a); }; g.efcSrc = f.efcSrc; g.efcC2 = true; L[i] = g;
    }
  }
}
