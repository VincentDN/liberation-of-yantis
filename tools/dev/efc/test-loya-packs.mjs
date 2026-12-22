// Every map a player can load finds its files in the build (S79): the photo sky, the ambience pack and the photo surfaces its definition names,
// by day and by night, after the districts' changes. build.py leaves some packs out (UNUSED): a new or re-dressed map that needs one fails here.
// Run after python3 build.py: node tools/dev/efc/test-loya-packs.mjs
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ noMap: true });
try {
  const R = await page.evaluate(() => {
    const miss = [], ids = MAPS.filter((m) => m.ok && MAP_DEFS[m.id]).map((m) => m.id);
    const sky = (id, P) => { if (P && !TEX_PACKS['sky_' + P.key]) miss.push(`${id}: sky ${P.key}`); };
    for (const id of ids) {
      const D = MAP_DEFS[id];
      sky(id, D.skyPhoto); for (const t of Object.keys(EFC_NIGHT.sky)) sky(id + ' at ' + t, efcNightSky(D.atmo, t));
      if (D.sound && !SFX_PACKS[D.sound.pack]) miss.push(`${id}: sound ${D.sound.pack}`);
      for (const k of D.textures || []) if (!TEX_PACKS[k]) miss.push(`${id}: surface ${k}`);
    }
    const songs = Object.keys(EFC_MENU_TRACKS).filter((k) => !efcMusicUrl(k));
    return { ids, miss, songs };
  });
  assert.ok(R.ids.length >= 9, 'the playable maps: ' + R.ids.join(', '));
  assert.deepEqual(R.miss, [], 'every playable map has its files');
  assert.deepEqual(R.songs, [], 'every song of the radio has its file');
  assert.deepEqual(errors, []);
  console.log(`packs: ok (${R.ids.length} maps: ${R.ids.join(', ')})`);
} finally { await browser.close(); }
