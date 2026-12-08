// Audio lane unit tests: manifest and files, credits for every file, levelling, distance bands, bullet crack, barks, settings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { slowParams, sliderGain, levelGain, pickTake, airCutoff, setFiles, packOf, TARGET } from '../../src/audio-core.js';
import { bandOf, bandKey, reportDelay, bulletPass, RELOAD, BANK } from '../../src/audio-guns.js';
import { IMPACT, STEP, lootKey } from '../../src/audio-world.js';
import { barkLine, CAPTIONS, voiceOf, actorPos } from '../../src/audio-voice.js';
import { pieceFor, PIECES } from '../../src/audio-music.js';
import { normalise, loadAudioSettings, saveAudioSettings, DEFAULTS } from '../../src/audio-settings.js';

const FILES = JSON.parse(readFileSync('data/audio.json', 'utf8'));
const CREDITS = JSON.parse(readFileSync('assets/audio/credits.json', 'utf8'));
setFiles(FILES);
const allFiles = [...Object.values(FILES.packs).flatMap((p) => Object.values(p).flat()), ...Object.values(FILES.music)];

test('every manifest file exists, is relative and is credited to a known source', () => {
  for (const f of allFiles) {
    assert.ok(!f.startsWith('/') && !f.includes('../'), f);
    assert.ok(existsSync(f), 'missing ' + f);
    const rows = CREDITS.files[f];
    assert.ok(rows && rows.length, 'no credit for ' + f);
    for (const r of rows) assert.ok(CREDITS.sources[r.source], 'unknown source ' + r.source);
  }
});

test('only CC0, own work or our ElevenLabs output', () => {
  for (const [id, s] of Object.entries(CREDITS.sources)) {
    assert.match(String(s.licence), /CC0|own|ElevenLabs/i, id + ': ' + s.licence);
  }
});

test('samples stay small: preloaded packs under 4 MB, every file under 3 MB', () => {
  let packs = 0;
  for (const p of ['ui', 'gun', 'body', 'voice']) for (const fs of Object.values(FILES.packs[p])) for (const f of fs) packs += statSync(f).size;
  assert.ok(packs < 4e6, 'packs ' + packs);
  for (const f of allFiles) assert.ok(statSync(f).size < 3e6, f);
});

test('every key a module plays is in the manifest', () => {
  const keys = new Set(Object.values(FILES.packs).flatMap((p) => Object.keys(p)));
  const used = ['c21_g3', 'c21_g4', 'c21_a5', 'f_brass', 'f_brass_soft', 'f_dry', 'c21_h1', 'c21_h2', 'c21_h3', 'b_fall', 'i_flesh', 'i_head',
    'i_ric', 'i_whiz', 's_gear', 'p_hurt', 'p_down', 'p_heart', 'invf_med_pick', 'invf_med_place', 'ui_notify', 'ui_click', 'ui_back',
    'ui_error', 'ui_confirm', 'ui_hover', 'wf_rifle_selector', 'wf_pistol_selector', 'wf_pistol_empty', 'ir_open', 'ir_urban', 'g_sup_rifle_pov', 'g_sup_pistol_pov', 'g_sup_near', 'g_sup_far', 'wf_rifle_mount', 'wf_rifle_unmount',
    ...Object.values(IMPACT), ...Object.values(STEP),
    ...Object.values(RELOAD).flatMap((r) => [...r.steps, ...r.empty].map((s) => s[0])),
    ...Object.keys(CAPTIONS).map((l) => 'bark_w_' + l),
    ...[0, 1, 2, 3].flatMap((v) => [`pain_w_hit_v${v}`, `pain_w_death_v${v}`]),
    ...['rifle', 'short', 'mag', 'ammo', 'med', 'part', 'plate', 'fabric', 'metal', 'small'].map((k) => `invf_${k}_pick`)];
  for (const bank of Object.values(BANK)) for (const b of ['near', 'mid', 'far', 'vfar']) used.push(bandKey(bank, b));
  for (const k of used) assert.ok(keys.has(k), 'not in manifest: ' + k);
  for (const k of Object.keys(PIECES)) assert.ok(FILES.music[k], 'no music file for ' + k);
  assert.equal(packOf('c21_g3'), 'gun');
});

test('levelling and sliders', () => {
  assert.equal(sliderGain(0), 0);
  assert.equal(sliderGain(1), 1);
  assert.equal(sliderGain(0.5), 0.25);
  assert.equal(sliderGain(7), 1);
  assert.ok(Math.abs(levelGain(TARGET.own - 6, 'own') - 2) < 0.01);
  assert.equal(levelGain(undefined, 'own'), 1);
  assert.equal(levelGain(-100, 'own'), 8, 'capped');
  for (const k of Object.keys(FILES.packs.voice)) assert.ok(FILES.lufs[k] > -40, 'silent take? ' + k);
});

test('pickTake never repeats the last take', () => {
  for (let i = 0; i < 200; i++) {
    const last = i % 4, n = pickTake(4, last);
    assert.ok(n >= 0 && n < 4 && n !== last);
  }
  assert.equal(pickTake(1, 0), 0);
});

test('gunfire bands by distance, delay, air', () => {
  assert.equal(bandOf('ak', 10), 'near');
  assert.equal(bandOf('ak', 80), 'mid');
  assert.equal(bandOf('ak', 200), 'far');
  assert.equal(bandOf('ak', 500), 'vfar');
  assert.equal(bandOf('ak', 900), null);
  assert.equal(bandOf('pistol', 250), 'vfar');
  assert.equal(bandOf('pistol', 400), null);
  assert.equal(bandKey('ak', 'vfar'), 'g_vfar_rifle');
  assert.ok(Math.abs(reportDelay(343) - 1) < 1e-9);
  assert.equal(reportDelay(5000), 2.7);
  assert.ok(airCutoff(0) > airCutoff(300));
  assert.ok(airCutoff(5000) >= 1400);
});

test('bullet crack: passes near, not behind', () => {
  const m = { x: 0, y: 0, z: 0 }, dir = { x: 0, y: 0, z: -1 };
  const p = bulletPass(m, dir, { x: 2, y: 0, z: -100 }, 800);
  assert.ok(Math.abs(p.r - 2) < 1e-9 && Math.abs(p.s - 100) < 1e-9);
  assert.ok(p.t > 100 / 800);
  assert.equal(bulletPass(m, dir, { x: 0, y: 0, z: 50 }), null);
});

test('barks: lines, aliases, captions, voices, positions', () => {
  assert.equal(barkLine('spot'), 'spot');
  assert.equal(barkLine('Contact'), 'spot');
  assert.equal(barkLine('fall back'), 'fall_back');
  assert.equal(barkLine('shots'), 'spot');
  assert.equal(barkLine('nonsense'), null);
  const a = {}, b = {};
  assert.equal(voiceOf(a), voiceOf(a));
  assert.notEqual(voiceOf(a), voiceOf(b));
  assert.deepEqual(actorPos({ pos: { x: 1, y: 2, z: 3 } }), { x: 1, y: 2, z: 3 });
  assert.equal(actorPos({ position: { x: 1, y: 0, z: 3 } }).y, 1.6);
  assert.equal(actorPos(null), null);
});

test('loot foley by item', () => {
  assert.equal(lootKey('ak47'), 'invf_rifle_pick');
  assert.equal(lootKey({ id: 'pm' }), 'invf_short_pick');
  assert.equal(lootKey({ kind: 'mag' }), 'invf_mag_pick');
  assert.equal(lootKey({ kind: 'attachment', id: 'optic-collimator' }), 'invf_part_pick');
  assert.equal(lootKey('bandage'), 'invf_med_pick');
  assert.equal(lootKey(undefined), 'invf_small_pick');
});

test('music per screen', () => {
  assert.equal(pieceFor('title'), 'menu');
  assert.equal(pieceFor('raid'), 'raid_bed');
  assert.equal(pieceFor('range'), null);
  assert.equal(pieceFor('end'), 'anthem');
});

test('settings: defaults, clamping, round trip, bad storage', () => {
  assert.deepEqual(normalise(null), DEFAULTS);
  assert.equal(normalise({ music: 3 }).music, 1);
  assert.equal(normalise({ sfx: -1 }).sfx, 0);
  assert.equal(normalise({ muted: 'yes' }).muted, false);
  const mem = new Map(), storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  saveAudioSettings(storage, { music: 0.2, muted: true });
  assert.equal(loadAudioSettings(storage).music, 0.2);
  assert.equal(loadAudioSettings(storage).muted, true);
  assert.deepEqual(loadAudioSettings({ getItem: () => '{bad' }), DEFAULTS);
  assert.deepEqual(loadAudioSettings(null), DEFAULTS);
});

test('slow-mo: muffled and lower as time slows, untouched at full speed', () => {
  assert.deepEqual(slowParams(1), { cutoff: 20000, rate: 1 });
  const a = slowParams(0.8), b = slowParams(0.5);
  assert.ok(b.cutoff < a.cutoff && a.cutoff < 20000);
  assert.ok(b.rate < a.rate && b.rate >= 0.8);
  assert.deepEqual(slowParams(0.1), slowParams(0.5), 'clamped');
});
