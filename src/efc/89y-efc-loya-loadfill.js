/* LoYa: the loading screen works while it waits. A raid's loading had stretches where the page did nothing: photos coming down, the light being worked out in the
   background, and above all the graphics driver compiling some 170 programs. After all that came the guns and soldiers of the raid, seconds of our own work.
   Now that work is cut into small jobs and done during those waits: efcFillWhile(promise) runs jobs until the promise is kept, and gives the page a breath
   every EFC_FILL.slice ms. What is not done by then is done where it always was (89d): every job only fills a cache earlier, so nothing else changes, and a
   job that fails is simply done again there. Jobs must not draw with programs of their own (they would wait for the driver) and must not use Math.random
   (what is left of the chance would depend on the machine: test-loya-loadfill.mjs counts). EFC_FILL.off = true: the old way. */
const EFC_FILL = { off: false, slice: 24, jobs: [], ms: 0, done: 0 };
async function efcFillWhile(wait) {
  const F = EFC_FILL; let over = false;
  const kept = Promise.resolve(wait).finally(() => { over = true; }); kept.catch(() => {}); // (told to whoever asked, below: not twice)
  if (!F.off && F.jobs.length) await (async () => {
    await new Promise((r) => setTimeout(r, 0));
    const from = performance.now();
    while (!over && F.jobs.length) {
      const t0 = performance.now(), kit = efcKitSlow(); // behind the kit screen (99zzb): one job in a quiet moment, none while the player's hands move
      if (kit && !efcKitQuiet(from)) { await efcKitSleep(30); continue; }
      do { const job = F.jobs.shift(); try { job(); F.done++; } catch (e) { console.warn('efcFill', e); } } while (!kit && F.jobs.length && performance.now() - t0 < F.slice);
      F.ms += performance.now() - t0;
      await (kit ? efcKitPicture() : new Promise((r) => setTimeout(r, 0)));
    }
  })();
  return kept;
}
function efcFillGun(def) { return () => { if (def && !efcHomeQuick()) efcGunWarmOne(def); }; }
/* From the first wait on: what does not need the map. The looks of every soldier, your own guns, the guns of the special Wardens */
function efcFillStart(id) {
  const F = EFC_FILL; F.jobs.length = 0; F.ms = F.done = 0;
  if (F.off || EFC_CORE2.worker || COARSE || GFX_SAFE || !renderer || id === 'range' || !efcCall('map:raidable', id) || !EFC_LAZY.ready || efcHomeQuick()) return;
  for (const s of efcSoldierWarmSkins()) F.jobs.push(() => soldierGeometry(s, 'hi'), () => efcBodyShadowGeo(soldierGeometry(s, 'lo')), () => soldierMaterial(s, 1), () => soldierMaterial(s, 0));
  for (const w of efcStartWarmArms() || []) F.jobs.push(efcFillGun(typeof w === 'string' ? WEAPONS[w] : w));
  for (const k of ['revolver', 'scoped', 'heavyMosin']) F.jobs.push(efcFillGun(efcArmDef(k)));
}
const efcFillBuild0 = mapBuild;
// eslint-disable-next-line no-global-assign
mapBuild = async function (id) {
  try { efcFillStart(id); } catch (e) { console.warn('efcFill', e); EFC_FILL.jobs.length = 0; }
  try { return await efcFillBuild0(id); } finally { EFC_FILL.jobs.length = 0; }
};
/* What the raid's containers will hold. The map stands by now, but is not called ready yet: its data are only given out for a map that is ('map:data', 00) */
function efcFillLoot() { const was = MAPL.state; MAPL.state = 'ready'; try { return efcWorldRollList(efcGunWarmSeed()).list; } finally { MAPL.state = was; } }
/* Once the men have their guns: those, what is in the containers, the Marksman's perches */
const efcFillArms0 = botArmPrebuild;
// eslint-disable-next-line no-global-assign
botArmPrebuild = function () {
  efcFillArms0();
  const F = EFC_FILL; if (F.off || EFC_CORE2.worker || MAPL.state !== 'loading' || !EFC_LAZY.ready || efcHomeQuick() || !efcCall('map:raidable', MAPL.id) || MAPL.id === 'range') return;
  for (const d of efcGunWarmDefs([])) F.jobs.push(efcFillGun(d));
  for (const k of EFC_SHADERWARM.guns || []) F.jobs.push(efcFillGun(WEAPONS[k]));
  F.jobs.push(() => F.jobs.push(...efcGunWarmDefs(efcFillLoot(), true).map(efcFillGun)), () => efcMkRoofs());
};
