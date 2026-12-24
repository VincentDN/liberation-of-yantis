/* LoYa loading plan, step 1: the raid's own sound packs land while the loading screen is up. Seven packs were asked for at 'raid:begin' (by
   45d, 45g, 56, 57, 58 and 81), so their scripts were read and their sounds decoded together in the first seconds of the raid, with the
   garbage collection that follows. They are now loaded one after the other from the start of the map build, beside the engine's own chain
   (sfxBootGame, 05a-sfx.js), and the loading screen waits for both, at most EFC_SOUNDWARM.cap ms once the map is ready: a slow connection
   or a pack that never comes does not hold the raid. The callers still ask at 'raid:begin' and get the same promise: that is the fallback
   for a pack that is late, and for a page where sound has not started yet (no press so far: no AudioContext, so nothing to decode with).
   What is decoded does not change: the first take of each bank, enemy voices only once their speaker is there (45d-efc-bark-voice.js). */
const EFC_SOUNDWARM = {
  packs: ['realism_space', 'realism_fire', 'realism_body', 'pain', 'inventory_foley', 'barks_shield', 'barks'], // most needed first, the voices last
  vehicles: ['mecha', 'series'], // a raid with vehicles too (efcRaidVehicles, 89f)
  cap: 6000, // longest wait after the map is ready
  step: 3000, // a pack slower than this no longer holds the next one back
  job: null, more: null, last: null,
  // W96: the takes the build keeps for later (build.py SFX_FIRST: pain_more1, barks_more1...): one pack at a time, seconds into the raid and apart
  later: { from: 10000, gap: 5000, job: null },
};
function efcSoundWarmSleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
async function efcSoundWarmPacks(packs) {
  const asked = [];
  for (const k of packs) {
    if (!SFX_PACKS[k]) continue; // not in this build
    const p = sfxLoad(k); asked.push(p);
    await Promise.race([p, efcSoundWarmSleep(EFC_SOUNDWARM.step)]);
  }
  await Promise.all(asked);
}
/* Loads the raid's packs, and the vehicles' if it has any, once per page; null while there is no audio context */
function efcSoundWarm(id) {
  const S = EFC_SOUNDWARM;
  if (!AU.ctx) return null;
  S.job ||= efcSoundWarmPacks(S.packs);
  if (id && efcRaidVehicles(id)) S.more ||= efcSoundWarmPacks(S.vehicles);
  return S.more ? Promise.all([S.job, S.more]) : S.job;
}
/* The other takes of the raid's voices, fetched while it is played: a bank just gets longer (05a-sfx.js), nothing is decoded before its turn.
   Once per page; a pack that does not arrive is asked for again at the next raid */
function efcSoundLater() {
  const L = EFC_SOUNDWARM.later, want = Object.keys(SFX_PACKS).filter((k) => /_more\d+$/.test(k) && !sfxReady(k)).sort((a, b) => b.startsWith('pain') - a.startsWith('pain') || (a < b ? -1 : 1));
  if (!AU.ctx || L.job || !want.length) return L.job;
  return (L.job = (async () => {
    await efcSoundWarmSleep(L.from);
    for (const k of want) {
      if (!await sfxLoad(k)) SFX.state.delete(k);
      await efcSoundWarmSleep(L.gap);
    }
    L.job = null;
  })());
}
efcOn('raid:begin', efcSoundLater);
/* Waits for every pack of the raid, engine chain included, at most `cap` ms */
async function efcSoundWarmWait(id, cap = EFC_SOUNDWARM.cap) {
  const t0 = performance.now(), job = efcSoundWarm(id); let late = false;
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
  if (raid) try { efcSoundWarm(id); } catch (e) { console.warn('efcSoundWarm', e); }
  await built;
  if (raid) try { await efcSoundWarmWait(id); await efcSpaceWarm(); } catch (e) { console.warn('efcSoundWarm', e); }
};
