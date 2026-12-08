// Gun sounds from events: own AK/PM shots, Occupier gunfire by distance (near/mid/far/very far, delayed report, supersonic crack),
// dry fire, reloads, fire-mode switch and brass. Ported from Escape From Claudov C21 (58-efc-gunfire-bands, 77-efc-own-shot).
import { on } from './events.js';
import { A, play, dist, listenerPos, loadPack, setSlow } from './audio-core.js';

/* Gun id -> sound bank. Unknown guns sound like the AK. */
export const BANK = { ak47: 'ak', pm: 'pistol' };
const CLS = { ak: 'rifle', pistol: 'pistol' };

/* Own shot: the AK pair (G3 open air, G4 street) pitched, levelled and given reverb by calibre: [rate, gain, reverb]. Claudov owner
   notes (5-7 Dec 2026): heavy and massive like the AK, adapted to calibre, then toned down twice; these are the final values. */
export const OWN = { takes: { open: 'c21_g3', urban: 'c21_g4' }, gain: 1, verb: 0.55, calibre: { ak: [1, 1, 1], pistol: [1.18, 0.72, 0.85] } };

/* Distance bands (m) and how much extra air the recorded distant takes get; past `reach` a gun is not heard at all. */
export const BANDS = { mid: 40, far: 120, maxD: { ak: 300, pistol: 150 }, reach: { rifle: 700, pistol: 300 }, air: { near: 1, mid: 0.5, far: 0.35, vfar: 0.2 } };

/* Pure: the band for a shot of `bank` heard at d metres: 'near' | 'mid' | 'far' | 'vfar' | null (too far to hear) */
export function bandOf(bank, d) {
  if (d < BANDS.mid) return 'near';
  if (d <= (BANDS.maxD[bank] || 300)) return d < BANDS.far ? 'mid' : 'far';
  return d <= (BANDS.reach[CLS[bank] || 'rifle'] || 0) ? 'vfar' : null;
}

/* Pure: sound key for a band */
export function bandKey(bank, band) {
  if (!band) return null;
  if (band === 'vfar') return bank === 'pistol' ? 'g_pistol_far' : 'g_vfar_rifle';
  return `g_${bank}_${band}`;
}

/* Pure: report delay (speed of sound, capped so far fights still feel connected) */
export function reportDelay(d) { return Math.min(d / 343, 2.7); }

/* Pure: where a bullet fired from m along unit dir passes listener l: { r (miss distance), s (along path), t (crack time) } or null */
export function bulletPass(m, dir, l, speed = 800) {
  const lx = l.x - m.x, ly = l.y - m.y, lz = l.z - m.z, s = lx * dir.x + ly * dir.y + lz * dir.z;
  if (s <= 0) return null;
  const r = Math.sqrt(Math.max(0, lx * lx + ly * ly + lz * lz - s * s));
  return { r, s, t: s / speed + r / 343 };
}

/* Reload timelines per gun (s from reload start): [key, at]; `empty` adds the charging handle / slide release */
export const RELOAD = {
  ak: { steps: [['wf_rifle_magout', 0.3], ['wf_rifle_magin', 1.45], ['wf_rifle_slap', 1.75]], empty: [['wf_rifle_charge', 2.55]] },
  pistol: { steps: [['wf_pistol_magout', 0.2], ['wf_pistol_magin', 0.95]], empty: [['wf_pistol_slide_release', 1.5]] },
};

let space = 'open', shots = 0;
const pending = new Set();
const isOwn = (e) => !e.actor && e.own !== false;

function ownShot(e, bank) {
  if (e.suppressed) { play(bank === 'pistol' ? 'g_sup_pistol_pov' : 'g_sup_rifle_pov', { kind: 'own', gain: 0.45, verb: 0.15, space }); return; }
  const c = OWN.calibre[bank] || OWN.calibre.ak;
  play(OWN.takes[space], { kind: 'own', gain: OWN.gain * c[1], rate: c[0], verb: OWN.verb * c[2], space, vary: 0.03 });
  if (++shots % 3 === 0) play(space === 'urban' ? 'f_brass' : 'f_brass_soft', { kind: 'foley', delay: 0.35 + Math.random() * 0.2, gain: 0.6 });
}

function worldShot(e, bank) {
  const d = dist(e.pos), band = bandOf(bank, d);
  if (!band) return;
  if (e.suppressed) {
    if (d < 80) play(d < 25 ? 'g_sup_near' : 'g_sup_far', { kind: 'world', pos: e.pos, delay: reportDelay(d), ref: 4, gain: 0.7 });
    return;
  }
  const key = bandKey(bank, band);
  play(key, { kind: 'world', pos: e.pos, delay: reportDelay(d), air: BANDS.air[band], ref: 6, verb: band === 'near' ? 0.25 : 0.12, space,
    gain: d > 400 ? 400 / d : 1 });
  if (bank !== 'pistol' && e.dir) {
    const p = bulletPass(e.pos, e.dir, listenerPos());
    if (p && p.r < 8 && p.s > 6) {
      const at = { x: e.pos.x + e.dir.x * p.s, y: e.pos.y + e.dir.y * p.s, z: e.pos.z + e.dir.z * p.s };
      play('c21_a5', { kind: 'crack', pos: at, delay: p.t, ref: 2, gain: 1 - (p.r / 8) * 0.75, stop: 0.45 });
    }
  }
}

function reload(e) {
  const bank = BANK[e.gun] || 'ak', R = RELOAD[bank];
  if (e.phase === 'end') return;
  for (const t of pending) clearTimeout(t);
  pending.clear();
  const steps = R.steps.concat(e.empty ? R.empty : []);
  for (const [key, at] of steps) {
    const t = setTimeout(() => { pending.delete(t); play(key, { kind: 'reload', bus: 'sfx' }); }, at * 1000);
    pending.add(t);
  }
}

/** Space of the current level: 'open' (fields, roads) or 'urban' (streets, harbour sheds); picks the own-shot take and reverb */
export function setSpace(s) { space = s === 'urban' ? 'urban' : 'open'; }

/* Level id -> acoustic space (raid lane level ids from docs/LANES.md) */
export const LEVEL_SPACE = { roadblock: 'open', checkpoint: 'urban', depot: 'urban', range: 'urban' };

export function wireGuns() {
  on('shot', (e) => {
    const bank = BANK[e.gun] || 'ak';
    if (!A.packs.has('gun')) loadPack('gun');
    if (isOwn(e)) ownShot(e, bank); else if (e.pos) worldShot(e, bank);
  });
  on('dry', (e) => play(BANK[e.gun] === 'pistol' ? 'wf_pistol_empty' : 'f_dry', { kind: 'reload' }));
  on('reload', reload);
  on('workbench:fit', (e) => play(e.part ? 'wf_rifle_mount' : 'wf_rifle_unmount', { kind: 'reload', bus: 'ui' }));
  on('mode', (e) => play(BANK[e.gun] === 'pistol' ? 'wf_pistol_selector' : 'wf_rifle_selector', { kind: 'reload' }));
  on('slowmo', (e) => setSlow(e.phase === 'start' ? e.scale ?? 0.65 : 1));
  on('raid:end', () => setSlow(1));
  on('raid:start', (e) => { shots = 0; setSlow(1); setSpace(LEVEL_SPACE[e.level] || 'open'); loadPack('gun'); loadPack('body'); loadPack('voice'); });
}
