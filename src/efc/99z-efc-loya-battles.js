/* LoYa: drop-in large battles for testing (Vincent, 23 Dec 2026: "a series of drop-in large combat encounters so I can test the feel of lategame
   large fights myself", from the developer menu). This file: which battles there are, their operation, starting one, and keeping it away from the
   campaign. The fight itself (numbers, the rebel squads, HQ) is 99za, the menu 99zb.
   - A battle is an ordinary operation (loya:start, 91) with op.battle = its id, so every system of a late campaign raid runs in it as it is. It is not
     op.quick: a Quick raid has no response, armour, minefields or prepared ground.
   - Nothing of it is kept. While EFC_BATTLE.on (from the click to the menu after it) no storage key but the settings is written (efcBattleGuard,
     under every writer there is), and what the page itself holds is put back at the end: the stash is never asked for the kit nor given anything,
     weapon progress (06r) and the chosen map are restored, the extra soldiers leave the page. The campaign is only read, for your rebel's look.
   - It ends on the menu with the list open again; the summary offers the same battle again. */
const EFC_BATTLE = { on: false, op: null, base: 0, prev: null, won: false };
/* The soldiers at the start: you and your four, `more` rebels, `foes` Occupiers. `men`: how many Occupiers the battle has in all; `squad`: how many of them HQ sends at a time */
const EFC_BATTLE_SIZES = {
  heavy: { name: 'Heavy', more: 5, foes: 24, men: 48, squad: 5 }, // as many at once as the heaviest raid the campaign has
  large: { name: 'Large', more: 15, foes: 32, men: 68, squad: 6 },
  huge: { name: 'Huge', more: 25, foes: 44, men: 90, squad: 8 },
  front: { name: 'Front', more: 55, foes: 90, men: 180, squad: 12, core2: true }, // only with the soldiers on the second core (99zx); without it the next smaller
};
const EFC_BATTLE_COLUMN = { armour: true };
const EFC_BATTLES = [
  { id: 'suburbs', name: 'Street battle in the Suburbs', line: 'Assault, day. Armour drives the street, mortars and drones follow.', op: { map: 'lotissement', op: 'depot', tough: 1.5, time: 'day', weather: 'clear' } },
  { id: 'orion', name: 'Storm Fort Orion', line: 'Assault, night. Their base, with elites on every wall.', op: { map: 'outpost', op: 'outpost', time: 'night', weather: 'clear' } },
  { id: 'crossroads', name: 'Battle for Oros crossroads', line: 'Assault, dusk. Open fields, long sight lines, armour on the west road.', op: { map: 'roadblock', op: 'checkpoint', tough: 1.1, time: 'dusk', weather: 'clear' } },
  { id: 'marezha', name: 'Hold Marezha', line: 'Defence, rain. You are dug in. All of them come in three waves, then an MRAP.', op: { map: 'claudov', op: 'ambush', defend: 'Marezha', prepared: true, time: 'day', weather: 'rain' } },
  { id: 'ridge', name: 'Last stand on Elatos ridge', line: 'Defence, dawn fog. They come up every slope.', op: { map: 'elatos', op: 'ambush', defend: 'the band', hill: 'ridge', time: 'dawn', weather: 'fog' } },
  { id: 'column', name: 'Break the armoured column', line: 'Ambush at dawn. APC, MRAP and trucks full of men.', op: { map: 'convoy', op: 'column', column: EFC_BATTLE_COLUMN, prepared: true, time: 'dawn', weather: 'clear' } },
];
const EFC_BATTLE_BAND = [['mila', 'Mila', 'sharpshooter'], ['dragan', 'Dragan', 'gunteamleader'], ['ivana', 'Ivana', 'surgeon'], ['petar', 'Petar', 'antiarmour']]
  .map(([id, name, cls]) => ({ id, name, class: cls, level: 8 }));
const EFC_BATTLE_NAMES = 'Stavro Anka Luka Neva Marko Zora Ilya Danica Pavle Rada Nikos Vesna Goran Tasia Milan Jelka Stefan Irina Boris Katya Yannis Sanja Viktor Lena Andrei'.split(' ');
const EFC_BATTLE_FROM = ['Khorava', 'Velekha', 'Marezha', 'Myrtia', 'Ghoravi', 'Vrisi']; // one squad a place
const EFC_BATTLE_CLASSES = ['machinegunner', 'veteran', 'grenadier', 'medic', 'antiarmour', 'marksman', 'rifleman', 'engineer', 'breacher', 'rifleman'];
const EFC_BATTLE_SQUAD = 5;

/* The operation of a battle that is loading, running or on its summary, or null: a test battle (op.battle) or a large battle of the campaign
   (op.large, 99ze). What is only for testing, and keeps nothing, asks for op.battle or EFC_BATTLE.on */
function efcBattleOp() { const op = EFC_LOYA_RAID.op; return op && (op.battle || op.large) ? op : null; }
function efcBattleSize(op = efcBattleOp()) { return op && op.large ? efcLargeSize(op) : EFC_BATTLE_SIZES[op && op.size] || EFC_BATTLE_SIZES.heavy; }
function efcBattleMake(id, size) {
  const B = EFC_BATTLES.find((b) => b.id === id); if (!B) return null;
  const Z = !EFC_BATTLE_SIZES[size] ? 'heavy' : EFC_BATTLE_SIZES[size].core2 && !EFC_CORE2.on ? 'huge' : size, S = EFC_BATTLE_SIZES[Z], lead = efcLoyaQuickRebel(), seed = (Math.random() * 1e9) >>> 0;
  const more = Array.from({ length: S.more }, (_, i) => ({ id: 'battle-' + i, name: EFC_BATTLE_NAMES[i % EFC_BATTLE_NAMES.length], from: EFC_BATTLE_FROM[Math.floor(i / EFC_BATTLE_SQUAD) % EFC_BATTLE_FROM.length], class: EFC_BATTLE_CLASSES[i % EFC_BATTLE_CLASSES.length], level: 5 }));
  return { id: 'battle-' + seed.toString(36), battle: id, size: Z, region: 'battle', response: 3, force: 1.6, men: S.men, strength: S.men, rebels: B.op.defend ? 0 : S.more, seed, news: [],
    rebel: { id: (lead && lead.id) || 'player', name: (lead && lead.name) || 'Rebel', level: 10, perks: { slowmo: 3, steady: 1, mule: 1, tough: 1 }, cosmetics: (lead && lead.cosmetics) || {} },
    allies: EFC_BATTLE_BAND.map((a) => ({ ...a })), volunteers: more, ...B.op };
}

/* ---------- Nothing is written ---------- */
const EFC_BATTLE_KEEPS = /(^|:)(dc_settings|dc_gpu\w*|dc_perf_last|loya-dev|loya-volume)$/; // settings and the machine's own notes
function efcBattleGuard() {
  if (typeof Storage === 'undefined') return;
  let tab = null; try { tab = sessionStorage; } catch (e) { return; } // no storage at all: nothing to keep out of
  for (const fn of ['setItem', 'removeItem']) {
    const base = Storage.prototype[fn];
    Storage.prototype[fn] = function (k, ...v) { return EFC_BATTLE.on && this !== tab && !EFC_BATTLE_KEEPS.test(k) ? undefined : base.call(this, k, ...v); };
  }
}
efcBattleGuard();
/* The stash: its own kit out, nothing back in, and the choice of loadout stays as it was */
for (const [name, own] of [['raid:kit', () => efcBattleKit()], ['raid:commit', () => true], ['stash:setFreeKit', () => true]]) {
  const base = EFC.services[name]; efcProvide(name, (...a) => (EFC_BATTLE.on ? own() : base ? base(...a) : undefined));
}
/* What a fighter of the late game carries. The issue of the campaign (99c) has no say in it */
function efcBattleKit() {
  const kit = efcInvNew(), item = (id, o) => Object.assign(efcItemNorm({ id, n: 1, ...o }), { ...o });
  const gun = item('w_ak47', { res: 300 }), short = item('w_mp5', { res: 180 });
  gun.mods = efcModNorm(gun, { parts: ['part_ak_b33', 'part_holo', 'part_ak_rk1', 'part_ak_dtk1', 'part_ak_polymer'] });
  Object.assign(kit.slots, { primary: gun, sidearm: short, armor: item('armor_t3'), pack: item('pack_l') });
  for (const it of [item('med_kit'), item('med_kit'), { ...item('med_bandage'), n: 5 }, item('mine_at'), item('mine_at')]) efcInvAdd(kit, it);
  return kit;
}
const efcBattleWarm0 = efcStartWarmArms, efcBattleIssue0 = efcIssue, efcBattleNeed0 = efcFirstRaidNeed, efcBattleVest0 = efcFirstRaidVest;
/* eslint-disable no-func-assign */
efcStartWarmArms = function () { return EFC_BATTLE.on ? efcCall('inv:weapons', efcBattleKit()) : efcBattleWarm0(); };
efcIssue = function () { return EFC_BATTLE.on ? null : efcBattleIssue0(); };
efcFirstRaidNeed = function (c) { return EFC_BATTLE.on ? '' : efcBattleNeed0(c); }; // nobody is taught anything here
efcFirstRaidVest = function (c) { return EFC_BATTLE.on ? false : efcBattleVest0(c); };
/* No way to the island, no operation kept for a reload, no price for leaving, no level-up, no body to go back for */
const efcBattleIsland0 = efcLoyaToIsland, efcBattleLive0 = efcLoyaKeepLive, efcBattleCost0 = efcLeaveCost, efcBattleLeft0 = efcLeftKeep, efcBattleLvl0 = efcLvlPlan, efcBattleRec0 = efcRecoverable;
efcLoyaToIsland = function (hash) { if (!EFC_BATTLE.on) efcBattleIsland0(hash); };
efcLoyaKeepLive = function (op, began) { if (!EFC_BATTLE.on) efcBattleLive0(op, began); };
efcLeaveCost = function () { return EFC_BATTLE.on ? null : efcBattleCost0(); };
efcLeftKeep = function (result) { if (!EFC_BATTLE.on) efcBattleLeft0(result); };
efcLvlPlan = function () { return EFC_BATTLE.on ? null : efcBattleLvl0(); };
efcRecoverable = function () { return !EFC_BATTLE.on && efcBattleRec0(); };
const efcBattleFinish0 = EFC.loya.finish;
EFC.loya.finish = function (r) { return EFC_BATTLE.on ? r : efcBattleFinish0(r); };

/* ---------- Coming in and going out ---------- */
async function efcBattleStart(id, size) {
  const B = EFC_BATTLE; if (EFC_SLICE || B.on || B.opening || MATCH.state !== 'menu' || UI.busy || MATCH.online || netInLobby()) return false;
  const op = efcBattleMake(id, size); if (!op) return false;
  B.opening = true;
  try {
    if (!EFC_LAZY.started) efcLazyStart('battle');
    await EFC_LAZY.promise; // the guns and heads first: this makes many soldiers
    efcBattleTrim(op);
    B.prev = { op: EFC.loya.op, map: Settings.map, mode: Settings.mode, uiMap: EFC_UI.map, ally: EFC_ALLY.volunteers, ars: structuredClone({ wxp: ARS.wxp, k: ARS.k, h: ARS.h, px: ARS.px, ch: ARS.ch, chMaps: ARS.chMaps }) };
    Object.assign(B, { on: true, op, won: false }); if (!B.base) B.base = entities.length;
    EFC.loya.op = null; EFC_ALLY.volunteers = op.volunteers.length;
    const skin = efcLoyaSkinId(efcLoyaLookFor(op.rebel)); // your rebel, as the operator screen dresses it (92)
    if (Settings.skin !== skin) { Settings.skin = skin; saveSettings(); if (VM_LOOK.hand) vmSetLook(skin, 0); soldierLookAll(); }
    efcCall('loya:start', { op, rebel: op.rebel });
    return true;
  } catch (e) { console.error('[efc] the battle could not start', e); efcBattleEnd(); if (MATCH.state === 'menu') toMenu('main'); return false; } finally { B.opening = false; }
}
/* The soldiers a battle added leave the page, or a campaign raid after it would find them waiting as HQ's reserves. next: a battle that uses them */
function efcBattleTrim(next) {
  const B = EFC_BATTLE; if (!B.base || next) return;
  for (const e of entities.splice(B.base)) { netDisposeModel(e.model); efcSoldierDrop(e.model); } // (89k: his bones' texture, and the list of heads, would keep him)
  for (const e of entities) if (e.aw) e.aw.clear();
  B.base = 0; EFC_ALLY.on = [];
}
function efcBattleEnd() {
  const B = EFC_BATTLE, P = B.prev; if (!B.on) return;
  B.on = false; B.prev = null; B.op = null;
  if (EFC_LOYA_RAID.op && EFC_LOYA_RAID.op.battle) Object.assign(EFC_LOYA_RAID, { op: null, result: null, kit: null });
  delete EFC.cfg.insertSeed; efcLoyaAutoDeploy = false;
  EFC.loya.op = P.op; EFC_ALLY.volunteers = P.ally; EFC_UI.map = P.uiMap; Object.assign(ARS, P.ars);
  Settings.map = P.map; Settings.mode = P.mode; saveSettings();
}
/* Any menu screen but the deploy screen it passes through on its way in: the battle is over (91 has cleared the operation just before) */
efcOn('ui:screen', (name) => { if (EFC_BATTLE.on && name !== 'deploy' && MATCH.state === 'menu') { efcBattleEnd(); if (!EFC_BATTLE.again) { efcBattleTrim(null); efcEmit('battle:left'); } } });
const efcBattleSumLeave0 = efcSumLeave;
efcSumLeave = function (to) {
  const op = EFC_BATTLE.on && EFC_SUM.s ? EFC_BATTLE.op : null; if (!op) { efcBattleSumLeave0(to); return; }
  EFC_BATTLE.again = to === 'again';
  try { efcBattleSumLeave0('hideout'); toMenu('main'); } finally { EFC_BATTLE.again = false; }
  if (to === 'again') efcBattleStart(op.battle, op.size);
};

/* ---------- What it says ---------- */
const efcBattleLabels0 = efcLoyaSumLabels, efcBattleQuit0 = efcQuitText, efcBattleBrief0 = efcLoyaBrief;
efcLoyaSumLabels = function () { if (!EFC_BATTLE.on) { efcBattleLabels0(); return; } $('efcSumAgain').textContent = 'Fight again'; $('efcSumHide').textContent = 'Choose another battle'; };
efcQuitText = function () { return EFC_BATTLE.on ? ['This battle is only for testing. Your campaign, stash and experience stay as they are.'] : efcBattleQuit0(); };
efcLoyaBrief = function (op) { const B = op && op.battle && EFC_BATTLES.find((b) => b.id === op.battle); return B && !op.defend && op.op !== 'column' ? `${B.name}. Your squads attack in ${EFC_BATTLE_FIGHT.wait} seconds` : efcBattleBrief0(op); };
/* eslint-enable no-func-assign */
efcOn('raid:over', () => {
  const B = EFC_BATTLE; if (!B.on) return;
  if (B.won) { $('efcSumTitle').textContent = 'Battle won'; $('efcSum').dataset.res = 'extracted'; }
  for (const d of $('efcSumStats').querySelectorAll('.st')) if (/^XP/.test(d.textContent)) d.remove();
  $('efcSumStats').insertAdjacentHTML('beforeend', `<div class="st"><span>Occupiers down</span><b>${EFC_BATTLE_FIGHT.fallen}</b></div><div class="st"><span>Rebels down</span><b>${EFC_BATTLE_FIGHT.lost}</b></div>`);
  $('efcSumItems').innerHTML = ''; $('efcSumTot').innerHTML = '<span>A test battle. Nothing here counts for your campaign, stash or experience.</span>';
});
