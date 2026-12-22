/* LoYa loading plan, step 1: the raid's own sound packs land while the loading screen is up. Seven packs were asked for at 'raid:begin' (by
   45d, 45g, 56, 57, 58 and 81), so their scripts were read and their sounds decoded together in the first seconds of the raid, with the
   garbage collection that follows. They are now loaded one after the other from the start of the map build, beside the engine's own chain
   (sfxBootGame, 05a-sfx.js), and the loading screen waits for both, at most EFC_SOUNDWARM.cap ms once the map is ready: a slow connection
   or a pack that never comes does not hold the raid. The callers still ask at 'raid:begin' and get the same promise: that is the fallback
   for a pack that is late, and for a page where sound has not started yet (no press so far: no AudioContext, so nothing to decode with).
   What is decoded does not change: the first take of each bank, enemy voices only once their speaker is there (45d-efc-bark-voice.js). */
const EFC_SOUNDWARM = {
  packs: ['realism_space', 'realism_fire', 'realism_body', 'pain', 'inventory_foley', 'barks_shield', 'barks'], // most needed first, the 14 MB of voices last
  cap: 6000, // longest wait after the map is ready
  step: 3000, // a pack slower than this no longer holds the next one back
  job: null, last: null,
};
function efcSoundWarmSleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
/* Loads the raid's packs, once per page; null while there is no audio context */
function efcSoundWarm() {
  const S = EFC_SOUNDWARM;
  if (S.job || !AU.ctx) return S.job;
  S.job = (async () => {
    const asked = [];
    for (const k of S.packs) {
      if (!SFX_PACKS[k]) continue; // not in this build
      const p = sfxLoad(k); asked.push(p);
      await Promise.race([p, efcSoundWarmSleep(S.step)]);
    }
    await Promise.all(asked);
  })();
  return S.job;
}
/* Waits for every pack of the raid, engine chain included, at most `cap` ms */
async function efcSoundWarmWait(cap = EFC_SOUNDWARM.cap) {
  const t0 = performance.now(), job = efcSoundWarm(); let late = false;
  if (job) {
    const all = Promise.all([job, SFX.game]).then(() => true), quick = await Promise.race([all, efcSoundWarmSleep(50)]);
    if (!quick) {
      const msg = MAPL.msg; mapProg('Loading the sounds', 1);
      late = !(await Promise.race([all, efcSoundWarmSleep(cap)]));
      mapProg(msg, 1);
    }
  }
  EFC_SOUNDWARM.last = { ms: Math.round(performance.now() - t0), late, audio: !!job };
}

const efcSoundWarmMapBuild = mapBuild;
// eslint-disable-next-line no-global-assign
mapBuild = async function (id) {
  const raid = id !== 'range' && efcCall('map:raidable', id);
  const built = efcSoundWarmMapBuild(id); // first: it asks for the map's ambience and the guns before the raid's packs
  if (raid) try { efcSoundWarm(); } catch (e) { console.warn('efcSoundWarm', e); }
  await built;
  if (raid) try { await efcSoundWarmWait(); } catch (e) { console.warn('efcSoundWarm', e); }
};
