// World and body sounds from events: bullet impacts, hit-marker ticks, footsteps, player hurt/death, bandage, loot foley, UI.
import { on } from './events.js';
import { play } from './audio-core.js';

/* Impact surface -> key; unknown surfaces sound like dirt */
export const IMPACT = { concrete: 'i_concrete', stone: 'i_concrete', dirt: 'i_dirt', sand: 'i_dirt', grass: 'i_dirt', metal: 'i_metal',
  wood: 'i_wood', glass: 'i_glass', water: 'i_water', flesh: 'i_flesh' };

/* Footstep surface -> key */
export const STEP = { concrete: 's_concrete', stone: 's_concrete', dirt: 's_dirt', sand: 's_dirt', grass: 's_grass', gravel: 's_gravel',
  metal: 's_metal', wood: 's_wood', water: 's_water' };

/* Loot item -> inventory foley class. Items are strings or { id, kind }; matched on the words in them. */
export function lootKey(item) {
  const s = (typeof item === 'string' ? item : `${item?.kind || ''} ${item?.id || ''} ${item?.name || ''}`).toLowerCase();
  if (/ak|rifle|gun|rpk|sks/.test(s)) return /pm|pistol|makarov/.test(s) ? 'invf_short_pick' : 'invf_rifle_pick';
  if (/pm|pistol/.test(s)) return 'invf_short_pick';
  if (/mag/.test(s)) return 'invf_mag_pick';
  if (/ammo|round|cartridge|7\.62|9x18/.test(s)) return 'invf_ammo_pick';
  if (/med|bandage|kit|morphine/.test(s)) return 'invf_med_pick';
  if (/muzzle|optic|scope|grip|stock|handguard|rail|part|attach/.test(s)) return 'invf_part_pick';
  if (/armou?r|plate|vest/.test(s)) return 'invf_plate_pick';
  if (/cloth|bandana|shirt|hat|pants|fabric/.test(s)) return 'invf_fabric_pick';
  if (/metal|scrap|tool/.test(s)) return 'invf_metal_pick';
  return 'invf_small_pick';
}

let lastStep = 0, lastHover = 0;

export function wireWorld() {
  // Our bullet hit someone: tick (hit / head / kill), flesh thud at the target
  on('hit', (e) => {
    if (e.actor || e.kill !== undefined) {
      const tick = e.kill ? 'c21_h3' : e.part === 'head' ? 'c21_h2' : 'c21_h1';
      play(tick, { kind: 'marker', bus: 'ui', vary: 0.02 });
      if (e.kill) play('b_fall', { kind: 'body', pos: e.pos, delay: 0.45, ref: 3 });
    }
    if (e.pos) play(e.part === 'head' ? 'i_head' : 'i_flesh', { kind: 'impact', pos: e.pos, ref: 3 });
  });
  on('impact', (e) => {
    if (!e.pos) return;
    play(IMPACT[e.surface] || 'i_dirt', { kind: 'impact', pos: e.pos, ref: 3 });
    if (Math.random() < 0.18 && (e.surface === 'metal' || e.surface === 'concrete' || e.surface === 'stone')) {
      play('i_ric', { kind: 'impact', pos: e.pos, ref: 3, gain: 0.7, delay: 0.02 });
    }
  });
  on('footstep', (e) => {
    const now = performance.now();
    if (now - lastStep < 120) return;
    lastStep = now;
    const run = Math.min(1, (e.speed || 3) / 6);
    play(STEP[e.surface] || 's_dirt', { kind: 'step', gain: 0.55 + 0.45 * run, vary: 0.08 });
    if (run > 0.7 && Math.random() < 0.35) play('s_gear', { kind: 'step', gain: 0.4 });
  });
  on('player:hurt', (e) => {
    play('p_hurt', { kind: 'body', gain: Math.min(1, 0.5 + (e.damage || 10) / 60) });
    if (e.from) play('i_whiz', { kind: 'impact', pos: e.from, gain: 0.5 });
  });
  on('player:dead', () => { play('p_down', { kind: 'body' }); play('p_heart', { kind: 'body', delay: 0.6, gain: 0.7 }); });
  on('bandage', (e) => play(e.phase === 'end' ? 'invf_med_place' : 'invf_med_pick', { kind: 'loot' }));
  on('loot:take', (e) => play(lootKey(e.item), { kind: 'loot', bus: 'ui' }));
  on('extract:near', () => play('ui_notify', { kind: 'ui', bus: 'ui' }));
  on('ui:click', (e) => play(e?.kind === 'back' ? 'ui_back' : e?.kind === 'error' ? 'ui_error' : e?.kind === 'confirm' ? 'ui_confirm' : 'ui_click', { kind: 'ui', bus: 'ui' }));
  on('ui:hover', () => {
    const now = performance.now();
    if (now - lastHover < 60) return;
    lastHover = now;
    play('ui_hover', { kind: 'ui', bus: 'ui', gain: 0.6 });
  });
}
