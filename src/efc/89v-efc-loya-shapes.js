/* LoYa: one layout in memory for every soldier. The browser reads a field quickly only while the objects it meets have the same fields, added in the
   same order. The engine declares a bot's fields at birth for that reason (BOT_STATE, 07-bots.js), but about 120 more were added later by the raid's
   own files, each man in the order of what happened to him: in a battle of 44 men there were 37 layouts, and every read of a man's data, a few
   thousand times a picture, was a slow search that also made throwaway numbers.
   So: a new field that is put on a soldier or on his model (e.model) during a raid gets its name in this list. They start as undefined, which reads
   the same as a field that is not there; nobody lists a soldier's fields. The test test-loya-shapes.mjs names the fields that are missing here.
   A new field on his model (e.model) goes in SOLDIER_STATE (06g-body.js), written out: a model given more than a dozen fields in a loop becomes a slow table. */
const EFC_SHAPE = {
  man: `
  aggr atCover burstLeft caps comboN comboT cover decideT efcAlly efcAnimOwed efcBarkVoice efcBeat efcBndLine efcBndOk efcBndT efcBotOwed efcBound
  efcC2Alert efcCallsign efcDeaths efcDefT efcDefWait efcDefWay efcDgH efcDgS efcDodge efcDodgeAt efcDowned efcElite efcEliteArm efcEsc efcExec efcExecGlint
  efcFall efcFarOwed efcFetched efcGrace efcGrenadier efcGunner efcHeld efcHose efcHoseT efcHvyWas efcIntroPal efcLauncher efcLeanLogged efcLeanW
  efcLeanWant efcLob efcLong efcMarch efcMarksman efcMined efcMk efcMkGlint efcMkWas efcName efcNerve efcOff efcPatrol efcPeekAt efcPeekCover
  efcPeekMax efcPeekOn efcPeeks efcPinned efcPlate efcPlateAt efcPost efcPrepOrder efcProne efcProneUp efcRallied efcRallyT efcRecovery efcRout efcRto
  efcRtoWas efcRunner efcSctFollow efcSctMark efcShw efcShwFit efcShwMade efcShwName efcSlid efcSpot efcSpotHold efcSpotMark efcSpotTold efcSpz
  efcStarted efcStayDead efcStg efcStgS efcSupp efcSuppHit efcSuppr0 efcSus efcTakedownT efcTeam0 efcTip efcWaitAt efcWatch efcWatchAt efcWoundSaid
  fpvSeeT fpvShotT holdAds holdCrouch holdLookP holdLookX holdT hurry inCoverT kcI lane lastDeath lastHitT lastShots leanX move moveT nadeType noWay
  off out pathRev protT recoil slideDx slideDz slideSpd spawnAt spawnPos sq squad suppr tactic voidDead`.trim().split(/\s+/),
};
if (/[?&]shapes=0\b/.test(location.search)) EFC_SHAPE.man.length = 0; // the old way, to compare (it cannot change once the men are made)
for (const k of EFC_SHAPE.man) if (!(k in BOT_STATE)) BOT_STATE[k] = undefined;
/* Every number starts as a whole one, mostly 0, and the browser takes it at its word: the first broken number in each of the 150 fields changed the layout again,
   and the quick code made for the old one was thrown away, in the middle of the fight. A trial man gets a broken number in each before the real ones are made (U03) */
function efcShapeNumbers(state) { const o = { ...state }; for (const k in o) if (typeof o[k] === 'number') o[k] = 0.5; return o; }
if (EFC_SHAPE.man.length) EFC_SHAPE.trial = [efcShapeNumbers(BOT_STATE), efcShapeNumbers(SOLDIER_STATE)]; // (kept: the browser forgets a layout nobody has)
