/* LoYa: the camp opens quickly (GREATEST.md W112). It is a raid map behind a button you press for a minute of peace, and it loaded everything a
   raid loads. Here the loading steps of the raid are left out while the camp is what is being loaded, from outside: nothing changes for a raid.
   Left out, because nobody can meet them at home:
   - the guns of the enemy and of the containers, the looks of every enemy, the pictures of their items (89d);
   - the raid's sound packs: gunfire, voices, wounds (89e, and what still asks at 'raid:begin');
   - the shaders of what a raid brings: containers, gunship, tracers, vehicles, rockets, mines (89f, 89b), and of every surface without the
     flash lights: the camp fire is one of them and never goes out (98k); the satellite picture (08b), which only the raid's own tests still read.
   And the people, the fire and the beam are placed before the shaders compile rather than after: theirs compile in the background with the rest,
   not in the first picture. EFC_HOME_QUICK.off = true loads it all again, for comparing (tools/dev/loya/camp-time.mjs). */
const EFC_HOME_QUICK = {
  off: false, folk: false,
  quiet: new Set(['realism_space', 'realism_fire', 'realism_body', 'pain', 'barks_shield', 'barks', 'platform_fire', 'series', 'mecha', 'ballistics']), // never heard at home
};
function efcHomeQuick() { return !EFC_HOME_QUICK.off && EFC_HOME.on && EFC_HOME.built; }

/* eslint-disable no-global-assign */
const efcHomeQkGuns0 = efcGunWarmLoad, efcHomeQkSound0 = efcSoundWarm, efcHomeQkMore0 = efcRaidWarmRun, efcHomeQkGroup0 = efcShaderWarmGroup, efcHomeQkKit0 = efcStartWarm, efcHomeQkLate0 = efcLateWarm, efcHomeQkDefs0 = efcGunWarmDefs;
efcGunWarmLoad = async function () { if (!efcHomeQuick()) return efcHomeQkGuns0(); EFC_GUNWARM.last = null; };
efcGunWarmDefs = function (...a) { return efcHomeQuick() ? [] : efcHomeQkDefs0(...a); };
efcSoundWarm = function (id) { return efcHomeQuick() ? null : efcHomeQkSound0(id); };
efcRaidWarmRun = function (g) { if (efcHomeQuick()) EFC_SHADERWARM.guns = []; else efcHomeQkMore0(g); };
efcShaderWarmGroup = function () { if (!efcHomeQuick()) return efcHomeQkGroup0(); const g = new THREE.Group(); g.visible = false; return g; };
efcStartWarm = function (arms) { return efcHomeQuick() ? (EFC_STARTWARM.last = { keys: [], ms: 0 }) : efcHomeQkKit0(arms); };
efcLateWarm = function (roots) { return efcHomeQuick() ? null : efcHomeQkLate0(roots); };

const efcHomeQkArm0 = botArmForMap, efcHomeQkArms0 = botArmPrebuild, efcHomeQkSat0 = buildSatelliteMap, efcHomeQkLoad0 = sfxLoad;
botArmForMap = function () { if (!efcHomeQuick()) efcHomeQkArm0(); };
botArmPrebuild = function () { if (!efcHomeQuick()) efcHomeQkArms0(); };
buildSatelliteMap = async function (...a) { if (!efcHomeQuick() || a.length) await efcHomeQkSat0(...a); };
sfxLoad = function (k, ...a) { return efcHomeQuick() && EFC_HOME_QUICK.quiet.has(k) ? Promise.resolve(false) : efcHomeQkLoad0(k, ...a); };

const efcHomeQkCompile0 = mapCompile, efcHomeQkFolk0 = efcHomeFolkBuild;
mapCompile = async function (prog) {
  if (!efcHomeQuick()) return efcHomeQkCompile0(prog);
  if (EFC_LAZY.started) await EFC_LAZY.promise; // the rack's guns and what people hold come with it
  efcHomeFolkBuild(); EFC_HOME_QUICK.folk = true;
  await efcHomeQkLit(() => efcHomeQkCompile0(prog));
};
/* Every surface once, by the fire's light, instead of twice: also where the map's programs are asked for ahead of time (09a) */
async function efcHomeQkLit(f) { const base = setFlashLightsVisible; setFlashLightsVisible = () => base(true); try { await f(); } finally { setFlashLightsVisible = base; base(false); } }
const efcHomeQkAhead0 = mapCompileAhead;
mapCompileAhead = async function () { await (efcHomeQuick() ? efcHomeQkLit(efcHomeQkAhead0) : efcHomeQkAhead0()); };
/* 98i places the people when the map is ready: they are there already, once */
efcHomeFolkBuild = function () { const done = EFC_HOME_QUICK.folk; EFC_HOME_QUICK.folk = false; if (!done) efcHomeQkFolk0(); };
/* eslint-enable no-global-assign */
